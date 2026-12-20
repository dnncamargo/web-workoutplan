import { createHash } from "node:crypto";
import { authenticateOwnerRequest } from "@/features/auth/server/server-auth";
import { FirestoreRest, decodeDocument, writeDocument, versionWrites } from "@/features/enrichment/server/firestore-rest";
import { validateExerciseResearchRequest } from "@/features/enrichment/domain/model";
import { runExerciseResearch, OpenRouterResearchError } from "@/features/enrichment/server/openrouter-research";
import { hashCanonicalExerciseSnapshot, reserveExerciseResearch } from "@/features/enrichment/server/research-reservation";
import { startExerciseResearch } from "@/features/enrichment/server/research-start";

export const runtime = "nodejs";
const LIMIT = 16 * 1024;
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const accepted = (data: unknown) => Response.json(data, { status: 202, headers: { "Cache-Control": "no-store", "Retry-After": "2" } });
const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

async function readBounded(request: Request): Promise<unknown> {
  if (!request.body) throw Object.assign(new Error("empty"), { status: 400 });
  const reader = request.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > LIMIT) { await reader.cancel(); throw Object.assign(new Error("large"), { status: 413 }); } chunks.push(value); }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks))); }
  catch { throw Object.assign(new Error("invalid"), { status: 400 }); }
}

function service(uid: string, token: string): FirestoreRest {
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID?.trim();
  if (!projectId) throw new Error("configuration");
  return new FirestoreRest(projectId, token);
}
function bearer(request: Request): string | null { return /^Bearer\s+([^\s]+)$/i.exec(request.headers.get("authorization") ?? "")?.[1] ?? null; }
function validUuid(value: string | null): boolean { return Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)); }

export async function GET(request: Request): Promise<Response> {
  const auth = await authenticateOwnerRequest(request); if (!auth.ok) return json({ error: "unauthorized" }, auth.status);
  const { searchParams } = new URL(request.url); const exerciseId = searchParams.get("exerciseId"); const requestId = searchParams.get("requestId");
  if (!exerciseId || !requestId) return json({ error: "invalid_query" }, 400);
  try { const db = service(auth.uid, bearer(request)!); const doc = await db.get(`users/${auth.uid}/exerciseEnrichments/${exerciseId}/requests/${requestId}`); return doc ? json(decodeDocument(doc)) : json({ error: "not_found" }, 404); }
  catch { return json({ error: "firestore_unavailable" }, 503); }
}

