import assert from "node:assert/strict";
import test from "node:test";
import {
  FirestoreRest,
  FirestoreRestError,
  type FirestoreDocument,
  type FirestoreTransaction,
  writeDocument,
} from "../src/features/enrichment/server/firestore-rest.ts";

type RecordedCall = {
  url: string;
  method: string;
  body?: Record<string, unknown>;
};

type MockResponse = Response | Error;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function createFetch(responses: MockResponse[]) {
  const calls: RecordedCall[] = [];
  const queue = [...responses];

  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const rawBody = typeof init?.body === "string" ? init.body : undefined;
    calls.push({
      url: String(input),
      method: init?.method ?? "GET",
      ...(rawBody ? { body: JSON.parse(rawBody) as Record<string, unknown> } : {}),
    });

    const next = queue.shift();
    if (!next) throw new Error("Unexpected fetch call.");
    if (next instanceof Error) throw next;
    return next;
  }) as typeof fetch;

  return { fetchImpl, calls, remaining: () => queue.length };
}

function document(value: string): FirestoreDocument {
  return {
    name: "projects/test-project/databases/(default)/documents/users/owner/items/item-a",
    fields: { value: { stringValue: value } },
  };
}

function errorResponse(status: string, httpStatus = 409): Response {
  return jsonResponse({ error: { status, message: status } }, httpStatus);
}

test("Firestore Date values serialize as Firestore timestamps", async () => {
  const mock = createFetch([
    jsonResponse({ transaction: "tx-timestamp" }),
    jsonResponse({}),
  ]);
  const db = new FirestoreRest("test-project", "firebase-id-token", mock.fetchImpl);
  const timestamp = new Date("2026-12-19T12:34:56.000Z");

  await db.transaction(async (tx) => {
    tx.addWrite(writeDocument("users/owner/items/item-a", { createdAt: timestamp }));
  });

  const commit = mock.calls.find((call) => call.url.endsWith("documents:commit"));
  const writes = commit?.body?.writes as Array<{ update: { fields: Record<string, unknown> } }>;
  assert.deepEqual(writes[0].update.fields.createdAt, {
    timestampValue: timestamp.toISOString(),
  });
});

test("Firestore transaction uses one token for begin, reads and commit", async () => {
  const mock = createFetch([
    jsonResponse({ transaction: "tx-one" }),
    jsonResponse(document("read-value")),
    jsonResponse({}),
  ]);
  const db = new FirestoreRest("test-project", "firebase-id-token", mock.fetchImpl);

  const result = await db.transaction(async (tx) => {
    const current = await tx.get("users/owner/items/item-a");
    assert.equal(current?.fields?.value?.stringValue, "read-value");
    tx.addWrite({ update: { name: "projects/test-project/databases/(default)/documents/users/owner/items/item-a" } });
    return "committed";
  });

  assert.equal(result, "committed");
  assert.equal(mock.calls.length, 3);
  assert.match(mock.calls[0].url, /documents:beginTransaction$/);
  assert.equal(mock.calls[0].method, "POST");
  assert.equal(new URL(mock.calls[1].url).searchParams.get("transaction"), "tx-one");
  assert.equal(mock.calls[2].url.endsWith("documents:commit"), true);
  assert.equal(mock.calls[2].body?.transaction, "tx-one");
  assert.equal(Array.isArray(mock.calls[2].body?.writes), true);
  assert.equal(mock.remaining(), 0);
});

test("Firestore transaction rejects reads after the first write and rolls back", async () => {
  const mock = createFetch([
    jsonResponse({ transaction: "tx-one" }),
    jsonResponse({}),
  ]);
  const db = new FirestoreRest("test-project", "firebase-id-token", mock.fetchImpl);

  await assert.rejects(
    db.transaction(async (tx) => {
      tx.addWrite({ update: { name: "documents/item-a" } });
      await tx.get("users/owner/items/item-a");
    }),
    (error: unknown) => error instanceof FirestoreRestError && error.code === "READ_AFTER_WRITE",
  );

  assert.equal(mock.calls.length, 2);
  assert.equal(mock.calls[1].url.endsWith("documents:rollback"), true);
});

test("Firestore transaction rejects adding a write while a read is still pending", async () => {
  let releaseRead!: (response: Response) => void;
  const delayedRead = new Promise<Response>((resolve) => { releaseRead = resolve; });
  const mock = createFetch([
    jsonResponse({ transaction: "tx-one" }),
  ]);
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("/items/item-a")) {
      mock.calls.push({ url, method: init?.method ?? "GET" });
      return delayedRead;
    }
    const response = mock.fetchImpl(input, init);
    return response;
  }) as typeof fetch;
  const db = new FirestoreRest("test-project", "firebase-id-token", fetchImpl);

  const operation = db.transaction(async (tx) => {
    const read = tx.get("users/owner/items/item-a");
    tx.addWrite({ update: { name: "documents/item-a" } });
    await read;
  });

  releaseRead(jsonResponse(document("read-value")));
  await assert.rejects(
    operation,
    (error: unknown) => error instanceof FirestoreRestError && error.code === "READS_PENDING",
  );
});

