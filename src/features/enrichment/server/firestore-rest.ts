import { createHash } from "node:crypto";
import type { ExerciseResearchDossier } from "../domain/model.ts";

type Value = Record<string, unknown>;
export type FirestoreWrite = Value;
export type FirestoreDocument = { name: string; fields?: Record<string, Value>; createTime?: string; updateTime?: string };
export type FirestoreFetch = typeof fetch;

export interface FirestoreTransaction {
  get(path: string): Promise<FirestoreDocument | null>;
  addWrite(write: FirestoreWrite): void;
}

const MAX_TRANSACTION_ATTEMPTS = 4;

export function toFirestoreValue(value: unknown): Value {
  if (value === null) return { nullValue: null };
  if (value instanceof Date) {
    if (!Number.isFinite(value.getTime())) throw new TypeError("Invalid Firestore timestamp.");
    return { timestampValue: value.toISOString() };
  }
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate?: unknown }).toDate === "function"
  ) {
    const date = (value as { toDate: () => Date }).toDate();
    if (!Number.isFinite(date.getTime())) throw new TypeError("Invalid Firestore timestamp.");
    return { timestampValue: date.toISOString() };
  }
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toFirestoreValue) } };
  if (value && typeof value === "object") return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toFirestoreValue(v)])) } };
  throw new TypeError("Unsupported Firestore value");
}

export function fromFirestoreValue(value: Value): unknown {
  if ("nullValue" in value) return null;
  if ("stringValue" in value) return value.stringValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return value.doubleValue;
  if ("timestampValue" in value) return value.timestampValue;
  if ("arrayValue" in value) return ((value.arrayValue as { values?: Value[] }).values ?? []).map(fromFirestoreValue);
  if ("mapValue" in value) return Object.fromEntries(Object.entries((value.mapValue as { fields?: Record<string, Value> }).fields ?? {}).map(([k, v]) => [k, fromFirestoreValue(v)]));
  throw new TypeError("Malformed Firestore value");
}

export function decodeDocument(doc: FirestoreDocument): Record<string, unknown> {
  return Object.fromEntries(Object.entries(doc.fields ?? {}).map(([key, value]) => [key, fromFirestoreValue(value)]));
}

export class FirestoreRestError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "FirestoreRestError";
    this.code = code;
    this.status = status;
  }
}

export class FirestoreRest {
  private readonly base: string;
  private readonly documentResourceRoot: string;
  private readonly idToken: string;
  private readonly fetchImpl: FirestoreFetch;

  constructor(projectId: string, idToken: string, fetchImpl: FirestoreFetch = fetch) {
    this.idToken = idToken;
    this.fetchImpl = fetchImpl;
    this.documentResourceRoot = `projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
    this.base = `https://firestore.googleapis.com/v1/${this.documentResourceRoot}`;
  }

  private qualifyDocumentName(name: string): string {
    const prefix = this.documentResourceRoot + "/";
    if (name.startsWith(prefix)) return name;
    const relativeName = name.startsWith("/") ? name.slice(1) : name;
    return prefix + relativeName;
  }

  private qualifyWrites(writes: FirestoreWrite[]): FirestoreWrite[] {
    return writes.map((write) => {
      const update = write.update;
      if (update && typeof update === "object" && !Array.isArray(update)) {
        const document = update as Record<string, unknown>;
        if (typeof document.name === "string") {
          return {
            ...write,
            update: {
              ...document,
              name: this.qualifyDocumentName(document.name),
            },
          };
        }
      }

      if (typeof write.delete === "string") {
        return { ...write, delete: this.qualifyDocumentName(write.delete) };
      }

      const transform = write.transform;
      if (transform && typeof transform === "object" && !Array.isArray(transform)) {
        const document = transform as Record<string, unknown>;
        if (typeof document.document === "string") {
          return {
            ...write,
            transform: {
              ...document,
              document: this.qualifyDocumentName(document.document),
            },
          };
        }
      }

      return write;
    });
  }

