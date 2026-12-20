import type {
  Firestore,
  Transaction,
} from "firebase-admin/firestore";
import { getFirebaseAdminFirestore } from "../../../lib/firebase/admin.ts";
import {
  toFirestoreValue,
  type FirestoreDocument,
  type FirestoreTransaction,
  type FirestoreWrite,
} from "./firestore-rest.ts";
import type { FirestoreDataStore } from "./firestore-store.ts";

type WireValue = Record<string, unknown>;
type DocumentData = Record<string, unknown>;

const MAX_TRANSACTION_ATTEMPTS = 4;
const ALLOWED_USER_COLLECTIONS = new Set([
  "exercises",
  "exerciseEnrichments",
  "exerciseEnrichmentUsage",
]);

function decodeAdminValue(value: WireValue): unknown {
  if ("nullValue" in value) return null;
  if ("stringValue" in value) return value.stringValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return value.doubleValue;
  if ("timestampValue" in value) {
    const date = new Date(String(value.timestampValue));
    if (!Number.isFinite(date.getTime())) {
      throw new TypeError("Invalid Firestore timestamp value.");
    }
    return date;
  }
  if ("arrayValue" in value) {
    const array = value.arrayValue as { values?: WireValue[] };
    return (array.values ?? []).map(decodeAdminValue);
  }
  if ("mapValue" in value) {
    const map = value.mapValue as { fields?: Record<string, WireValue> };
    return Object.fromEntries(
      Object.entries(map.fields ?? {}).map(([key, entry]) => [
        key,
        decodeAdminValue(entry),
      ]),
    );
  }
  throw new TypeError("Malformed Firestore value.");
}

function decodeAdminFields(fields: Record<string, WireValue> = {}): DocumentData {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [
      key,
      decodeAdminValue(value),
    ]),
  );
}

export class FirestoreAdminStore implements FirestoreDataStore {
  private readonly firestore: Firestore;
  private readonly projectId: string;
  private readonly ownerUid: string;

  constructor(firestore: Firestore, projectId: string, ownerUid: string) {
    if (!projectId.trim()) throw new TypeError("Firestore project ID is required.");
    if (!ownerUid.trim() || ownerUid.length > 128 || ownerUid.includes("/")) {
      throw new TypeError("A valid owner UID is required.");
    }
    this.firestore = firestore;
    this.projectId = projectId;
    this.ownerUid = ownerUid;
  }

  private scopedPath(path: string, kind: "document" | "collection"): string {
    if (
      !path ||
      path.startsWith("/") ||
      path.endsWith("/") ||
      path.split("/").some((segment) => segment.length === 0)
    ) {
      throw new TypeError("Invalid Firestore resource path.");
    }
    const segments = path.split("/");
    if (
      segments[0] !== "users" ||
      segments[1] !== this.ownerUid ||
      !ALLOWED_USER_COLLECTIONS.has(segments[2] ?? "") ||
      (kind === "document" && segments.length % 2 !== 0) ||
      (kind === "collection" && segments.length % 2 !== 1)
    ) {
      throw new Error("Firestore path is outside the authenticated owner scope.");
    }
    return path;
  }

  private pathFromResourceName(name: string): string {
    const prefix =
      "projects/" + this.projectId + "/databases/(default)/documents/";
    if (name.startsWith(prefix)) {
      return this.scopedPath(name.slice(prefix.length), "document");
    }
    if (name.startsWith("projects/")) {
      throw new Error("Firestore write targets a different project.");
    }
    return this.scopedPath(name, "document");
  }

  private serializeSnapshot(snapshot: {
    exists: boolean;
    ref: { path: string };
    data(): DocumentData | undefined;
  }): FirestoreDocument | null {
    if (!snapshot.exists) return null;
    const data = snapshot.data() ?? {};
    return {
      name:
        "projects/" + this.projectId +
        "/databases/(default)/documents/" + snapshot.ref.path,
      fields: Object.fromEntries(
        Object.entries(data).map(([key, value]) => [
          key,
          toFirestoreValue(value),
        ]),
      ),
    };
  }

  async get(path: string): Promise<FirestoreDocument | null> {
    const documentPath = this.scopedPath(path, "document");
    const snapshot = await this.firestore.doc(documentPath).get();
    return this.serializeSnapshot(snapshot);
  }

