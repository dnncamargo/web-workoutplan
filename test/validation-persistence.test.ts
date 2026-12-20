import assert from "node:assert/strict";
import test from "node:test";
import {
  FirestoreRest,
  decodeDocument,
  toFirestoreValue,
  type FirestoreDocument,
  type FirestoreTransaction,
  type FirestoreWrite,
} from "../src/features/enrichment/server/firestore-rest.ts";
import {
  completeExerciseValidation,
  reserveExerciseValidation,
} from "../src/features/enrichment/server/validation-persistence.ts";
import type { ExerciseValidationDocument } from "../src/features/enrichment/domain/validation-model.ts";

type StoredDocument = Record<string, unknown>;

function serializedDocument(path: string, data: StoredDocument): FirestoreDocument {
  return {
    name: "projects/test-project/databases/(default)/documents/" + path,
    fields: Object.fromEntries(
      Object.entries(data).map(([key, value]) => [key, toFirestoreValue(value)]),
    ),
  };
}

function pathFromWrite(write: FirestoreWrite): string {
  const update = write.update as { name: string };
  return update.name;
}

function dataFromWrite(write: FirestoreWrite): StoredDocument {
  const update = write.update as { name: string; fields: Record<string, Record<string, unknown>> };
  return decodeDocument({ name: update.name, fields: update.fields });
}

function createMemoryFirestore(initial: Record<string, StoredDocument> = {}) {
  const documents = new Map<string, StoredDocument>(Object.entries(initial));
  const committedWrites: FirestoreWrite[][] = [];
  const db = {
    async transaction<T>(work: (tx: FirestoreTransaction) => Promise<T>): Promise<T> {
      const writes: FirestoreWrite[] = [];
      const tx: FirestoreTransaction = {
        get: async (path) => {
          const data = documents.get(path);
          return data ? serializedDocument(path, data) : null;
        },
        addWrite: (write) => writes.push(write),
      };
      const result = await work(tx);
      for (const write of writes) {
        const path = pathFromWrite(write);
        const precondition = write.currentDocument as { exists?: boolean } | undefined;
        if (precondition?.exists === false && documents.has(path)) {
          throw new Error("document_already_exists");
        }
        documents.set(path, dataFromWrite(write));
      }
      committedWrites.push(writes);
      return result;
    },
  };
  return { db, documents, committedWrites };
}

const ownerUid = "owner";
const exerciseId = "squat";
const versionId = "version-a";
const runId = "a".repeat(64);
const contentHash = "b".repeat(64);
const model = "qwen/qwen4-35b-a3b";
const promptVersion = "exercise-validation-v1";
const versionPath =
  "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId + "/versions/" + versionId;
const rootPath = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;

function setup() {
  return createMemoryFirestore({
    [rootPath]: {
      exerciseId,
      latestVersionId: versionId,
      latestVersionNumber: 1,
    },
    [versionPath]: {
      versionId,
      exerciseId,
      contentHash,
    },
  });
}

function reserveInput(now = new Date("2026-12-20T12:00:00.000Z")) {
  return {
    uid: ownerUid,
    exerciseId,
    versionId,
    runId,
    model,
    promptVersion,
    now,
  };
}

function validation(now = new Date("2026-12-20T12:00:30.000Z")): ExerciseValidationDocument {
  return {
    runId,
    versionId,
    contentHash,
    status: "completed",
    model,
    promptVersion,
    createdAt: now,
    summary: "A fonte sustenta parcialmente a afirmação.",
    limitations: ["A evidência tem escopo limitado."],
    claimAssessments: [{
      claimId: "claim-1",
      assessment: "partially_supported",
      summary: "A fonte não cobre todos os detalhes.",
      sourceIds: ["source-1"],
    }],
    usage: {
      inputTokens: 450,
      outputTokens: 300,
      reportedCostUsd: 0.001,
    },
  };
}