  private async call(path: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
    let response: Response;
    try {
      response = await this.fetchImpl(this.base + path, {
        ...init,
        headers: {
          Authorization: `Bearer ${this.idToken}`,
          "Content-Type": "application/json",
          ...init.headers,
        },
        signal: init.signal ?? AbortSignal.timeout(15_000),
      });
    } catch (error) {
      throw new FirestoreRestError(
        "TIMEOUT",
        error instanceof Error ? error.message : "Firestore unavailable",
        504,
      );
    }

    const body = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok) {
      const error = body.error as { status?: string; message?: string } | undefined;
      throw new FirestoreRestError(
        error?.status ?? "UNKNOWN",
        error?.message ?? "Firestore request failed",
        response.status,
      );
    }
    return body;
  }

  async get(path: string, transaction?: string): Promise<FirestoreDocument | null> {
    try {
      return await this.call(
        "/" + path + (transaction ? "?transaction=" + encodeURIComponent(transaction) : ""),
      ) as unknown as FirestoreDocument;
    } catch (error) {
      if (error instanceof FirestoreRestError && error.status === 404) return null;
      throw error;
    }
  }

  async list(path: string, pageSize = 100): Promise<FirestoreDocument[]> {
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
      throw new RangeError("Firestore list pageSize must be between 1 and 100.");
    }
    const documents: FirestoreDocument[] = [];
    let pageToken: string | undefined;

    do {
      const query = new URLSearchParams({ pageSize: String(pageSize) });
      if (pageToken) query.set("pageToken", pageToken);
      const response = await this.call("/" + path + "?" + query.toString());
      const page = Array.isArray(response.documents)
        ? response.documents as FirestoreDocument[]
        : [];
      documents.push(...page);
      pageToken = typeof response.nextPageToken === "string" && response.nextPageToken
        ? response.nextPageToken
        : undefined;
      if (documents.length > 100) {
        throw new FirestoreRestError("TOO_MANY_DOCUMENTS", "Firestore collection exceeded the supported read limit.", 413);
      }
    } while (pageToken);

    return documents;
  }

  /**
   * Runs a Firestore read-write transaction.
   *
   * The callback may be invoked again when Firestore returns ABORTED. It must
   * therefore contain only transactional reads and write construction; do not
   * perform network calls, mutate external state, or generate unstable IDs in it.
   */
  async transaction<T>(
    work: (tx: FirestoreTransaction) => Promise<T>,
    attempts = MAX_TRANSACTION_ATTEMPTS,
  ): Promise<T> {
    if (typeof work !== "function") {
      throw new TypeError("Transaction work must be a function.");
    }
    if (
      !Number.isInteger(attempts) ||
      attempts < 1 ||
      attempts > MAX_TRANSACTION_ATTEMPTS
    ) {
      throw new RangeError(`Transaction attempts must be an integer from 1 to ${MAX_TRANSACTION_ATTEMPTS}.`);
    }

    for (let attempt = 0; attempt < attempts; attempt += 1) {
      let transaction: string | undefined;
      let phase: "begin" | "work" | "commit" = "begin";
      let active = false;
      let writeStarted = false;
      const writes: FirestoreWrite[] = [];
      const pendingReads = new Set<Promise<FirestoreDocument | null>>();
      const readFailures: unknown[] = [];

      try {
        const begun = await this.call(":beginTransaction", {
          method: "POST",
          body: JSON.stringify({ options: { readWrite: {} } }),
        });

        if (
          typeof begun.transaction !== "string" ||
          begun.transaction.trim().length === 0
        ) {
          throw new FirestoreRestError(
            "INVALID_TRANSACTION",
            "Firestore did not return a valid transaction token.",
            502,
          );
        }

        transaction = begun.transaction;
        active = true;
        phase = "work";

        const tx: FirestoreTransaction = {
          get: (path) => {
            if (!active) {
              return Promise.reject(new FirestoreRestError(
                "TRANSACTION_CLOSED",
                "The Firestore transaction context is no longer active.",
                400,
              ));
            }
            if (writeStarted) {
              return Promise.reject(new FirestoreRestError(
                "READ_AFTER_WRITE",
                "All Firestore transaction reads must happen before the first write.",
                400,
              ));
            }

            const read = this.get(path, transaction);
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
            if (!active) {
              throw new FirestoreRestError(
                "TRANSACTION_CLOSED",
                "The Firestore transaction context is no longer active.",
                400,
              );
            }
            if (!write || typeof write !== "object" || Array.isArray(write)) {
              throw new TypeError("A Firestore transaction write must be an object.");
            }
            if (pendingReads.size > 0) {
              throw new FirestoreRestError(
                "READS_PENDING",
                "Await all Firestore transaction reads before adding writes.",
                400,
              );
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
          throw new FirestoreRestError(
            "UNAWAITED_READ",
            "Every Firestore transaction read must be awaited before the callback returns.",
            400,
          );
        }
        if (readFailures.length > 0) throw readFailures[0];

        phase = "commit";
        await this.call(":commit", {
          method: "POST",
          body: JSON.stringify({ transaction, writes: this.qualifyWrites(writes) }),
        });
        return result;
      } catch (error) {
        active = false;

        // A work failure happens before commit, so rollback is safe to attempt.
        // Once commit has been sent, a transport failure is ambiguous: Firestore
        // may have committed even when the response was lost. Never retry it.
        if (transaction && phase === "work") {
          if (pendingReads.size > 0) {
            await Promise.allSettled([...pendingReads]);
          }
          await this.call(":rollback", {
            method: "POST",
            body: JSON.stringify({ transaction }),
          }).catch(() => ({}));
        }

        const retryable = error instanceof FirestoreRestError && error.code === "ABORTED";
        if (retryable && attempt + 1 < attempts) continue;
        throw error;
      }
    }

    // The loop either returns or throws; this protects the return type.
    throw new Error("Firestore transaction attempts exhausted unexpectedly.");
  }

  async commit(writes: Value[]): Promise<void> {
    await this.call(":commit", {
      method: "POST",
      body: JSON.stringify({ writes: this.qualifyWrites(writes) }),
    });
  }
}

function documentName(path: string): string {
  const segments = path.split("/");
  if (
    !path ||
    path.startsWith("/") ||
    path.endsWith("/") ||
    segments.length % 2 !== 0 ||
    segments.some((segment) => segment.length === 0)
  ) {
    throw new TypeError("Firestore document paths must contain non-empty collection/document segments.");
  }
  return path;
}

export function writeDocument(path: string, data: Record<string, unknown>, updateMask?: string[]): Value {
  const fields = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, toFirestoreValue(value)]));
  return { update: { name: documentName(path), fields }, ...(updateMask ? { updateMask: { fieldPaths: updateMask } } : {}) };
}

