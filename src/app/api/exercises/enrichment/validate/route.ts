import { createHash } from "node:crypto";
import { authenticateOwnerRequest } from "@/features/auth/server/server-auth";
import { FirestoreRest, decodeDocument } from "@/features/enrichment/server/firestore-rest";
import {
  validateExerciseValidationRequest,
  VALIDATION_PROMPT_VERSION,
  type ExerciseValidationDocument,
} from "@/features/enrichment/domain/validation-model";
import type { ResearchClaim, ResearchSource } from "@/features/enrichment/domain/model";
import {
  runExerciseValidation,
  OpenRouterValidationError,
} from "@/features/enrichment/server/openrouter-validation";
import { fetchDossierSource } from "@/features/enrichment/server/fetch-dossier-source";
import {
  completeExerciseValidation,
  reserveExerciseValidation,
} from "@/features/enrichment/server/validation-persistence";

export const runtime = "nodejs";
export const maxDuration = 300;

const LIMIT = 16 * 1024;
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

async function readBounded(request: Request): Promise<unknown> {
  if (!request.body) throw Object.assign(new Error("empty"), { status: 400 });
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > LIMIT) {
        await reader.cancel();
        throw Object.assign(new Error("large"), { status: 413 });
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    throw Object.assign(new Error("invalid"), { status: 400 });
  }
}

function bearer(request: Request): string | null {
  return /^Bearer\s+([^\s]+)$/i.exec(request.headers.get("authorization") ?? "")?.[1] ?? null;
}

function service(token: string): FirestoreRest {
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID?.trim();
  if (!projectId) throw new Error("configuration");
  return new FirestoreRest(projectId, token);
}

function readClaims(documents: Array<{ id: string; data: Record<string, unknown> }>, versionId: string): ResearchClaim[] {
  if (documents.length > 24) throw new Error("claims_limit_exceeded");
  return documents.map(({ id, data }) => {
    if (
      data.id !== id ||
      data.versionId !== versionId ||
      !["execution", "musculature", "joints", "biomechanics", "safety"].includes(String(data.topic)) ||
      typeof data.statement !== "string" ||
      data.statement.length === 0 ||
      data.statement.length > 700 ||
      typeof data.evidenceSummary !== "string" ||
      data.evidenceSummary.length === 0 ||
      data.evidenceSummary.length > 1200 ||
      !["low", "medium", "high"].includes(String(data.agentConfidence)) ||
      !Array.isArray(data.sourceIds) ||
      data.sourceIds.length > 8 ||
      !data.sourceIds.every((value) => typeof value === "string") ||
      !["linked", "insufficient"].includes(String(data.evidenceStatus))
    ) throw new Error("claim_document_invalid");
    return data as unknown as ResearchClaim;
  });
}

function readSources(documents: Array<{ id: string; data: Record<string, unknown> }>, versionId: string): ResearchSource[] {
  if (documents.length > 20) throw new Error("sources_limit_exceeded");
  return documents.map(({ id, data }) => {
    if (
      data.id !== id ||
      data.versionId !== versionId ||
      typeof data.title !== "string" ||
      data.title.length === 0 ||
      data.title.length > 300 ||
      typeof data.url !== "string" ||
      data.url.length > 2048 ||
      !data.url.startsWith("https://") ||
      typeof data.excerpt !== "string" ||
      data.excerpt.length > 2400 ||
      typeof data.accessedAt !== "string" ||
      !Number.isFinite(Date.parse(data.accessedAt)) ||
      data.licenseStatus !== "not-assessed"
    ) throw new Error("source_document_invalid");
    return data as unknown as ResearchSource;
  });
}

function failureCode(error: unknown): string {
  if (error instanceof OpenRouterValidationError) {
    if (error.kind === "timeout") return "provider_timeout";
    if (error.kind === "transport") return "provider_transport_indeterminate";
    if (error.kind === "upstream") return "provider_unavailable";
    if (error.kind === "configuration") return "provider_not_configured";
    return "invalid_validation_output";
  }
  if (error instanceof Error && /^[a-z0-9_]{1,80}$/.test(error.message)) return error.message;
  return "validation_failed";
}

