import assert from "node:assert/strict";
import test from "node:test";
import {
  FirestoreRest,
  decodeDocument,
  toFirestoreValue,
  type FirestoreDocument,
} from "../src/features/enrichment/server/firestore-rest.ts";
import { hashCanonicalExerciseSnapshot, reserveExerciseResearch } from "../src/features/enrichment/server/research-reservation.ts";

type RecordedCall = {
  url: string;
  method: string;
  body?: Record<string, unknown>;
};

type CommitBody = {
  transaction?: string;
  writes?: Record<string, unknown>[];
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function firestoreDocument(path: string, data: Record<string, unknown>): FirestoreDocument {
  return {
    name: "projects/test-project/databases/(default)/documents/" + path,
    fields: Object.fromEntries(
      Object.entries(data).map(([key, value]) => [key, toFirestoreValue(value)]),
    ),
  } as FirestoreDocument;
}

function createFirestoreMock(initial: Record<string, Record<string, unknown>> = {}) {
  const documents = new Map(
    Object.entries(initial).map(([path, data]) => [path, firestoreDocument(path, data)]),
  );
  const calls: RecordedCall[] = [];
  const commits: CommitBody[] = [];
  let transactionSequence = 0;

  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const rawBody = typeof init?.body === "string" ? init.body : undefined;
    calls.push({
      url: String(input),
      method: init?.method ?? "GET",
      ...(rawBody ? { body: JSON.parse(rawBody) as Record<string, unknown> } : {}),
    });

    if (url.pathname.endsWith("/documents:beginTransaction")) {
      transactionSequence += 1;
      return jsonResponse({ transaction: "tx-" + transactionSequence });
    }

    if (url.pathname.endsWith("/documents:commit")) {
      commits.push(JSON.parse(rawBody ?? "{}") as CommitBody);
      return jsonResponse({});
    }

    if (url.pathname.endsWith("/documents:rollback")) {
      return jsonResponse({});
    }

    const marker = "/documents/";
    const markerIndex = url.pathname.indexOf(marker);
    if (markerIndex < 0) return jsonResponse({ error: { status: "NOT_FOUND" } }, 404);

    const path = decodeURIComponent(url.pathname.slice(markerIndex + marker.length));
    const doc = documents.get(path);
    if (!doc) return jsonResponse({ error: { status: "NOT_FOUND", message: path } }, 404);
    return jsonResponse(doc);
  }) as typeof fetch;

  return { fetchImpl, calls, commits };
}

const now = new Date("2026-12-19T12:00:00.000Z");
const uid = "owner";
const exerciseId = "exercise-a";
const requestId = "request-new";
const rootPath = "users/owner/exerciseEnrichments/exercise-a";
const exercisePath = "users/owner/exercises/exercise-a";
const exercise = {
  id: exerciseId,
  name: "Agachamento",
  primaryClassification: { kind: "muscle-group", name: "Quadríceps femoral" },
  execution: { kind: "single" },
};

function input(overrides: Partial<Parameters<typeof reserveExerciseResearch>[1]> = {}) {
  return {
    uid,
    exerciseId,
    requestId,
    requestFingerprint: "fingerprint-one",
    idempotencyKeyHash: "hashed-idempotency-key",
    now,
    model: "deepseek/deepseek-v4.1-flash-1214",
    promptVersion: "exercise-research-v1",
    ...overrides,
  };
}

function committedWrites(mock: ReturnType<typeof createFirestoreMock>): Record<string, unknown>[] {
  return mock.commits[0]?.writes ?? [];
}

test("canonical snapshot hashing ignores unrelated fields but detects relevant exercise changes", () => {
  const withMetadata = { ...exercise, updatedAt: "2026-12-19T10:00:00.000Z" };
  assert.equal(
    hashCanonicalExerciseSnapshot(withMetadata),
    hashCanonicalExerciseSnapshot(exercise),
  );
  assert.notEqual(
    hashCanonicalExerciseSnapshot({ ...exercise, name: "Agachamento frontal" }),
    hashCanonicalExerciseSnapshot(exercise),
  );
  assert.notEqual(
    hashCanonicalExerciseSnapshot({ ...exercise, primaryClassification: { kind: "specific-muscle", name: "Reto femoral" } }),
    hashCanonicalExerciseSnapshot(exercise),
  );
  const legacy = { ...exercise, primaryClassification: undefined, relationship: { kind: "base" } };
  assert.notEqual(
    hashCanonicalExerciseSnapshot({ ...legacy, relationship: { kind: "variation", baseExerciseId: "old-base" } }),
    hashCanonicalExerciseSnapshot(legacy),
  );
});