test("validation reservation binds an immutable version and creates one leased run", async () => {
  const memory = setup();
  const db = memory.db as unknown as Pick<FirestoreRest, "transaction">;
  const result = await reserveExerciseValidation(db, reserveInput());

  assert.equal(result.kind, "reserved");
  assert.equal(memory.committedWrites.filter((writes) => writes.length > 0).length, 1);
  assert.equal(memory.committedWrites[0].length, 1);
  const runWrite = memory.committedWrites[0][0];
  assert.equal(pathFromWrite(runWrite), versionPath + "/validationRuns/" + runId);
  assert.deepEqual(runWrite.currentDocument, { exists: false });
  const run = dataFromWrite(runWrite);
  assert.equal(run.status, "running");
  assert.equal(run.runId, runId);
  assert.equal(run.validationId, runId);
  assert.equal(run.contentHash, contentHash);
  assert.equal(run.actorUid, ownerUid);
  assert.equal(Date.parse(String(run.leaseExpiresAt)), Date.parse("2026-12-20T12:06:00.000Z"));
});

test("repeating the same deterministic validation run returns in progress without another write", async () => {
  const memory = setup();
  const db = memory.db as unknown as Pick<FirestoreRest, "transaction">;
  const first = await reserveExerciseValidation(db, reserveInput());
  const second = await reserveExerciseValidation(db, reserveInput(new Date("2026-12-20T12:00:10.000Z")));

  assert.equal(first.kind, "reserved");
  assert.equal(second.kind, "in_progress");
  assert.equal(memory.committedWrites.filter((writes) => writes.length > 0).length, 1);
});

test("a terminal validation is returned instead of dispatching another provider call", async () => {
  const memory = setup();
  const db = memory.db as unknown as Pick<FirestoreRest, "transaction">;
  await reserveExerciseValidation(db, reserveInput());
  const completed = await completeExerciseValidation(db, {
    uid: ownerUid,
    exerciseId,
    versionId,
    runId,
    validation: validation(),
    now: new Date("2026-12-20T12:00:30.000Z"),
  });
  const repeated = await reserveExerciseValidation(db, reserveInput(new Date("2026-12-20T12:01:00.000Z")));

  assert.equal(completed.kind, "completed");
  assert.equal(repeated.kind, "already_completed");
  assert.equal((repeated.validation as StoredDocument).status, "completed");
  assert.equal(memory.committedWrites.filter((writes) => writes.length > 0).length, 2);
  assert.equal(
    memory.documents.get(versionPath + "/validationRuns/" + runId)?.status,
    "succeeded",
  );
  assert.equal(
    memory.documents.get(versionPath + "/validations/" + runId)?.runId,
    runId,
  );
});

test("expired validation run is closed as indeterminate with an immutable failure record", async () => {
  const expiredRun = {
    schemaVersion: 1,
    runId,
    validationId: runId,
    versionId,
    contentHash,
    status: "running",
    model,
    promptVersion,
    actorUid: ownerUid,
    createdAt: new Date("2026-12-20T11:50:00.000Z"),
    updatedAt: new Date("2026-12-20T11:50:00.000Z"),
    leaseExpiresAt: new Date("2026-12-20T11:54:00.000Z"),
  };
  const memory = createMemoryFirestore({
    [rootPath]: { exerciseId, latestVersionId: versionId, latestVersionNumber: 1 },
    [versionPath]: { versionId, exerciseId, contentHash },
    [versionPath + "/validationRuns/" + runId]: expiredRun,
  });
  const db = memory.db as unknown as Pick<FirestoreRest, "transaction">;
  const result = await reserveExerciseValidation(
    db,
    reserveInput(new Date("2026-12-20T12:00:00.000Z")),
  );

  assert.equal(result.kind, "indeterminate");
  assert.equal(memory.documents.get(versionPath + "/validationRuns/" + runId)?.status, "indeterminate");
  const failed = memory.documents.get(versionPath + "/validations/" + runId);
  assert.equal(failed?.status, "failed");
  assert.deepEqual(failed?.limitations, ["validation_failed:lease_expired"]);
  assert.equal(memory.committedWrites[0].length, 2);
});

test("reservation refuses stale versions and malformed owner/version inputs", async () => {
  const stale = setup();
  stale.documents.set(rootPath, {
    exerciseId,
    latestVersionId: "newer-version",
    latestVersionNumber: 2,
  });
  const staleDb = stale.db as unknown as Pick<FirestoreRest, "transaction">;
  assert.deepEqual(await reserveExerciseValidation(staleDb, reserveInput()), { kind: "stale_version" });
  assert.equal(stale.committedWrites.length, 1);
  assert.equal(stale.committedWrites[0].length, 0);

  const db = setup().db as unknown as Pick<FirestoreRest, "transaction">;
  await assert.rejects(
    reserveExerciseValidation(db, { ...reserveInput(), uid: "invalid/uid" }),
    TypeError,
  );
});