test("Firestore transaction context cannot be used after the callback finishes", async () => {
  const mock = createFetch([
    jsonResponse({ transaction: "tx-one" }),
    jsonResponse({}),
  ]);
  const db = new FirestoreRest("test-project", "firebase-id-token", mock.fetchImpl);
  let captured: FirestoreTransaction | undefined;

  await db.transaction(async (tx) => {
    captured = tx;
    return undefined;
  });

  assert.ok(captured);
  assert.throws(
    () => captured!.addWrite({ update: { name: "documents/item-a" } }),
    (error: unknown) => error instanceof FirestoreRestError && error.code === "TRANSACTION_CLOSED",
  );
  await assert.rejects(
    captured!.get("users/owner/items/item-a"),
    (error: unknown) => error instanceof FirestoreRestError && error.code === "TRANSACTION_CLOSED",
  );
});

test("ABORTED at commit repeats the callback, all reads and writes with a new token", async () => {
  const mock = createFetch([
    jsonResponse({ transaction: "tx-one" }),
    jsonResponse(document("first-value")),
    errorResponse("ABORTED"),
    jsonResponse({ transaction: "tx-two" }),
    jsonResponse(document("second-value")),
    jsonResponse({}),
  ]);
  const db = new FirestoreRest("test-project", "firebase-id-token", mock.fetchImpl);
  const observed: string[] = [];

  const result = await db.transaction(async (tx) => {
    const current = await tx.get("users/owner/items/item-a");
    const value = current?.fields?.value?.stringValue as string;
    observed.push(value);
    tx.addWrite({ update: { fields: { observed: value } } });
    return value;
  });

  assert.deepEqual(observed, ["first-value", "second-value"]);
  assert.equal(result, "second-value");
  const reads = mock.calls.filter((call) => call.method === "GET");
  assert.deepEqual(reads.map((call) => new URL(call.url).searchParams.get("transaction")), ["tx-one", "tx-two"]);
  const commits = mock.calls.filter((call) => call.url.endsWith("documents:commit"));
  assert.deepEqual(commits.map((call) => call.body?.transaction), ["tx-one", "tx-two"]);
  assert.equal((commits[1].body?.writes as Array<{ update: { fields: { observed: string } } }>)[0].update.fields.observed, "second-value");
});

test("ABORTED during a read rolls back and repeats the complete callback", async () => {
  const mock = createFetch([
    jsonResponse({ transaction: "tx-one" }),
    errorResponse("ABORTED"),
    jsonResponse({}),
    jsonResponse({ transaction: "tx-two" }),
    jsonResponse(document("second-value")),
    jsonResponse({}),
  ]);
  const db = new FirestoreRest("test-project", "firebase-id-token", mock.fetchImpl);
  let callbackCount = 0;

  await db.transaction(async (tx) => {
    callbackCount += 1;
    const current = await tx.get("users/owner/items/item-a");
    tx.addWrite({ update: { fields: { value: current?.fields?.value?.stringValue } } });
  });

  assert.equal(callbackCount, 2);
  assert.equal(mock.calls.filter((call) => call.url.endsWith("documents:beginTransaction")).length, 2);
  assert.equal(mock.calls.filter((call) => call.url.endsWith("documents:rollback")).length, 1);
});

test("ABORTED while beginning a transaction retries with a fresh begin request", async () => {
  const mock = createFetch([
    errorResponse("ABORTED"),
    jsonResponse({ transaction: "tx-two" }),
    jsonResponse(document("value")),
    jsonResponse({}),
  ]);
  const db = new FirestoreRest("test-project", "firebase-id-token", mock.fetchImpl);
  let callbackCount = 0;

  await db.transaction(async (tx) => {
    callbackCount += 1;
    await tx.get("users/owner/items/item-a");
  });

  assert.equal(callbackCount, 1);
  assert.equal(mock.calls.filter((call) => call.url.endsWith("documents:beginTransaction")).length, 2);
});

test("Firestore transaction validates token and attempt bounds before executing work", async () => {
  const invalidToken = createFetch([jsonResponse({})]);
  const db = new FirestoreRest("test-project", "firebase-id-token", invalidToken.fetchImpl);
  let callbackCount = 0;

  await assert.rejects(
    db.transaction(async () => { callbackCount += 1; }),
    (error: unknown) => error instanceof FirestoreRestError && error.code === "INVALID_TRANSACTION",
  );
  assert.equal(callbackCount, 0);

  await assert.rejects(db.transaction(async () => undefined, 0), RangeError);
  await assert.rejects(db.transaction(async () => undefined, 5), RangeError);
  assert.equal(invalidToken.calls.length, 1);
});

