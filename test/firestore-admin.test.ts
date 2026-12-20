import assert from "node:assert/strict";
import test from "node:test";
import type { Firestore } from "firebase-admin/firestore";
import { FirestoreAdminStore } from "../src/features/enrichment/server/firestore-admin.ts";
import { decodeDocument, writeDocument } from "../src/features/enrichment/server/firestore-rest.ts";

type Data = Record<string, unknown>;
function clone<T>(value: T): T { return structuredClone(value); }

function createFakeFirestore(initial: Record<string, Data> = {}) {
  const documents = new Map<string, Data>(
    Object.entries(initial).map(([path, data]) => [path, clone(data)]),
  );
  const transactionCalls: Array<{ maxAttempts?: number }> = [];
  const writeKinds: string[] = [];
  const snapshot = (path: string) => ({
    exists: documents.has(path),
    ref: { path },
    data: () => {
      const value = documents.get(path);
      return value ? clone(value) : undefined;
    },
  });

  const firestore = {
    doc(path: string) { return { path, get: async () => snapshot(path) }; },
    collection(path: string) {
      return {
        limit(limit: number) {
          return {
            get: async () => ({
              docs: [...documents.entries()]
                .filter(([documentPath]) => {
                  const prefix = path + "/";
                  return documentPath.startsWith(prefix) &&
                    !documentPath.slice(prefix.length).includes("/");
                })
                .slice(0, limit)
                .map(([documentPath]) => snapshot(documentPath)),
            }),
          };
        },
      };
    },
    async runTransaction<T>(
      callback: (transaction: {
        get(reference: { path: string }): Promise<ReturnType<typeof snapshot>>;
        create(reference: { path: string }, data: Data): void;
        update(reference: { path: string }, data: Data): void;
        set(reference: { path: string }, data: Data, options?: { mergeFields?: string[] }): void;
        delete(reference: { path: string }): void;
      }) => Promise<T>,
      options?: { maxAttempts?: number },
    ): Promise<T> {
      transactionCalls.push(options ?? {});
      const pending: Array<{ kind: string; path: string; data?: Data; mergeFields?: string[] }> = [];
      const transaction = {
        get: async (reference: { path: string }) => snapshot(reference.path),
        create: (reference: { path: string }, data: Data) => {
          writeKinds.push("create");
          pending.push({ kind: "create", path: reference.path, data: clone(data) });
        },
        update: (reference: { path: string }, data: Data) => {
          writeKinds.push("update");
          pending.push({ kind: "update", path: reference.path, data: clone(data) });
        },
        set: (reference: { path: string }, data: Data, options?: { mergeFields?: string[] }) => {
          writeKinds.push("set");
          pending.push({
            kind: "set",
            path: reference.path,
            data: clone(data),
            ...(options?.mergeFields ? { mergeFields: options.mergeFields } : {}),
          });
        },
        delete: (reference: { path: string }) => {
          writeKinds.push("delete");
          pending.push({ kind: "delete", path: reference.path });
        },
      };

      const result = await callback(transaction);
      for (const write of pending) {
        if (write.kind === "create") {
          if (documents.has(write.path)) throw new Error("already_exists");
          documents.set(write.path, write.data ?? {});
        } else if (write.kind === "update") {
          const existing = documents.get(write.path);
          if (!existing) throw new Error("not_found");
          documents.set(write.path, { ...existing, ...(write.data ?? {}) });
        } else if (write.kind === "set") {
          const existing = documents.get(write.path);
          if (write.mergeFields && existing) {
            const next = { ...existing };
            for (const field of write.mergeFields) {
              if (write.data && field in write.data) next[field] = write.data[field];
            }
            documents.set(write.path, next);
          } else {
            documents.set(write.path, write.data ?? {});
          }
        } else {
          documents.delete(write.path);
        }
      }
      return result;
    },
  };

  return {
    firestore: firestore as unknown as Firestore,
    documents,
    transactionCalls,
    writeKinds,
  };
}

const ownerUid = "owner-a";
const exercisePath = "users/owner-a/exercises/squat";
const rootPath = "users/owner-a/exerciseEnrichments/squat";
const exercise = {
  id: "squat",
  name: "Agachamento",
  createdAt: new Date("2026-12-20T10:00:00.000Z"),
  metadata: { source: "manual" },
};

test("Admin store serializes native Firestore timestamps for shared decoders", async () => {
  const fake = createFakeFirestore({ [exercisePath]: exercise });
  const store = new FirestoreAdminStore(fake.firestore, "web-workoutplan", ownerUid);
  const document = await store.get(exercisePath);
  assert.ok(document);
  assert.equal(decodeDocument(document).name, "Agachamento");
  assert.equal(decodeDocument(document).createdAt, "2026-12-20T10:00:00.000Z");
  assert.deepEqual(decodeDocument(document).metadata, { source: "manual" });
});

test("Admin store lists only direct children of an allowed collection", async () => {
  const fake = createFakeFirestore({
    [rootPath + "/versions/version-a"]: { versionId: "version-a" },
    [rootPath + "/versions/version-a/claims/claim-a"]: { id: "claim-a" },
    [rootPath + "/versions/version-b"]: { versionId: "version-b" },
  });
  const store = new FirestoreAdminStore(fake.firestore, "web-workoutplan", ownerUid);
  const versions = await store.list(rootPath + "/versions");
  assert.deepEqual(
    versions.map((document) => decodeDocument(document).versionId),
    ["version-a", "version-b"],
  );
});

test("Admin transactions preserve create-only writes and atomic updates", async () => {
  const fake = createFakeFirestore({ [exercisePath]: exercise });
  const store = new FirestoreAdminStore(fake.firestore, "web-workoutplan", ownerUid);
  const requestPath = rootPath + "/requests/request-a";
  const createdAt = new Date("2026-12-20T11:00:00.000Z");
  const result = await store.transaction(async (tx) => {
    const exerciseDocument = await tx.get(exercisePath);
    assert.equal(decodeDocument(exerciseDocument!).name, "Agachamento");
    tx.addWrite({
      ...writeDocument(requestPath, { status: "reserved", createdAt }),
      currentDocument: { exists: false },
    });
    tx.addWrite(writeDocument(rootPath, {
      exerciseId: "squat",
      updatedAt: createdAt,
    }));
    return "committed";
  });

  assert.equal(result, "committed");
  assert.equal(fake.documents.get(requestPath)?.status, "reserved");
  assert.equal(
    (fake.documents.get(requestPath)?.createdAt as Date).toISOString(),
    createdAt.toISOString(),
  );
  assert.equal(fake.documents.get(rootPath)?.exerciseId, "squat");
  assert.deepEqual(fake.writeKinds, ["create", "set"]);
  assert.deepEqual(fake.transactionCalls, [{ maxAttempts: 4 }]);
});

test("Admin store rejects reads, lists and writes outside authenticated owner scope", async () => {
  const fake = createFakeFirestore();
  const store = new FirestoreAdminStore(fake.firestore, "web-workoutplan", ownerUid);
  await assert.rejects(store.get("users/another-owner/exercises/squat"), /outside the authenticated owner scope/);
  await assert.rejects(store.list("users/another-owner/exerciseEnrichmentUsage"), /outside the authenticated owner scope/);
  await assert.rejects(store.get("users/owner-a/workoutSheets/sheet-a"), /outside the authenticated owner scope/);
  await assert.rejects(
    store.transaction(async (tx) => {
      tx.addWrite(writeDocument("users/another-owner/exerciseEnrichments/squat", { exerciseId: "squat" }));
    }),
    /outside the authenticated owner scope/,
  );
});