test("validation completion commits the create-only result and run terminal state together", async () => {
  const memory = setup();
  const db = memory.db as unknown as Pick<FirestoreRest, "transaction">;
  await reserveExerciseValidation(db, reserveInput());
  const result = await completeExerciseValidation(db, {
    uid: ownerUid,
    exerciseId,
    versionId,
    runId,
    validation: validation(),
    now: new Date("2026-12-20T12:00:30.000Z"),
  });

  assert.equal(result.kind, "completed");
  const writes = memory.committedWrites.at(-1) ?? [];
  assert.equal(writes.length, 2);
  const validationWrite = writes.find((write) => pathFromWrite(write).endsWith("/validations/" + runId));
  const runWrite = writes.find((write) => pathFromWrite(write).endsWith("/validationRuns/" + runId));
  assert.ok(validationWrite);
  assert.ok(runWrite);
  assert.deepEqual(validationWrite.currentDocument, { exists: false });
  assert.equal(dataFromWrite(validationWrite).status, "completed");
  assert.equal(dataFromWrite(runWrite).status, "succeeded");
  assert.equal(dataFromWrite(runWrite).leaseExpiresAt, null);

  const writeCount = memory.committedWrites.filter((writes) => writes.length > 0).length;
  const repeated = await completeExerciseValidation(db, {
    uid: ownerUid,
    exerciseId,
    versionId,
    runId,
    validation: validation(),
    now: new Date("2026-12-20T12:00:40.000Z"),
  });
  assert.equal(repeated.kind, "already_completed");
  if (repeated.kind === "already_completed") assert.equal(repeated.runStatus, "succeeded");
  assert.equal(memory.committedWrites.filter((writes) => writes.length > 0).length, writeCount);
});

test("ambiguous provider transport result is stored as an indeterminate run, not a retryable failure", async () => {
  const memory = setup();
  const db = memory.db as unknown as Pick<FirestoreRest, "transaction">;
  await reserveExerciseValidation(db, reserveInput());
  const now = new Date("2026-12-20T12:00:30.000Z");
  const failedValidation: ExerciseValidationDocument = {
    ...validation(now),
    status: "failed",
    summary: "A validação não pôde ser confirmada.",
    limitations: ["validation_failed:provider_transport_indeterminate"],
    claimAssessments: [],
  };

  const result = await completeExerciseValidation(db, {
    uid: ownerUid,
    exerciseId,
    versionId,
    runId,
    validation: failedValidation,
    now,
    terminalStatus: "indeterminate",
  });

  assert.equal(result.kind, "completed");
  if (result.kind !== "completed") return;
  assert.equal(result.runStatus, "indeterminate");
  assert.equal((result.validation as StoredDocument).status, "failed");
  assert.equal(memory.documents.get(versionPath + "/validationRuns/" + runId)?.status, "indeterminate");
  assert.equal(memory.documents.get(versionPath + "/validations/" + runId)?.status, "failed");

  const repeated = await reserveExerciseValidation(
    db,
    reserveInput(new Date("2026-12-20T12:01:00.000Z")),
  );
  assert.equal(repeated.kind, "indeterminate");
});

test("expired run cannot be completed by a stale worker", async () => {
  const expiredRun = {
    schemaVersion: 1,
    runId,
    validationId: runId,
    versionId,
    contentHash,
    status: "running",
    model,
    promptVersion,
    actorUid: ownerUid,
    createdAt: new Date("2026-12-20T11:50:00.000Z"),
    updatedAt: new Date("2026-12-20T11:50:00.000Z"),
    leaseExpiresAt: new Date("2026-12-20T11:54:00.000Z"),
  };
  const memory = createMemoryFirestore({
    [versionPath]: { versionId, exerciseId, contentHash },
    [versionPath + "/validationRuns/" + runId]: expiredRun,
  });
  const db = memory.db as unknown as Pick<FirestoreRest, "transaction">;
  const result = await completeExerciseValidation(db, {
    uid: ownerUid,
    exerciseId,
    versionId,
    runId,
    validation: validation(),
    now: new Date("2026-12-20T12:00:00.000Z"),
  });

  assert.equal(result.kind, "run_not_active");
  assert.equal(memory.committedWrites.length, 1);
  assert.equal(memory.committedWrites[0].length, 0);
});