test("new reservation atomically creates request and root lock without usage writes", async () => {
  const mock = createFirestoreMock({ [exercisePath]: exercise });
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await reserveExerciseResearch(db, input());

  assert.equal(result.kind, "reserved");
  if (result.kind !== "reserved") return;

  assert.equal(result.exercise.name, "Agachamento");
  assert.equal(result.exerciseSnapshotHash.length, 64);
  assert.equal(result.reservation.status, "reserved");
  assert.equal(result.root.activeRequestId, requestId);
  assert.equal(result.root.latestVersionNumber, 0);

  assert.equal(mock.commits.length, 1);
  assert.equal(committedWrites(mock).length, 2);
  const requestWrite = committedWrites(mock).find((write) => {
    const update = write.update as { name?: string } | undefined;
    return update?.name?.endsWith("/requests/" + requestId);
  });
  assert.ok(requestWrite);
  assert.deepEqual(requestWrite.currentDocument, { exists: false });

  const rootWrite = committedWrites(mock).find((write) => {
    const update = write.update as { name?: string } | undefined;
    return update?.name === "projects/test-project/databases/(default)/documents/" + rootPath;
  });
  assert.ok(rootWrite);
  const rootFields = (rootWrite.update as { fields: FirestoreDocument["fields"] }).fields;
  const rootData = decodeDocument({ name: "root", fields: rootFields } as FirestoreDocument);
  assert.equal(rootData.activeRequestId, requestId);

  const writtenPaths = committedWrites(mock).map((write) =>
    String((write.update as { name?: string } | undefined)?.name ?? ""),
  );
  assert.equal(writtenPaths.some((path) => path.includes("exerciseEnrichmentUsage")), false);
});

test("same idempotency key returns its existing request without creating another reservation", async () => {
  const existingPath = rootPath + "/requests/" + requestId;
  const mock = createFirestoreMock({
    [exercisePath]: exercise,
    [existingPath]: {
      requestFingerprint: "fingerprint-one",
      status: "succeeded",
      resultVersionId: "version-one",
    },
  });
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await reserveExerciseResearch(db, input());

  assert.equal(result.kind, "existing");
  if (result.kind !== "existing") return;
  assert.equal(result.request.status, "succeeded");
  assert.equal(result.request.resultVersionId, "version-one");
  assert.equal(result.request.requestId, requestId);
  assert.equal(committedWrites(mock).length, 0);
});

test("an existing reserved request exposes its canonical snapshot for safe start recovery", async () => {
  const existingPath = rootPath + "/requests/" + requestId;
  const leaseExpiresAt = new Date(now.getTime() + 15_000).toISOString();
  const mock = createFirestoreMock({
    [exercisePath]: exercise,
    [rootPath]: {
      activeRequestId: requestId,
      activeRequestLeaseExpiresAt: leaseExpiresAt,
    },
    [existingPath]: {
      requestFingerprint: "fingerprint-one",
      status: "reserved",
      leaseExpiresAt,
    },
  });
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await reserveExerciseResearch(db, input());

  assert.equal(result.kind, "existing");
  if (result.kind !== "existing") return;
  assert.equal(result.request.status, "reserved");
  assert.equal(result.exercise.name, "Agachamento");
  assert.equal(result.exerciseSnapshotHash.length, 64);
  assert.equal(committedWrites(mock).length, 0);
});

test("reusing an idempotency key with another fingerprint is rejected", async () => {
  const existingPath = rootPath + "/requests/" + requestId;
  const mock = createFirestoreMock({
    [exercisePath]: exercise,
    [existingPath]: {
      requestFingerprint: "different-fingerprint",
      status: "failed",
    },
  });
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await reserveExerciseResearch(db, input());

  assert.equal(result.kind, "idempotency_conflict");
  assert.equal(committedWrites(mock).length, 0);
});

