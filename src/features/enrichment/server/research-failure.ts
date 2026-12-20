import {
  decodeDocument,
  writeDocument,
} from "./firestore-rest.ts";
import type { FirestoreDataStore } from "./firestore-store.ts";

type DocumentData = Record<string, unknown>;
export type ResearchFailureStatus = "failed" | "indeterminate";

export interface FailExerciseResearchInput {
  uid: string;
  exerciseId: string;
  requestId: string;
  status: ResearchFailureStatus;
  failureCode: string;
  now: Date;
}

export type FailExerciseResearchResult =
  | { kind: "updated"; status: ResearchFailureStatus }
  | { kind: "already_terminal"; status: string }
  | { kind: "not_found" }
  | { kind: "invalid_state"; status: string }
  | { kind: "lock_lost" };

/**
 * Atomically records a known failure/indeterminate provider result and releases
 * the exercise lock only when this request still owns it.
 */
export async function failExerciseResearch(
  db: Pick<FirestoreDataStore, "transaction">,
  input: FailExerciseResearchInput,
): Promise<FailExerciseResearchResult> {
  const { uid, exerciseId, requestId, status, failureCode, now } = input;
  if (!Number.isFinite(now.getTime())) {
    throw new TypeError("Failure time must be a valid Date.");
  }
  if (!failureCode.trim() || failureCode.length > 128) {
    throw new TypeError("Failure code must be a non-empty value up to 128 characters.");
  }

  const rootPath = "users/" + uid + "/exerciseEnrichments/" + exerciseId;
  const requestPath = rootPath + "/requests/" + requestId;

  return db.transaction(async (tx) => {
    const [requestDoc, rootDoc] = await Promise.all([
      tx.get(requestPath),
      tx.get(rootPath),
    ]);
    if (!requestDoc || !rootDoc) return { kind: "not_found" };

    const request = decodeDocument(requestDoc);
    const root = decodeDocument(rootDoc);
    const currentStatus = String(request.status ?? "");

    if (["succeeded", "failed", "indeterminate"].includes(currentStatus)) {
      return { kind: "already_terminal", status: currentStatus };
    }
    if (currentStatus !== "running") {
      return { kind: "invalid_state", status: currentStatus };
    }
    if (
      request.exerciseId !== exerciseId ||
      root.exerciseId !== exerciseId ||
      root.activeRequestId !== requestId ||
      typeof request.leaseExpiresAt !== "string" ||
      !Number.isFinite(Date.parse(request.leaseExpiresAt)) ||
      root.activeRequestLeaseExpiresAt !== request.leaseExpiresAt
    ) {
      return { kind: "lock_lost" };
    }

    const nextRequest: DocumentData = {
      ...request,
      status,
      failure: { code: failureCode },
      leaseExpiresAt: null,
      finishedAt: now,
      updatedAt: now,
    };
    const nextRoot: DocumentData = {
      ...root,
      activeRequestId: null,
      activeRequestLeaseExpiresAt: null,
      updatedAt: now,
    };

    tx.addWrite(writeDocument(requestPath, nextRequest));
    tx.addWrite(writeDocument(rootPath, nextRoot));

    return { kind: "updated", status };
  });
}