export async function POST(request: Request): Promise<Response> {
  const token = bearer(request);
  const auth = await authenticateOwnerRequest(request);
  if (!auth.ok) return json({ error: "unauthorized" }, auth.status);

  let body: unknown;
  try {
    body = await readBounded(request);
  } catch (error) {
    return json(
      { error: "invalid_body" },
      typeof error === "object" && error !== null && "status" in error
        ? Number((error as { status: unknown }).status)
        : 400,
    );
  }
  const errors = validateExerciseValidationRequest(body);
  if (errors.length) return json({ error: "invalid_body" }, 400);

  const { exerciseId, versionId } = body as { exerciseId: string; versionId: string };
  const apiKey = process.env.OPENROUTER_API_KEY?.trim() ?? "";
  if (!apiKey) return json({ error: "server_not_configured" }, 503);

  const model = process.env.OPENROUTER_VALIDATION_MODEL?.trim() || "qwen/qwen4-35b-a3b";
  const promptVersion = VALIDATION_PROMPT_VERSION;

  try {
    const db = service(token!);
    const versionPath =
      "users/" + auth.uid + "/exerciseEnrichments/" + exerciseId + "/versions/" + versionId;
    const versionDoc = await db.get(versionPath);
    if (!versionDoc) return json({ error: "not_found" }, 404);
    const version = decodeDocument(versionDoc);
    if (
      version.versionId !== versionId ||
      version.exerciseId !== exerciseId ||
      typeof version.contentHash !== "string" ||
      !/^[a-f0-9]{64}$/.test(version.contentHash)
    ) return json({ error: "version_unavailable" }, 503);

    // One deterministic validation per immutable dossier/model/prompt combination.
    // Concurrent or repeated POSTs reuse the same run instead of dispatching
    // another paid provider call.
    const runId = createHash("sha256")
      .update(JSON.stringify([
        "exercise-validation",
        auth.uid,
        exerciseId,
        versionId,
        version.contentHash,
        model,
        promptVersion,
      ]))
      .digest("hex");

    const reserved = await reserveExerciseValidation(db, {
      uid: auth.uid,
      exerciseId,
      versionId,
      runId,
      model,
      promptVersion,
      now: new Date(),
    });
    if (reserved.kind === "not_found") return json({ error: "not_found" }, 404);
    if (reserved.kind === "stale_version") return json({ error: "stale_version" }, 409);
    if (reserved.kind === "corrupt") return json({ error: "validation_state_corrupt" }, 503);
    if (reserved.kind === "in_progress") {
      return new Response(JSON.stringify({ runId, status: "running" }), {
        status: 202,
        headers: { "Cache-Control": "no-store", "Retry-After": "3", "Content-Type": "application/json" },
      });
    }
    if (reserved.kind === "already_completed") {
      return json({
        runId,
        status: reserved.validation.status,
        validation: reserved.validation,
      });
    }
    if (reserved.kind === "indeterminate") {
      return json({
        runId,
        status: "failed",
        validation: reserved.validation,
        indeterminate: true,
      }, 504);
    }

    let validation: ExerciseValidationDocument;
    let terminalStatus: "failed" | "indeterminate" = "failed";
    try {
      const [claimDocuments, sourceDocuments] = await Promise.all([
        db.list(versionPath + "/claims"),
        db.list(versionPath + "/sources"),
      ]);
      const claims = readClaims(claimDocuments.map((doc) => ({
        id: doc.name.split("/").at(-1) ?? "",
        data: decodeDocument(doc),
      })), versionId);
      const sources = readSources(sourceDocuments.map((doc) => ({
        id: doc.name.split("/").at(-1) ?? "",
        data: decodeDocument(doc),
      })), versionId);

      const availableSourceIds = new Set(sources.map((source) => source.id));
      if (
        new Set(claims.map((claim) => claim.id)).size !== claims.length ||
        new Set(sources.map((source) => source.id)).size !== sources.length ||
        claims.some((claim) => claim.sourceIds.some((id) => !availableSourceIds.has(id)))
      ) {
        throw new Error("claim_source_reference_invalid");
      }

      const result = await runExerciseValidation({
        claims,
        sources,
        apiKey,
        model,
        fetchSourceImpl: fetchDossierSource,
      });
      validation = {
        runId,
        versionId,
        contentHash: String(version.contentHash),
        status: "completed",
        model,
        promptVersion,
        createdAt: new Date(),
        ...result.output,
        usage: result.usage,
      };
    } catch (error) {
      if (
        error instanceof OpenRouterValidationError &&
        (error.kind === "timeout" || error.kind === "transport")
      ) {
        terminalStatus = "indeterminate";
      }
      validation = {
        runId,
        versionId,
        contentHash: String(version.contentHash),
        status: "failed",
        model,
        promptVersion,
        createdAt: new Date(),
        summary: "A validação automatizada não pôde ser concluída.",
        limitations: ["validation_failed:" + failureCode(error)],
        claimAssessments: [],
      };
    }

    const completed = await completeExerciseValidation(db, {
      uid: auth.uid,
      exerciseId,
      versionId,
      runId,
      validation,
      now: new Date(),
      ...(validation.status === "failed" ? { terminalStatus } : {}),
    });
    if (completed.kind === "not_found") return json({ error: "not_found" }, 404);
    if (completed.kind === "run_not_active") return json({ error: "validation_run_not_active" }, 409);
    if (completed.kind === "version_changed") return json({ error: "version_changed" }, 409);

    return json({
      runId,
      status: completed.validation.status,
      ...(completed.runStatus === "indeterminate" ? { indeterminate: true } : {}),
      validation: completed.validation,
    }, completed.kind === "already_completed"
      ? completed.runStatus === "indeterminate" ? 504 : 200
      : completed.runStatus === "indeterminate"
        ? 504
        : completed.validation.status === "completed" ? 201 : 502);
  } catch (error) {
    if (error instanceof Error && error.message === "configuration") {
      return json({ error: "server_not_configured" }, 503);
    }
    return json({ error: "validation_unavailable" }, 503);
  }
}