test("another unexpired active request blocks a new reservation", async () => {
  const activeRequestId = "request-active";
  const mock = createFirestoreMock({
    [exercisePath]: exercise,
    [rootPath]: {
      activeRequestId,
      activeRequestLeaseExpiresAt: new Date(now.getTime() + 60_000).toISOString(),
    },
    [rootPath + "/requests/" + activeRequestId]: {
      status: "running",
      leaseExpiresAt: new Date(now.getTime() + 60_000).toISOString(),
    },
  });
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await reserveExerciseResearch(db, input());

  assert.deepEqual(result, { kind: "in_progress", activeRequestId });
  assert.equal(committedWrites(mock).length, 0);
});

test("expired reserved request is failed and replaced atomically without consuming quota", async () => {
  const previousRequestId = "request-expired";
  const previousPath = rootPath + "/requests/" + previousRequestId;
  const mock = createFirestoreMock({
    [exercisePath]: exercise,
    [rootPath]: {
      activeRequestId: previousRequestId,
      latestVersionNumber: 4,
    },
    [previousPath]: {
      status: "reserved",
      leaseExpiresAt: new Date(now.getTime() - 1_000).toISOString(),
    },
  });
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await reserveExerciseResearch(db, input());

  assert.equal(result.kind, "reserved");
  if (result.kind !== "reserved") return;

  assert.equal(result.root.activeRequestId, requestId);
  assert.equal(result.root.latestVersionNumber, 4);
  assert.equal(committedWrites(mock).length, 3);

  const previousWrite = committedWrites(mock).find((write) => {
    const update = write.update as { name?: string } | undefined;
    return update?.name?.endsWith("/requests/" + previousRequestId);
  });
  assert.ok(previousWrite);
  const previousFields = (previousWrite.update as { fields: FirestoreDocument["fields"] }).fields;
  const previousData = decodeDocument({ name: "previous", fields: previousFields } as FirestoreDocument);
  assert.equal(previousData.status, "failed");
  assert.deepEqual(previousData.failure, { code: "reservation_expired" });

  const nextRequestWrite = committedWrites(mock).find((write) => {
    const update = write.update as { name?: string } | undefined;
    return update?.name?.endsWith("/requests/" + requestId);
  });
  assert.deepEqual(nextRequestWrite?.currentDocument, { exists: false });
});

test("expired running request becomes indeterminate and is never automatically retried", async () => {
  const previousRequestId = "request-unknown";
  const previousPath = rootPath + "/requests/" + previousRequestId;
  const mock = createFirestoreMock({
    [exercisePath]: exercise,
    [rootPath]: { activeRequestId: previousRequestId },
    [previousPath]: {
      status: "running",
      leaseExpiresAt: new Date(now.getTime() - 1_000).toISOString(),
    },
  });
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await reserveExerciseResearch(db, input());

  assert.equal(result.kind, "reserved");
  const previousWrite = committedWrites(mock).find((write) => {
    const update = write.update as { name?: string } | undefined;
    return update?.name?.endsWith("/requests/" + previousRequestId);
  });
  assert.ok(previousWrite);
  const previousFields = (previousWrite.update as { fields: FirestoreDocument["fields"] }).fields;
  const previousData = decodeDocument({ name: "previous", fields: previousFields } as FirestoreDocument);
  assert.equal(previousData.status, "indeterminate");
  assert.deepEqual(previousData.failure, { code: "execution_lease_expired" });
});

test("an active request with a missing lease is recovered as indeterminate", async () => {
  const previousRequestId = "request-without-lease";
  const previousPath = rootPath + "/requests/" + previousRequestId;
  const mock = createFirestoreMock({
    [exercisePath]: exercise,
    [rootPath]: { activeRequestId: previousRequestId },
    [previousPath]: { status: "running" },
  });
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await reserveExerciseResearch(db, input());

  assert.equal(result.kind, "reserved");
  const previousWrite = committedWrites(mock).find((write) => {
    const update = write.update as { name?: string } | undefined;
    return update?.name?.endsWith("/requests/" + previousRequestId);
  });
  assert.ok(previousWrite);
  const previousFields = (previousWrite.update as { fields: FirestoreDocument["fields"] }).fields;
  const previousData = decodeDocument({ name: "previous", fields: previousFields } as FirestoreDocument);
  assert.equal(previousData.status, "indeterminate");
  assert.deepEqual(previousData.failure, { code: "execution_lease_expired" });
});

test("missing canonical exercise does not create a request or root", async () => {
  const mock = createFirestoreMock();
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await reserveExerciseResearch(db, input());

  assert.equal(result.kind, "not_found");
  assert.equal(committedWrites(mock).length, 0);
});
