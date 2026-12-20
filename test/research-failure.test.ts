import assert from "node:assert/strict";
import test from "node:test";
import {
  FirestoreRest,
  decodeDocument,
  toFirestoreValue,
  type FirestoreDocument,
} from "../src/features/enrichment/server/firestore-rest.ts";
import { failExerciseResearch } from "../src/features/enrichment/server/research-failure.ts";

type CommitBody = { transaction?: string; writes?: Record<string, unknown>[] };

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
  const commits: CommitBody[] = [];
  let sequence = 0;

  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const rawBody = typeof init?.body === "string" ? init.body : undefined;
    if (url.pathname.endsWith("/documents:beginTransaction")) {
      sequence += 1;
      return jsonResponse({ transaction: "failure-tx-" + sequence });
    }
    if (url.pathname.endsWith("/documents:commit")) {
      commits.push(JSON.parse(rawBody ?? "{}") as CommitBody);
      return jsonResponse({});
    }
    if (url.pathname.endsWith("/documents:rollback")) return jsonResponse({});
    const marker = "/documents/";
    const index = url.pathname.indexOf(marker);
    if (index < 0) return jsonResponse({ error: { status: "NOT_FOUND" } }, 404);
    const path = decodeURIComponent(url.pathname.slice(index + marker.length));
    const doc = documents.get(path);
    return doc
      ? jsonResponse(doc)
      : jsonResponse({ error: { status: "NOT_FOUND", message: path } }, 404);
  }) as typeof fetch;

  return { fetchImpl, commits };
}

const now = new Date("2026-12-19T12:00:00.000Z");
const uid = "owner";
const exerciseId = "exercise-a";
const requestId = "request-a";
const rootPath = "users/owner/exerciseEnrichments/exercise-a";
const requestPath = rootPath + "/requests/" + requestId;
const leaseExpiresAt = new Date(now.getTime() + 180_000).toISOString();

function initial(overrides: {
  request?: Record<string, unknown>;
  root?: Record<string, unknown>;
} = {}) {
  return {
    [requestPath]: overrides.request ?? {
      status: "running",
      exerciseId,
      leaseExpiresAt,
      startedAt: now.toISOString(),
    },
    [rootPath]: overrides.root ?? {
      exerciseId,
      activeRequestId: requestId,
      activeRequestLeaseExpiresAt: leaseExpiresAt,
    },
  };
}

function input(overrides: Partial<Parameters<typeof failExerciseResearch>[1]> = {}) {
  return {
    uid,
    exerciseId,
    requestId,
    status: "failed" as const,
    failureCode: "provider_failed",
    now,
    ...overrides,
  };
}

function writes(mock: ReturnType<typeof createFirestoreMock>) {
  return mock.commits[0]?.writes ?? [];
}

function dataFromWrite(write: Record<string, unknown> | undefined) {
  assert.ok(write);
  const update = write.update as { fields: FirestoreDocument["fields"] };
  return decodeDocument({ name: "written", fields: update.fields } as FirestoreDocument);
}

function writeForPath(mock: ReturnType<typeof createFirestoreMock>, path: string) {
  const fullName = "projects/test-project/databases/(default)/documents/" + path;
  return writes(mock).find((write) => {
    const update = write.update as { name?: string } | undefined;
    return update?.name === fullName;
  });
}

test("known provider failure updates request and releases its lock atomically", async () => {
  const mock = createFirestoreMock(initial());
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await failExerciseResearch(db, input());

  assert.deepEqual(result, { kind: "updated", status: "failed" });
  assert.equal(writes(mock).length, 2);
  assert.equal(dataFromWrite(writeForPath(mock, requestPath)).status, "failed");
  assert.deepEqual(
    dataFromWrite(writeForPath(mock, requestPath)).failure,
    { code: "provider_failed" },
  );
  assert.equal(dataFromWrite(writeForPath(mock, rootPath)).activeRequestId, null);
  assert.equal(
    (writeForPath(mock, requestPath)?.update as { fields: Record<string, Record<string, unknown>> }).fields.finishedAt.timestampValue,
    now.toISOString(),
  );
});

test("indeterminate provider result is terminal and releases the matching lock", async () => {
  const mock = createFirestoreMock(initial());
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await failExerciseResearch(db, input({
    status: "indeterminate",
    failureCode: "provider_indeterminate",
  }));

  assert.deepEqual(result, { kind: "updated", status: "indeterminate" });
  assert.equal(dataFromWrite(writeForPath(mock, requestPath)).status, "indeterminate");
  assert.deepEqual(
    dataFromWrite(writeForPath(mock, requestPath)).failure,
    { code: "provider_indeterminate" },
  );
});

test("stale worker cannot clear a newer request's lock", async () => {
  const mock = createFirestoreMock(initial({
    root: {
      exerciseId,
      activeRequestId: "request-newer",
      activeRequestLeaseExpiresAt: leaseExpiresAt,
    },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await failExerciseResearch(db, input());

  assert.deepEqual(result, { kind: "lock_lost" });
  assert.equal(writes(mock).length, 0);
});

test("terminal request is not overwritten by a delayed provider failure", async () => {
  const mock = createFirestoreMock(initial({
    request: {
      status: "succeeded",
      exerciseId,
      resultVersionId: "version-a",
    },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await failExerciseResearch(db, input());

  assert.deepEqual(result, { kind: "already_terminal", status: "succeeded" });
  assert.equal(writes(mock).length, 0);
});

test("missing or non-running requests cannot be finalized as provider failures", async () => {
  const missing = createFirestoreMock({});
  const missingDb = new FirestoreRest("test-project", "owner-token", missing.fetchImpl);
  assert.deepEqual(await failExerciseResearch(missingDb, input()), { kind: "not_found" });
  assert.equal(writes(missing).length, 0);

  const reserved = createFirestoreMock(initial({
    request: { status: "reserved", exerciseId, leaseExpiresAt },
  }));
  const reservedDb = new FirestoreRest("test-project", "owner-token", reserved.fetchImpl);
  assert.deepEqual(
    await failExerciseResearch(reservedDb, input()),
    { kind: "invalid_state", status: "reserved" },
  );
  assert.equal(writes(reserved).length, 0);
});