  async list(path: string, pageSize = 100): Promise<FirestoreDocument[]> {
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
      throw new RangeError("Firestore list pageSize must be between 1 and 100.");
    }
    const collectionPath = this.scopedPath(path, "collection");
    const snapshot = await this.firestore
      .collection(collectionPath)
      .limit(pageSize + 1)
      .get();
    if (snapshot.docs.length > pageSize) {
      throw new Error("Firestore collection exceeded the supported read limit.");
    }
    return snapshot.docs.map((document) => {
      const serialized = this.serializeSnapshot(document);
      if (!serialized) throw new Error("Firestore returned a missing query document.");
      return serialized;
    });
  }

  private applyWrite(transaction: Transaction, write: FirestoreWrite): void {
    if (write.update && typeof write.update === "object") {
      const update = write.update as {
        name?: unknown;
        fields?: Record<string, WireValue>;
      };
      if (typeof update.name !== "string") {
        throw new TypeError("Firestore update is missing its document name.");
      }
      const reference = this.firestore.doc(this.pathFromResourceName(update.name));
      const data = decodeAdminFields(update.fields ?? {});
      const precondition = write.currentDocument as
        | { exists?: boolean }
        | undefined;
      const updateMask = write.updateMask as
        | { fieldPaths?: string[] }
        | undefined;

      if (precondition?.exists === false) {
        transaction.create(reference, data);
      } else if (precondition?.exists === true) {
        if (Object.keys(data).length === 0) {
          throw new TypeError("Empty conditional Firestore updates are unsupported.");
        }
        transaction.update(reference, data);
      } else if (updateMask?.fieldPaths?.length) {
        transaction.set(reference, data, {
          mergeFields: updateMask.fieldPaths,
        });
      } else {
        transaction.set(reference, data);
      }
      return;
    }
    if (typeof write.delete === "string") {
      this.pathFromResourceName(write.delete);
      throw new Error("Document deletion is not available to the enrichment Admin store.");
    }
    throw new TypeError("Unsupported Firestore transaction write.");
  }

  async transaction<T>(
    work: (tx: FirestoreTransaction) => Promise<T>,
    attempts = MAX_TRANSACTION_ATTEMPTS,
  ): Promise<T> {
    if (typeof work !== "function") {
      throw new TypeError("Transaction work must be a function.");
    }
    if (!Number.isInteger(attempts) || attempts < 1 || attempts > MAX_TRANSACTION_ATTEMPTS) {
      throw new RangeError(
        "Firestore transaction attempts must be an integer from 1 to " +
        MAX_TRANSACTION_ATTEMPTS + ".",
      );
    }

    return this.firestore.runTransaction(async (adminTransaction) => {
      let active = true;
      let writeStarted = false;
      const writes: FirestoreWrite[] = [];
      const pendingReads = new Set<Promise<FirestoreDocument | null>>();
      const readFailures: unknown[] = [];
      const tx: FirestoreTransaction = {
        get: (path) => {
          if (!active) {
            return Promise.reject(new Error("Firestore transaction is closed."));
          }
          if (writeStarted) {
            return Promise.reject(
              new Error("Firestore transaction reads must precede writes."),
            );
          }
          const documentPath = this.scopedPath(path, "document");
          const read = adminTransaction
            .get(this.firestore.doc(documentPath))
            .then((snapshot) => this.serializeSnapshot(snapshot));
          pendingReads.add(read);
          void read.then(
            () => pendingReads.delete(read),
            (error: unknown) => {
              pendingReads.delete(read);
              readFailures.push(error);
            },
          );
          return read;
        },
        addWrite: (write) => {
          if (!active) throw new Error("Firestore transaction is closed.");
          if (!write || typeof write !== "object" || Array.isArray(write)) {
            throw new TypeError("A Firestore transaction write must be an object.");
          }
          if (pendingReads.size > 0) {
            throw new Error("Await all Firestore transaction reads before writing.");
          }
          writeStarted = true;
          writes.push(write);
        },
      };

      let result: T;
      try {
        result = await work(tx);
      } finally {
        active = false;
      }
      if (pendingReads.size > 0) {
        await Promise.allSettled([...pendingReads]);
        if (readFailures.length > 0) throw readFailures[0];
        throw new Error("Every Firestore transaction read must be awaited.");
      }
      if (readFailures.length > 0) throw readFailures[0];

      for (const write of writes) {
        this.applyWrite(adminTransaction, write);
      }
      return result;
    }, { maxAttempts: attempts });
  }
}

export function createOwnerFirestoreStore(uid: string): FirestoreAdminStore {
  const configuredOwnerUid = process.env.FIREBASE_OWNER_UID?.trim();
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID?.trim();
  if (!configuredOwnerUid || !projectId) throw new Error("configuration");
  if (uid !== configuredOwnerUid) throw new Error("forbidden");

  return new FirestoreAdminStore(
    getFirebaseAdminFirestore(),
    projectId,
    uid,
  );
}
