import type { ExerciseResearchDossier } from "../domain/model.ts";

type Value = Record<string, unknown>;
export type FirestoreDocument = { name: string; fields?: Record<string, Value>; createTime?: string; updateTime?: string };
export type FirestoreFetch = typeof fetch;

export function toFirestoreValue(value: unknown): Value {
  if (value === null) return { nullValue: null };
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
  constructor(readonly code: string, message: string, readonly status: number) { super(message); }
}

export class FirestoreRest {
  private readonly base: string;
  constructor(projectId: string, private readonly idToken: string, private readonly fetchImpl: FirestoreFetch = fetch) {
    this.base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
  }
  private async call(path: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
    let response: Response;
    try { response = await this.fetchImpl(this.base + path, { ...init, headers: { Authorization: `Bearer ${this.idToken}`, "Content-Type": "application/json", ...init.headers }, signal: init.signal ?? AbortSignal.timeout(15_000) }); }
    catch (e) { throw new FirestoreRestError("TIMEOUT", e instanceof Error ? e.message : "Firestore unavailable", 504); }
    const body = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok) {
      const err = body.error as { status?: string; message?: string } | undefined;
      throw new FirestoreRestError(err?.status ?? "UNKNOWN", err?.message ?? "Firestore request failed", response.status);
    }
    return body;
  }
  async get(path: string, transaction?: string): Promise<FirestoreDocument | null> {
    try { return await this.call("/" + path + (transaction ? "?transaction=" + encodeURIComponent(transaction) : "")) as unknown as FirestoreDocument; }
    catch (e) { if (e instanceof FirestoreRestError && e.status === 404) return null; throw e; }
  }
  async transaction<T>(work: (tx: { get: (path: string) => Promise<FirestoreDocument | null>; writes: Value[] }) => Promise<T>, attempts = 4): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      const begun = await this.call(":beginTransaction", { method: "POST", body: JSON.stringify({ options: { readWrite: {} } }) });
      const transaction = begun.transaction as string;
      const tx = { writes: [] as Value[], get: (path: string) => this.get(path, transaction) };
      try {
        const result = await work(tx);
        await this.call(":commit", { method: "POST", body: JSON.stringify({ transaction, writes: tx.writes }) });
        return result;
      } catch (error) {
        await this.call(":rollback", { method: "POST", body: JSON.stringify({ transaction }) }).catch(() => ({}));
        if (error instanceof FirestoreRestError && error.code === "ABORTED" && attempt + 1 < attempts) continue;
        throw error;
      }
    }
  }
  async commit(writes: Value[]): Promise<void> { await this.call(":commit", { method: "POST", body: JSON.stringify({ writes }) }); }
}

function documentName(path: string): string { return path.split("/").map(encodeURIComponent).join("/"); }
export function writeDocument(path: string, data: Record<string, unknown>, updateMask?: string[]): Value {
  const fields = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, toFirestoreValue(value)]));
  return { update: { name: documentName(path), fields }, ...(updateMask ? { updateMask: { fieldPaths: updateMask } } : {}) };
}
export function deleteDocument(path: string): Value { return { delete: documentName(path) }; }
export function precondition(path: string, exists: boolean): Value { return { update: { name: documentName(path), fields: {} }, currentDocument: { exists } }; }

export function utf8JsonBytes(value: unknown): number { return new TextEncoder().encode(JSON.stringify(value)).byteLength; }
export function assertDocumentBudget(value: unknown): void { if (utf8JsonBytes(value) > 32 * 1024) throw new Error("document_too_large"); }

export function versionWrites(basePath: string, dossier: ExerciseResearchDossier, versionId: string, versionNumber: number, exerciseSnapshotHash: string, requestId: string, now: string): Value[] {
  const version = { schemaVersion: 1, versionId, exerciseId: dossier.exerciseId, versionNumber, origin: "research", parentVersionId: null, exerciseNameAtGeneration: dossier.exerciseName, exerciseSnapshotHash, locale: "pt-BR", summary: dossier.summary, limitations: dossier.limitations, generation: { ...dossier.generation, requestId }, contentHash: "", createdAt: now };
  const entries: [string, Record<string, unknown>][] = [[`${basePath}/versions/${versionId}`, version]];
  for (const claim of dossier.claims) entries.push([`${basePath}/versions/${versionId}/claims/${claim.id}`, { ...claim, versionId }]);
  for (const source of dossier.sources) entries.push([`${basePath}/versions/${versionId}/sources/${source.id}`, { ...source }]);
  for (const media of dossier.mediaCandidates) entries.push([`${basePath}/versions/${versionId}/mediaCandidates/${media.id}`, { ...media }]);
  for (const [, data] of entries) assertDocumentBudget(data);
  if (utf8JsonBytes(entries.map(([, data]) => data)) > 256 * 1024) throw new Error("version_too_large");
  return entries.map(([path, data]) => writeDocument(path, data));
}