export function deleteDocument(path: string): Value {
  return { delete: documentName(path) };
}

export function precondition(path: string, exists: boolean): Value {
  return { update: { name: documentName(path), fields: {} }, currentDocument: { exists } };
}

export function utf8JsonBytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength;
}

export function assertDocumentBudget(value: unknown): void {
  if (utf8JsonBytes(value) > 32 * 1024) throw new Error("document_too_large");
}

function stableValue(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
        .map(([key, entry]) => [key, stableValue(entry)]),
    );
  }
  return value;
}

function stableJson(value: unknown): string {
  return JSON.stringify(stableValue(value));
}

function assertChildDocumentId(value: string, label: string): void {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(value)) {
    throw new TypeError(`Invalid ${label} document ID.`);
  }
}

export function versionWrites(
  basePath: string,
  dossier: ExerciseResearchDossier,
  versionId: string,
  versionNumber: number,
  exerciseSnapshotHash: string,
  requestId: string,
  now: Date,
): Value[] {
  if (
    !Number.isSafeInteger(versionNumber) ||
    versionNumber < 1 ||
    !Number.isFinite(now.getTime())
  ) {
    throw new TypeError("Invalid version sequence or timestamp.");
  }
  assertChildDocumentId(versionId, "version");
  if (
    dossier.claims.length > 24 ||
    dossier.sources.length > 20 ||
    dossier.mediaCandidates.length > 8 ||
    dossier.limitations.length > 16
  ) {
    throw new Error("version_limit_exceeded");
  }

  const sourceIds = new Set<string>();
  for (const source of dossier.sources) {
    assertChildDocumentId(source.id, "source");
    if (sourceIds.has(source.id)) throw new Error("duplicate_source_id");
    sourceIds.add(source.id);
  }

  const claimIds = new Set<string>();
  for (const claim of dossier.claims) {
    assertChildDocumentId(claim.id, "claim");
    if (claimIds.has(claim.id)) throw new Error("duplicate_claim_id");
    claimIds.add(claim.id);
    if (claim.sourceIds.length > 8 || claim.sourceIds.some((id) => !sourceIds.has(id))) {
      throw new Error("invalid_claim_source_reference");
    }
  }

  const mediaIds = new Set<string>();
  for (const media of dossier.mediaCandidates) {
    assertChildDocumentId(media.id, "media candidate");
    if (mediaIds.has(media.id)) throw new Error("duplicate_media_id");
    mediaIds.add(media.id);
    if (!sourceIds.has(media.sourceId)) throw new Error("invalid_media_source_reference");
  }

  const versionBase = {
    schemaVersion: 1,
    versionId,
    exerciseId: dossier.exerciseId,
    versionNumber,
    origin: "research",
    parentVersionId: null,
    exerciseNameAtGeneration: dossier.exerciseName,
    exerciseSnapshotHash,
    locale: "pt-BR",
    summary: dossier.summary,
    limitations: dossier.limitations,
    generation: { ...dossier.generation, requestId },
    createdAt: now,
  };

  const claimDocuments = dossier.claims.map((claim) => ({ ...claim, versionId }));
  const sourceDocuments = dossier.sources.map((source) => {
    const accessedAt = new Date(source.accessedAt);
    if (!Number.isFinite(accessedAt.getTime())) {
      throw new TypeError("Invalid source access timestamp.");
    }
    return { ...source, accessedAt, versionId };
  });
  const mediaDocuments = dossier.mediaCandidates.map((media) => ({ ...media, versionId }));

  const contentHash = createHash("sha256")
    .update(stableJson({
      version: versionBase,
      claims: claimDocuments,
      sources: sourceDocuments,
      mediaCandidates: mediaDocuments,
    }))
    .digest("hex");

  const version = { ...versionBase, contentHash };
  const entries: [string, Record<string, unknown>][] = [
    [`${basePath}/versions/${versionId}`, version],
    ...claimDocuments.map((claim): [string, Record<string, unknown>] => [
      `${basePath}/versions/${versionId}/claims/${claim.id}`,
      claim,
    ]),
    ...sourceDocuments.map((source): [string, Record<string, unknown>] => [
      `${basePath}/versions/${versionId}/sources/${source.id}`,
      source,
    ]),
    ...mediaDocuments.map((media): [string, Record<string, unknown>] => [
      `${basePath}/versions/${versionId}/mediaCandidates/${media.id}`,
      media,
    ]),
  ];

  for (const [, data] of entries) assertDocumentBudget(data);
  if (utf8JsonBytes(entries.map(([, data]) => data)) > 256 * 1024) {
    throw new Error("version_too_large");
  }

  return entries.map(([path, data]) => ({
    ...writeDocument(path, data),
    currentDocument: { exists: false },
  }));
}
