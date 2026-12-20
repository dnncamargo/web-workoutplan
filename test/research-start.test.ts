import assert from "node:assert/strict";
import test from "node:test";
import {
  FirestoreRest,
  decodeDocument,
  toFirestoreValue,
  type FirestoreDocument,
} from "../src/features/enrichment/server/firestore-rest.ts";
import { startExerciseResearch } from "../src/features/enrichment/server/research-start.ts";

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
  const calls: { url: string; method: string; body?: Record<string, unknown> }[] = [];
  const commits: CommitBody[] = [];
  let sequence = 0;

  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const rawBody = typeof init?.body === "string" ? init.body : undefined;
    calls.push({
      url: String(input),
      method: init?.method ?? "GET",
      ...(rawBody ? { body: JSON.parse(rawBody) as Record<string, unknown> } : {}),
    });

    if (url.pathname.endsWith("/documents:beginTransaction")) {
      sequence += 1;
      return jsonResponse({ transaction: "start-tx-" + sequence });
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

  return { fetchImpl, calls, commits };
}

const now = new Date("2026-12-19T12:00:00.000Z");
const uid = "owner";
const exerciseId = "exercise-a";
const requestId = "request-a";
const rootPath = "users/owner/exerciseEnrichments/exercise-a";
const requestPath = rootPath + "/requests/" + requestId;
const day = "2026-12-19";
const month = "2026-12";
const dayPath = "users/owner/exerciseEnrichmentUsage/day-" + day;
const monthPath = "users/owner/exerciseEnrichmentUsage/month-" + month;
const lease = new Date(now.getTime() + 30_000).toISOString();

function initial(overrides: {
  request?: Record<string, unknown>;
  root?: Record<string, unknown>;
  day?: Record<string, unknown> | null;
  month?: Record<string, unknown> | null;
} = {}) {
  const documents: Record<string, Record<string, unknown>> = {
    [requestPath]: {
      status: "reserved",
      exerciseId,
      leaseExpiresAt: lease,
      reservedAt: now.toISOString(),
    },
    [rootPath]: {
      activeRequestId: requestId,
      activeRequestLeaseExpiresAt: lease,
      latestVersionId: null,
      latestVersionNumber: 0,
    },
  };
  if (overrides.request) documents[requestPath] = overrides.request;
  if (overrides.root) documents[rootPath] = overrides.root;
  if (overrides.day !== null) documents[dayPath] = overrides.day ?? {
    periodType: "day",
    periodKey: day,
    startedCount: 1,
  };
  if (overrides.month !== null) documents[monthPath] = overrides.month ?? {
    periodType: "month",
    periodKey: month,
    startedCount: 8,
  };
  return documents;
}

