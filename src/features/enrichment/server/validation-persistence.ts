import {
  assertDocumentBudget,
  decodeDocument,
  writeDocument,
} from "./firestore-rest.ts";
import type { FirestoreDataStore } from "./firestore-store.ts";
import {
  createFailedValidationDocument,
  type ExerciseValidationDocument,
} from "../domain/validation-model.ts";

type DocumentData = Record<string, unknown>;
const VALIDATION_LEASE_MS = 360_000;

export interface ReserveExerciseValidationInput {
  uid: string;
  exerciseId: string;
  versionId: string;
  runId: string;
  model: string;
  promptVersion: string;
  now: Date;
}

export type ReserveExerciseValidationResult =
  | { kind: "reserved"; version: DocumentData }
  | { kind: "in_progress"; run: DocumentData }
  | { kind: "already_completed"; validation: DocumentData }
  | { kind: "indeterminate"; validation: DocumentData }
  | { kind: "not_found" }
  | { kind: "stale_version" }
  | { kind: "corrupt" };

export interface CompleteExerciseValidationInput {
  uid: string;
  exerciseId: string;
  versionId: string;
  runId: string;
  validation: ExerciseValidationDocument;
  now: Date;
  terminalStatus?: "failed" | "indeterminate";
}

export type CompleteExerciseValidationResult =
  | { kind: "completed"; validation: DocumentData; runStatus: "succeeded" | "failed" | "indeterminate" }
  | { kind: "already_completed"; validation: DocumentData; runStatus: "succeeded" | "failed" | "indeterminate" }
  | { kind: "not_found" }
  | { kind: "run_not_active" }
  | { kind: "version_changed" };

