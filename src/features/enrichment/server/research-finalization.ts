import {
  decodeDocument,
  versionWrites,
  writeDocument,
} from "./firestore-rest.ts";
import type { FirestoreDataStore } from "./firestore-store.ts";
import {
  hashCanonicalExerciseSnapshot,
} from "./research-reservation.ts";
import type { ExerciseResearchDossier } from "../domain/model.ts";

type DocumentData = Record<string, unknown>;

export interface FinalizeExerciseResearchInput {
  uid: string;
  exerciseId: string;
  requestId: string;
  exerciseSnapshotHash: string;
  versionId: string;
  dossier: ExerciseResearchDossier;
  now: Date;
}

export type FinalizeExerciseResearchResult =
  | {
      kind: "succeeded";
      versionId: string;
      versionNumber: number;
      request: DocumentData;
      root: DocumentData;
    }
  | {
      kind: "already_succeeded";
      versionId: string;
      request: DocumentData;
    }
  | { kind: "not_found" }
  | { kind: "exercise_unavailable" }
  | { kind: "exercise_changed" }
  | { kind: "lock_lost" }
  | { kind: "invalid_state"; status: string }
  | { kind: "version_conflict" }
  | { kind: "root_corrupt" }
  | { kind: "invalid_dossier"; code: string };

/**
 * Publishes an immutable research version and completes its running request.
 *
 * Version metadata, child documents, request state, and the root projection
 * are committed together. The provider must already have returned a validated
 * dossier before this function is called.
 */
export async function finalizeExerciseResearch(
  db: Pick<FirestoreDataStore, "transaction">,
  input: FinalizeExerciseResearchInput,
): Promise<FinalizeExerciseResearchResult> {
  const {
    uid,
    exerciseId,
    requestId,
    exerciseSnapshotHash,
    versionId,
    dossier,
    now,
  } = input;

  if (!Number.isFinite(now.getTime())) {
    throw new TypeError("Finalization time must be a valid Date.");
  }
  const rootPath = "users/" + uid + "/exerciseEnrichments/" + exerciseId;
  const requestPath = rootPath + "/requests/" + requestId;
  const exercisePath = "users/" + uid + "/exercises/" + exerciseId;
  const versionPath = rootPath + "/versions/" + versionId;

  return db.transaction(async (tx) => {
    const [requestDoc, rootDoc, exerciseDoc, versionDoc] = await Promise.all([
      tx.get(requestPath),
      tx.get(rootPath),
      tx.get(exercisePath),
      tx.get(versionPath),
    ]);

    if (!requestDoc || !rootDoc) return { kind: "not_found" };

    const request = decodeDocument(requestDoc);
    const root = decodeDocument(rootDoc);
    const status = String(request.status ?? "");

    if (status === "succeeded" && typeof request.resultVersionId === "string") {
      return {
        kind: "already_succeeded",
        versionId: request.resultVersionId,
        request,
      };
    }
    if (status !== "running") return { kind: "invalid_state", status };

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

    const releaseWithFailure = (code: string): void => {
      tx.addWrite(writeDocument(requestPath, {
        ...request,
        status: "failed",
        failure: { code },
        leaseExpiresAt: null,
        finishedAt: now,
        updatedAt: now,
      }));
      tx.addWrite(writeDocument(rootPath, {
        ...root,
        activeRequestId: null,
        activeRequestLeaseExpiresAt: null,
        updatedAt: now,
      }));
    };

    if (!exerciseDoc) {
      releaseWithFailure("exercise_unavailable");
      return { kind: "exercise_unavailable" };
    }

    const exercise = decodeDocument(exerciseDoc);
    if (
      exercise.id !== exerciseId ||
      typeof exercise.name !== "string" ||
      exercise.name !== dossier.exerciseName ||
      hashCanonicalExerciseSnapshot(exercise) !== exerciseSnapshotHash ||
      request.exerciseSnapshotHash !== exerciseSnapshotHash
    ) {
      releaseWithFailure("exercise_changed_during_research");
      return { kind: "exercise_changed" };
    }

    if (dossier.exerciseId !== exerciseId || !versionId) {
      releaseWithFailure("invalid_dossier_identity");
      return { kind: "invalid_dossier", code: "exercise_identity_mismatch" };
    }

    if (versionDoc) {
      releaseWithFailure("version_id_conflict");
      return { kind: "version_conflict" };
    }

    const latestVersionNumber = root.latestVersionNumber;
    if (
      typeof latestVersionNumber !== "number" ||
      !Number.isSafeInteger(latestVersionNumber) ||
      latestVersionNumber < 0 ||
      latestVersionNumber >= Number.MAX_SAFE_INTEGER ||
      (root.latestVersionId !== null &&
        typeof root.latestVersionId !== "string")
    ) {
      releaseWithFailure("enrichment_root_corrupt");
      return { kind: "root_corrupt" };
    }

    const versionNumber = latestVersionNumber + 1;
    let immutableWrites: ReturnType<typeof versionWrites>;
    try {
      immutableWrites = versionWrites(
        rootPath,
        dossier,
        versionId,
        versionNumber,
        exerciseSnapshotHash,
        requestId,
        now,
      );
    } catch (error) {
      const code = error instanceof Error ? error.message : "invalid_dossier";
      releaseWithFailure(code);
      return { kind: "invalid_dossier", code };
    }

    const childPaths = immutableWrites.slice(1).map((write) => {
      const update = write.update as Record<string, unknown> | undefined;
      if (!update || typeof update.name !== "string") {
        throw new TypeError("Malformed immutable version write.");
      }
      return update.name;
    });
    const existingChildren = await Promise.all(
      childPaths.map((childPath) => tx.get(childPath)),
    );
    if (existingChildren.some(Boolean)) {
      releaseWithFailure("version_child_id_conflict");
      return { kind: "version_conflict" };
    }

    const itemCount = dossier.claims.length + dossier.mediaCandidates.length;
    const nextRequest: DocumentData = {
      ...request,
      status: "succeeded",
      resultVersionId: versionId,
      usage: dossier.generation,
      failure: null,
      leaseExpiresAt: null,
      finishedAt: now,
      updatedAt: now,
    };
    const nextRoot: DocumentData = {
      ...root,
      latestVersionId: versionId,
      latestVersionNumber: versionNumber,
      activeRequestId: null,
      activeRequestLeaseExpiresAt: null,
      updatedAt: now,
      reviewProjection: {
        versionId,
        state: "not_started",
        itemCount,
        pendingCount: itemCount,
        approvedCount: 0,
        rejectedCount: 0,
        flaggedCount: 0,
        itemStates: {},
        computedAt: now,
      },
    };

    for (const write of immutableWrites) tx.addWrite(write);
    tx.addWrite(writeDocument(requestPath, nextRequest));
    tx.addWrite(writeDocument(rootPath, nextRoot));

    return {
      kind: "succeeded",
      versionId,
      versionNumber,
      request: nextRequest,
      root: nextRoot,
    };
  });
}
