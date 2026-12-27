import { createHash } from "node:crypto";
import {
  decodeDocument,
  writeDocument,
  type FirestoreDocument,
} from "./firestore-rest.ts";
import type { FirestoreDataStore } from "./firestore-store.ts";

type DocumentData = Record<string, unknown>;
const ACTIVE_STATUSES = new Set(["reserved", "running"]);

export interface ReserveExerciseResearchInput {
  uid: string;
  exerciseId: string;
  requestId: string;
  requestFingerprint: string;
  idempotencyKeyHash: string;
  now: Date;
  model: string;
  promptVersion: string;
}

export type ReserveExerciseResearchResult =
  | {
      kind: "reserved";
      exercise: DocumentData;
      exerciseSnapshotHash: string;
      root: DocumentData;
      reservation: DocumentData;
    }
  | {
      kind: "existing";
      request: DocumentData & { requestId: string };
      exercise: DocumentData;
      exerciseSnapshotHash: string;
    }
  | { kind: "not_found" }
  | { kind: "exercise_unavailable" }
  | { kind: "idempotency_conflict" }
  | { kind: "in_progress"; activeRequestId: string }
  | { kind: "active_request_unavailable"; activeRequestId: string };

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function canonicalExercise(exercise: DocumentData): DocumentData {
  return {
    id: exercise.id,
    name: exercise.name,
    // Keep the legacy field only when present so outstanding legacy requests
    // retain their historical fingerprint; new records hash primaryClassification.
    ...(exercise.relationship !== undefined ? { relationship: exercise.relationship } : {}),
    ...(exercise.primaryClassification !== undefined ? { primaryClassification: exercise.primaryClassification } : {}),
    execution: exercise.execution,
    ...(exercise.anatomy ? { anatomy: exercise.anatomy } : {}),
    ...(exercise.biomechanics ? { biomechanics: exercise.biomechanics } : {}),
  };
}

export function hashCanonicalExerciseSnapshot(exercise: DocumentData): string {
  return hash(canonicalExercise(exercise));
}

function decodeOptional(doc: FirestoreDocument | null): DocumentData {
  return doc ? decodeDocument(doc) : {};
}

function leaseHasExpired(data: DocumentData, nowMs: number): boolean {
  if (typeof data.leaseExpiresAt !== "string") return true;
  const expiresAt = Date.parse(data.leaseExpiresAt);
  return !Number.isFinite(expiresAt) || expiresAt <= nowMs;
}

function expireActiveRequest(
  request: DocumentData,
  now: Date,
): DocumentData {
  const wasReserved = request.status === "reserved";
  return {
    ...request,
    status: wasReserved ? "failed" : "indeterminate",
    failure: {
      code: wasReserved
        ? "reservation_expired"
        : "execution_lease_expired",
    },
    leaseExpiresAt: null,
    finishedAt: now,
    updatedAt: now,
  };
}

/**
 * Atomically reserves one research request for an exercise.
 *
 * This transaction performs reads and prepares Firestore writes only. It must
 * not call OpenRouter, read outside the transaction, or mutate external state:
 * Firestore may rerun the callback after an ABORTED response.
 */