export async function POST(request: Request): Promise<Response> {
  const token = bearer(request); const auth = await authenticateOwnerRequest(request); if (!auth.ok) return json({ error: "unauthorized" }, auth.status);
  const key = request.headers.get("idempotency-key"); if (!validUuid(key)) return json({ error: "invalid_idempotency_key" }, 400);
  let body: unknown; try { body = await readBounded(request); } catch (e) { return json({ error: "invalid_body" }, (e as { status?: number }).status ?? 400); }
  if (validateExerciseResearchRequest(body).length) return json({ error: "invalid_body" }, 400);
  const { exerciseId } = body as { exerciseId: string };
  const rootPath = `users/${auth.uid}/exerciseEnrichments/${exerciseId}`;
  const requestId = hash([auth.uid, exerciseId, "research", key]);
  const reqPath = `${rootPath}/requests/${requestId}`;
  const fingerprint = hash({ exerciseId });

  try {
    const db = service(auth.uid, token!);
    const now = new Date();
    const model = process.env.OPENROUTER_MODEL?.trim() || "deepseek/deepseek-v4.1-flash-1214";
    const reserved = await reserveExerciseResearch(db, {
      uid: auth.uid,
      exerciseId,
      requestId,
      requestFingerprint: fingerprint,
      idempotencyKeyHash: hash(key),
      now,
      model,
      promptVersion: "exercise-research-v1",
    });

    if (reserved.kind === "not_found") return json({ error: "not_found" }, 404);
    if (reserved.kind === "exercise_unavailable") return json({ error: "exercise_unavailable" }, 404);
    if (reserved.kind === "idempotency_conflict") return json({ error: "idempotency_conflict" }, 409);
    if (reserved.kind === "in_progress") {
      return json({ error: "research_in_progress", requestId: reserved.activeRequestId }, 409);
    }
    if (reserved.kind === "active_request_unavailable") {
      return json({ error: "research_in_progress", requestId: reserved.activeRequestId }, 409);
    }
    if (reserved.kind === "existing") {
      const data = reserved.request;
      if (data.status === "succeeded") return json(data);
      if (data.status === "indeterminate") return json(data, 504);
      if (data.status === "failed") return json(data);
      if (data.status === "running") return accepted({ requestId, status: "running" });
      if (data.status !== "reserved") {
        return json({ error: "invalid_request_state", status: data.status }, 409);
      }
      // A persisted reservation has not dispatched OpenRouter yet. It is safe
      // to resume its reserved -> running transaction after an ambiguous response.
    }

    const { exercise, exerciseSnapshotHash } = reserved;
    if (typeof exercise.name !== "string") return json({ error: "exercise_unavailable" }, 404);

    const start = await startExerciseResearch(db, {
      uid: auth.uid,
      exerciseId,
      requestId,
      now: new Date(),
    });

    if (start.kind === "not_found") return json({ error: "not_found" }, 404);
    if (start.kind === "invalid_state") {
      return json({ error: "invalid_request_state", status: start.status }, 409);
    }
    if (start.kind === "lock_lost") return json({ error: "research_lock_lost" }, 409);
    if (start.kind === "reservation_expired") {
      return json({ error: "reservation_expired", requestId }, 409);
    }
    if (start.kind === "quota_exceeded") {
      return json({ error: "quota_exceeded", period: start.period }, 429);
    }
    if (start.kind === "usage_corrupt") {
      return json({ error: "usage_unavailable", period: start.period }, 503);
    }
    if (start.kind === "already_running") {
      return accepted({ requestId, status: "running" });
    }
    if (start.kind === "terminal") {
      const data = start.request;
      if (data.status === "succeeded") return json(data);
      if (data.status === "indeterminate") return json(data, 504);
      return json(data);
    }

    const root = start.root;
    const reservation = start.request;
    let dossier;
    try { dossier = await runExerciseResearch({ request: { exerciseId, exerciseName: exercise.name }, apiKey: process.env.OPENROUTER_API_KEY ?? "", model: reservation.model as string }); }
    catch (e) { const indeterminate = e instanceof OpenRouterResearchError && ["timeout", "upstream"].includes(e.kind); await db.commit([writeDocument(reqPath, { ...reservation, status: indeterminate ? "indeterminate" : "failed", finishedAt: new Date().toISOString(), updatedAt: new Date().toISOString(), failure: { code: indeterminate ? "provider_indeterminate" : "provider_failed" } }), writeDocument(rootPath, { ...root, activeRequestId: null, activeRequestLeaseExpiresAt: null, updatedAt: new Date().toISOString() })]); return json({ requestId, status: indeterminate ? "indeterminate" : "failed" }, indeterminate ? 504 : 502); }
    const latestExerciseDoc = await db.get(`users/${auth.uid}/exercises/${exerciseId}`); if (!latestExerciseDoc || hashCanonicalExerciseSnapshot(decodeDocument(latestExerciseDoc)) !== exerciseSnapshotHash) { await db.commit([writeDocument(reqPath, { ...reservation, status: "failed", failure: { code: latestExerciseDoc ? "exercise_changed_during_research" : "exercise_unavailable" }, finishedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }), writeDocument(rootPath, { ...root, activeRequestId: null, activeRequestLeaseExpiresAt: null, updatedAt: new Date().toISOString() })]); return json({ requestId, status: "failed" }, 502); }
    const versionId = hash([requestId, dossier.id]); const versionNumber = Number(root.latestVersionNumber ?? 0) + 1; const finished = new Date().toISOString();
    const writes = versionWrites(rootPath, dossier, versionId, versionNumber, exerciseSnapshotHash, requestId, finished);
    writes.push(writeDocument(reqPath, { ...reservation, status: "succeeded", finishedAt: finished, updatedAt: finished, resultVersionId: versionId, usage: dossier.generation }));
    writes.push(writeDocument(rootPath, { ...root, latestVersionId: versionId, latestVersionNumber: versionNumber, activeRequestId: null, activeRequestLeaseExpiresAt: null, updatedAt: finished, reviewProjection: { versionId, state: "not_started", itemCount: dossier.claims.length + dossier.mediaCandidates.length, pendingCount: dossier.claims.length + dossier.mediaCandidates.length, approvedCount: 0, rejectedCount: 0, flaggedCount: 0, computedAt: finished } }));
    await db.commit(writes); return json({ requestId, status: "succeeded", resultVersionId: versionId }, 201);
  } catch (e) { return json({ error: e instanceof Error && e.message === "configuration" ? "server_not_configured" : "persistence_failed" }, e instanceof Error && e.message === "configuration" ? 503 : 502); }
}