test("Firestore transaction stops after the configured retry limit", async () => {
  const responses: MockResponse[] = [];
  for (let index = 0; index < 4; index += 1) {
    responses.push(
      jsonResponse({ transaction: `tx-${index}` }),
      errorResponse("ABORTED"),
      jsonResponse({}),
    );
  }
  const mock = createFetch(responses);
  const db = new FirestoreRest("test-project", "firebase-id-token", mock.fetchImpl);
  let callbackCount = 0;

  await assert.rejects(
    db.transaction(async (tx) => {
      callbackCount += 1;
      await tx.get("users/owner/items/item-a");
    }),
    (error: unknown) => error instanceof FirestoreRestError && error.code === "ABORTED",
  );

  assert.equal(callbackCount, 4);
  assert.equal(mock.calls.filter((call) => call.url.endsWith("documents:beginTransaction")).length, 4);
  assert.equal(mock.remaining(), 0);
});

test("Firestore transaction does not retry permission errors or ambiguous commit transport failures", async () => {
  const permissionDenied = createFetch([errorResponse("PERMISSION_DENIED", 403)]);
  const deniedDb = new FirestoreRest("test-project", "firebase-id-token", permissionDenied.fetchImpl);

  await assert.rejects(
    deniedDb.transaction(async () => undefined),
    (error: unknown) => error instanceof FirestoreRestError && error.code === "PERMISSION_DENIED",
  );
  assert.equal(permissionDenied.calls.length, 1);

  const lostCommitResponse = createFetch([
    jsonResponse({ transaction: "tx-one" }),
    jsonResponse(document("value")),
    new Error("connection reset after commit request"),
  ]);
  const lostCommitDb = new FirestoreRest("test-project", "firebase-id-token", lostCommitResponse.fetchImpl);

  await assert.rejects(
    lostCommitDb.transaction(async (tx) => {
      await tx.get("users/owner/items/item-a");
      tx.addWrite({ update: { fields: { value: "new-value" } } });
    }),
    (error: unknown) => error instanceof FirestoreRestError && error.code === "TIMEOUT",
  );
  assert.equal(lostCommitResponse.calls.length, 3);
  assert.equal(lostCommitResponse.calls.some((call) => call.url.endsWith("documents:rollback")), false);
});


test("Firestore collection listing follows page tokens and preserves document order", async () => {
  const firstPage = document("first");
  const secondPage = {
    ...document("second"),
    name: "projects/test-project/databases/(default)/documents/users/owner/items/item-b",
  };
  const thirdPage = {
    ...document("third"),
    name: "projects/test-project/databases/(default)/documents/users/owner/items/item-c",
  };
  const mock = createFetch([
    jsonResponse({ documents: [firstPage, secondPage], nextPageToken: "page-two" }),
    jsonResponse({ documents: [thirdPage] }),
  ]);
  const db = new FirestoreRest("test-project", "firebase-id-token", mock.fetchImpl);

  const result = await db.list("users/owner/items", 2);

  assert.deepEqual(result.map((item) => item.name.split("/").at(-1)), [
    "item-a",
    "item-b",
    "item-c",
  ]);
  assert.equal(mock.calls.length, 2);
  assert.equal(new URL(mock.calls[0].url).searchParams.get("pageSize"), "2");
  assert.equal(new URL(mock.calls[0].url).searchParams.has("pageToken"), false);
  assert.equal(new URL(mock.calls[1].url).searchParams.get("pageSize"), "2");
  assert.equal(new URL(mock.calls[1].url).searchParams.get("pageToken"), "page-two");
});

test("Firestore collection listing enforces its page and total document bounds", async () => {
  const mock = createFetch([]);
  const db = new FirestoreRest("test-project", "firebase-id-token", mock.fetchImpl);
  await assert.rejects(db.list("users/owner/items", 0), RangeError);
  await assert.rejects(db.list("users/owner/items", 101), RangeError);

  const oversized = createFetch([
    jsonResponse({
      documents: Array.from({ length: 100 }, (_, index) => ({
        ...document(String(index)),
        name: "projects/test-project/databases/(default)/documents/users/owner/items/item-" + index,
      })),
      nextPageToken: "next",
    }),
    jsonResponse({ documents: [document("101")] }),
  ]);
  const oversizedDb = new FirestoreRest("test-project", "firebase-id-token", oversized.fetchImpl);
  await assert.rejects(
    oversizedDb.list("users/owner/items"),
    (error: unknown) => error instanceof FirestoreRestError && error.code === "TOO_MANY_DOCUMENTS",
  );
});