export async function reserveExerciseResearch(
  db: Pick<FirestoreDataStore, "transaction">,
  input: ReserveExerciseResearchInput,
): Promise<ReserveExerciseResearchResult> {
  const {
    uid,
    exerciseId,
    requestId,
    requestFingerprint,
    idempotencyKeyHash,
    now,
    model,
    promptVersion,
  } = input;

  if (!Number.isFinite(now.getTime())) {
    throw new TypeError("Reservation time must be a valid Date.");
  }

  const rootPath = "users/" + uid + "/exerciseEnrichments/" + exerciseId;
  const exercisePath = "users/" + uid + "/exercises/" + exerciseId;
  const requestPath = rootPath + "/requests/" + requestId;
  const nowMs = now.getTime();

  return db.transaction(async (tx) => {
    const [exerciseDoc, requestDoc, rootDoc] = await Promise.all([
      tx.get(exercisePath),
      tx.get(requestPath),
      tx.get(rootPath),
    ]);

    if (!exerciseDoc) return { kind: "not_found" };

    const exercise = decodeDocument(exerciseDoc);
    if (
      exercise.id !== exerciseId ||
      typeof exercise.name !== "string" ||
      exercise.name.trim().length === 0
    ) {
      return { kind: "exercise_unavailable" };
    }

    const root = decodeOptional(rootDoc);
    const exerciseSnapshotHash = hashCanonicalExerciseSnapshot(exercise);

    if (requestDoc) {
      const currentRequest = decodeDocument(requestDoc);
      if (currentRequest.requestFingerprint !== requestFingerprint) {
        return { kind: "idempotency_conflict" };
      }

      const status = String(currentRequest.status ?? "");
      if (ACTIVE_STATUSES.has(status) && leaseHasExpired(currentRequest, nowMs)) {
        const expiredRequest = expireActiveRequest(currentRequest, now);
        tx.addWrite(writeDocument(requestPath, expiredRequest));

        if (root.activeRequestId === requestId) {
          tx.addWrite(writeDocument(rootPath, {
            ...root,
            activeRequestId: null,
            activeRequestLeaseExpiresAt: null,
            updatedAt: now,
          }));
        }

        return {
          kind: "existing",
          request: { ...expiredRequest, requestId },
          exercise,
          exerciseSnapshotHash,
        };
      }

      if (!ACTIVE_STATUSES.has(status) && root.activeRequestId === requestId) {
        tx.addWrite(writeDocument(rootPath, {
          ...root,
          activeRequestId: null,
          activeRequestLeaseExpiresAt: null,
          updatedAt: now,
        }));
      }

      if (
        ACTIVE_STATUSES.has(status) &&
        typeof root.activeRequestId === "string" &&
        root.activeRequestId.length > 0 &&
        root.activeRequestId !== requestId
      ) {
        return {
          kind: "in_progress",
          activeRequestId: root.activeRequestId,
        };
      }

      return {
        kind: "existing",
        request: { ...currentRequest, requestId },
        exercise,
        exerciseSnapshotHash,
      };
    }

    let recoveredRequest: { path: string; data: DocumentData } | null = null;
    const activeRequestId = root.activeRequestId;

    if (typeof activeRequestId === "string" && activeRequestId.length > 0) {
      const activeRequestPath = rootPath + "/requests/" + activeRequestId;
      const activeRequestDoc = await tx.get(activeRequestPath);

      if (!activeRequestDoc) {
        return { kind: "active_request_unavailable", activeRequestId };
      }

      const activeRequest = decodeDocument(activeRequestDoc);
      const activeStatus = String(activeRequest.status ?? "");

      if (
        ACTIVE_STATUSES.has(activeStatus) &&
        !leaseHasExpired(activeRequest, nowMs)
      ) {
        return { kind: "in_progress", activeRequestId };
      }

      if (ACTIVE_STATUSES.has(activeStatus)) {
        recoveredRequest = {
          path: activeRequestPath,
          data: expireActiveRequest(activeRequest, now),
        };
      }
    }

    const leaseExpiresAt = new Date(nowMs + 30_000);

    const reservation: DocumentData = {
      schemaVersion: 1,
      operation: "research",
      exerciseId,
      status: "reserved",
      idempotencyKeyHash,
      requestFingerprint,
      exerciseSnapshotHash,
      createdAt: now,
      updatedAt: now,
      reservedAt: now,
      startedAt: null,
      finishedAt: null,
      leaseExpiresAt,
      model,
      promptVersion,
      resultVersionId: null,
      usage: null,
      failure: null,
      usageDayId: null,
      usageMonthId: null,
    };

    const nextRoot: DocumentData = {
      ...root,
      schemaVersion: 1,
      exerciseId,
      latestVersionId: root.latestVersionId ?? null,
      latestVersionNumber: root.latestVersionNumber ?? 0,
      activeRequestId: requestId,
      activeRequestLeaseExpiresAt: leaseExpiresAt,
      lastDecisionSequence: root.lastDecisionSequence ?? 0,
      lastDecisionId: root.lastDecisionId ?? null,
      reviewProjection: root.reviewProjection ?? null,
      createdAt: root.createdAt ?? now,
      updatedAt: now,
    };

    if (recoveredRequest) {
      tx.addWrite(writeDocument(recoveredRequest.path, recoveredRequest.data));
    }

    tx.addWrite({
      ...writeDocument(requestPath, reservation),
      currentDocument: { exists: false },
    });
    tx.addWrite(writeDocument(rootPath, nextRoot));

    return {
      kind: "reserved",
      exercise,
      exerciseSnapshotHash,
      root: nextRoot,
      reservation,
    };
  });
}