function validId(value: string): boolean {
  return /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

function validUid(value: string): boolean {
  return /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

function asDate(value: unknown): Date | null {
  if (value instanceof Date && Number.isFinite(value.getTime())) return value;
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (Number.isFinite(parsed.getTime())) return parsed;
  }
  return null;
}

function basePath(uid: string, exerciseId: string, versionId: string): string {
  return "users/" + uid + "/exerciseEnrichments/" + exerciseId + "/versions/" + versionId;
}

function validationData(
  value: ExerciseValidationDocument,
): DocumentData {
  const data: DocumentData = {
    runId: value.runId,
    versionId: value.versionId,
    contentHash: value.contentHash,
    status: value.status,
    model: value.model,
    promptVersion: value.promptVersion,
    createdAt: value.createdAt,
    summary: value.summary,
    limitations: value.limitations,
    claimAssessments: value.claimAssessments,
  };
  if (value.usage) data.usage = value.usage;
  assertDocumentBudget(data);
  return data;
}

export async function reserveExerciseValidation(
  db: Pick<FirestoreDataStore, "transaction">,
  input: ReserveExerciseValidationInput,
): Promise<ReserveExerciseValidationResult> {
  if (
    !validUid(input.uid) ||
    !validId(input.exerciseId) ||
    !validId(input.versionId) ||
    !/^[a-f0-9]{64}$/.test(input.runId) ||
    !input.model.trim() ||
    !input.promptVersion.trim() ||
    !Number.isFinite(input.now.getTime())
  ) {
    throw new TypeError("Invalid validation reservation input.");
  }

  const rootPath = "users/" + input.uid + "/exerciseEnrichments/" + input.exerciseId;
  const versionPath = basePath(input.uid, input.exerciseId, input.versionId);
  const runPath = versionPath + "/validationRuns/" + input.runId;
  const validationPath = versionPath + "/validations/" + input.runId;
  const leaseExpiresAt = new Date(input.now.getTime() + VALIDATION_LEASE_MS);

  return db.transaction(async (tx) => {
    const [rootDoc, versionDoc, runDoc, validationDoc] = await Promise.all([
      tx.get(rootPath),
      tx.get(versionPath),
      tx.get(runPath),
      tx.get(validationPath),
    ]);
    if (!rootDoc || !versionDoc) return { kind: "not_found" };

    const root = decodeDocument(rootDoc);
    const version = decodeDocument(versionDoc);
    if (
      root.exerciseId !== input.exerciseId ||
      root.latestVersionId !== input.versionId
    ) return { kind: "stale_version" };
    if (
      version.exerciseId !== input.exerciseId ||
      version.versionId !== input.versionId ||
      typeof version.contentHash !== "string" ||
      !/^[a-f0-9]{64}$/.test(version.contentHash)
    ) return { kind: "corrupt" };

    if (validationDoc) {
      if (!runDoc) return { kind: "corrupt" };
      const validation = decodeDocument(validationDoc);
      const run = decodeDocument(runDoc);
      if (
        validation.versionId !== input.versionId ||
        validation.contentHash !== version.contentHash ||
        validation.runId !== input.runId ||
        run.runId !== input.runId ||
        run.versionId !== input.versionId ||
        run.contentHash !== version.contentHash
      ) return { kind: "corrupt" };
      if (run.status === "indeterminate") return { kind: "indeterminate", validation };
      if (run.status === "succeeded" || run.status === "failed") {
        return { kind: "already_completed", validation };
      }
      return { kind: "corrupt" };
    }

    if (runDoc) {
      const run = decodeDocument(runDoc);
      if (
        run.runId !== input.runId ||
        run.versionId !== input.versionId ||
        run.contentHash !== version.contentHash ||
        run.model !== input.model ||
        run.promptVersion !== input.promptVersion
      ) return { kind: "corrupt" };

      if (run.status === "succeeded" || run.status === "failed" || run.status === "indeterminate") {
        return { kind: "corrupt" };
      }
      if (run.status !== "running") return { kind: "corrupt" };

      const existingLease = asDate(run.leaseExpiresAt);
      if (existingLease && existingLease.getTime() > input.now.getTime()) {
        return { kind: "in_progress", run };
      }

      const failedValidation = createFailedValidationDocument({
        runId: input.runId,
        versionId: input.versionId,
        contentHash: String(version.contentHash),
        model: input.model,
        promptVersion: input.promptVersion,
        createdAt: input.now,
        failureCode: "lease_expired",
      });
      const terminalRun = {
        ...run,
        status: "indeterminate",
        leaseExpiresAt: null,
        updatedAt: input.now,
      };
      const terminalValidation = validationData(failedValidation);
      tx.addWrite({
        ...writeDocument(validationPath, terminalValidation),
        currentDocument: { exists: false },
      });
      tx.addWrite(writeDocument(runPath, terminalRun));
      return { kind: "indeterminate", validation: terminalValidation };
    }

    const run: DocumentData = {
      schemaVersion: 1,
      runId: input.runId,
      validationId: input.runId,
      versionId: input.versionId,
      contentHash: version.contentHash,
      status: "running",
      model: input.model,
      promptVersion: input.promptVersion,
      actorUid: input.uid,
      createdAt: input.now,
      updatedAt: input.now,
      leaseExpiresAt,
    };
    assertDocumentBudget(run);
    tx.addWrite({
      ...writeDocument(runPath, run),
      currentDocument: { exists: false },
    });
    return { kind: "reserved", version };
  });
}

export async function completeExerciseValidation(
  db: Pick<FirestoreDataStore, "transaction">,
  input: CompleteExerciseValidationInput,
): Promise<CompleteExerciseValidationResult> {
  if (
    !validUid(input.uid) ||
    !validId(input.exerciseId) ||
    !validId(input.versionId) ||
    !/^[a-f0-9]{64}$/.test(input.runId) ||
    !Number.isFinite(input.now.getTime())
  ) {
    throw new TypeError("Invalid validation completion input.");
  }
  const versionPath = basePath(input.uid, input.exerciseId, input.versionId);
  const runPath = versionPath + "/validationRuns/" + input.runId;
  const validationPath = versionPath + "/validations/" + input.runId;
  const data = validationData(input.validation);

  if (
    input.validation.runId !== input.runId ||
    input.validation.versionId !== input.versionId ||
    !/^[a-f0-9]{64}$/.test(input.validation.contentHash)
  ) throw new TypeError("Validation document identity is invalid.");

  return db.transaction(async (tx) => {
    const [versionDoc, runDoc, validationDoc] = await Promise.all([
      tx.get(versionPath),
      tx.get(runPath),
      tx.get(validationPath),
    ]);
    if (!versionDoc || !runDoc) return { kind: "not_found" };
    const run = decodeDocument(runDoc);
    if (validationDoc) {
      return {
        kind: "already_completed",
        validation: decodeDocument(validationDoc),
        runStatus: run.status as "succeeded" | "failed" | "indeterminate",
      };
    }

    const version = decodeDocument(versionDoc);
    if (
      version.contentHash !== input.validation.contentHash ||
      version.versionId !== input.versionId
    ) return { kind: "version_changed" };
    const leaseExpiresAt = asDate(run.leaseExpiresAt);
    if (
      run.status !== "running" ||
      run.runId !== input.runId ||
      run.versionId !== input.versionId ||
      run.contentHash !== input.validation.contentHash ||
      run.actorUid !== input.uid ||
      run.model !== input.validation.model ||
      run.promptVersion !== input.validation.promptVersion ||
      !leaseExpiresAt ||
      leaseExpiresAt.getTime() <= input.now.getTime()
    ) return { kind: "run_not_active" };

    const terminalStatus = input.validation.status === "completed"
      ? "succeeded"
      : input.terminalStatus ?? "failed";
    if (terminalStatus === "indeterminate" && input.validation.status !== "failed") {
      throw new TypeError("An indeterminate validation must carry a failed result record.");
    }
    const nextRun = {
      ...run,
      status: terminalStatus,
      leaseExpiresAt: null,
      updatedAt: input.now,
    };
    tx.addWrite({
      ...writeDocument(validationPath, data),
      currentDocument: { exists: false },
    });
    tx.addWrite(writeDocument(runPath, nextRun));

    return { kind: "completed", validation: data, runStatus: terminalStatus };
  });
}