function input(overrides: Partial<Parameters<typeof startExerciseResearch>[1]> = {}) {
  return { uid, exerciseId, requestId, now, ...overrides };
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

test("reserved to running and both usage increments commit atomically", async () => {
  const mock = createFirestoreMock(initial());
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await startExerciseResearch(db, input());

  assert.equal(result.kind, "started");
  if (result.kind !== "started") return;
  assert.equal(result.request.status, "running");
  assert.equal((result.request.startedAt as Date).toISOString(), now.toISOString());
  assert.equal(result.root.activeRequestId, requestId);
  assert.equal(result.dayUsage.startedCount, 2);
  assert.equal(result.monthUsage.startedCount, 9);

  assert.equal(mock.commits.length, 1);
  assert.equal(writes(mock).length, 4);
  assert.equal(dataFromWrite(writeForPath(mock, requestPath)).status, "running");
  assert.equal(dataFromWrite(writeForPath(mock, rootPath)).activeRequestLeaseExpiresAt, (result.request.leaseExpiresAt as Date).toISOString());
  assert.equal(dataFromWrite(writeForPath(mock, dayPath)).startedCount, 2);
  assert.equal(dataFromWrite(writeForPath(mock, monthPath)).startedCount, 9);
  assert.equal(
    mock.commits[0].transaction,
    "start-tx-1",
  );
});

test("missing daily and monthly usage documents are created, not overwritten unconditionally", async () => {
  const mock = createFirestoreMock(initial({ day: null, month: null }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await startExerciseResearch(db, input());

  assert.equal(result.kind, "started");
  assert.equal(writes(mock).length, 4);
  assert.deepEqual(writeForPath(mock, dayPath)?.currentDocument, { exists: false });
  assert.deepEqual(writeForPath(mock, monthPath)?.currentDocument, { exists: false });
});

test("daily quota limit fails reservation and releases lock without incrementing usage", async () => {
  const mock = createFirestoreMock(initial({
    day: { periodType: "day", periodKey: day, startedCount: 3 },
    month: { periodType: "month", periodKey: month, startedCount: 12 },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await startExerciseResearch(db, input());

  assert.deepEqual(result, { kind: "quota_exceeded", period: "day" });
  assert.equal(writes(mock).length, 2);
  assert.equal(dataFromWrite(writeForPath(mock, requestPath)).status, "failed");
  assert.equal((dataFromWrite(writeForPath(mock, requestPath)).failure as Record<string, unknown>).period, "day");
  assert.equal(dataFromWrite(writeForPath(mock, rootPath)).activeRequestId, null);
  assert.equal(writeForPath(mock, dayPath), undefined);
  assert.equal(writeForPath(mock, monthPath), undefined);
});

test("monthly quota limit fails reservation without incrementing either usage counter", async () => {
  const mock = createFirestoreMock(initial({
    day: { periodType: "day", periodKey: day, startedCount: 2 },
    month: { periodType: "month", periodKey: month, startedCount: 30 },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await startExerciseResearch(db, input());

  assert.deepEqual(result, { kind: "quota_exceeded", period: "month" });
  assert.equal(writes(mock).length, 2);
  assert.equal((dataFromWrite(writeForPath(mock, requestPath)).failure as Record<string, unknown>).period, "month");
  assert.equal(writeForPath(mock, dayPath), undefined);
  assert.equal(writeForPath(mock, monthPath), undefined);
});

test("expired reserved lease fails before dispatch and consumes no quota", async () => {
  const expiredLease = new Date(now.getTime() - 1).toISOString();
  const mock = createFirestoreMock(initial({
    request: { status: "reserved", leaseExpiresAt: expiredLease },
    root: { activeRequestId: requestId, activeRequestLeaseExpiresAt: expiredLease },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await startExerciseResearch(db, input());

  assert.deepEqual(result, { kind: "reservation_expired" });
  assert.equal(writes(mock).length, 2);
  assert.equal((dataFromWrite(writeForPath(mock, requestPath)).failure as Record<string, unknown>).code, "reservation_expired");
  assert.equal(dataFromWrite(writeForPath(mock, rootPath)).activeRequestId, null);
  assert.equal(writeForPath(mock, dayPath), undefined);
  assert.equal(writeForPath(mock, monthPath), undefined);
});

test("lost root lock prevents transition and quota consumption", async () => {
  const mock = createFirestoreMock(initial({
    root: { activeRequestId: "other-request", activeRequestLeaseExpiresAt: lease },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await startExerciseResearch(db, input());

  assert.deepEqual(result, { kind: "lock_lost" });
  assert.equal(writes(mock).length, 0);
});

test("retry of an already running request does not consume quota or start provider work again", async () => {
  const mock = createFirestoreMock(initial({
    request: { status: "running", leaseExpiresAt: new Date(now.getTime() + 180_000).toISOString() },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await startExerciseResearch(db, input());

  assert.equal(result.kind, "already_running");
  assert.equal(writes(mock).length, 0);
});

test("terminal request is not restarted", async () => {
  const mock = createFirestoreMock(initial({
    request: { status: "succeeded", resultVersionId: "version-a" },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await startExerciseResearch(db, input());

  assert.equal(result.kind, "terminal");
  assert.equal(writes(mock).length, 0);
});

test("malformed usage count fails closed without writing", async () => {
  const mock = createFirestoreMock(initial({
    day: { periodType: "day", periodKey: day, startedCount: 2.5 },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await startExerciseResearch(db, input());

  assert.deepEqual(result, { kind: "usage_corrupt", period: "day" });
  assert.equal(writes(mock).length, 0);
});

test("missing request cannot consume quota", async () => {
  const mock = createFirestoreMock({
    [rootPath]: { activeRequestId: requestId, activeRequestLeaseExpiresAt: lease },
  });
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await startExerciseResearch(db, input());

  assert.equal(result.kind, "not_found");
  assert.equal(writes(mock).length, 0);
});
