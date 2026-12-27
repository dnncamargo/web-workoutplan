import assert from "node:assert/strict";
import test from "node:test";
import {
  FirestoreRest,
  decodeDocument,
  toFirestoreValue,
  type FirestoreDocument,
} from "../src/features/enrichment/server/firestore-rest.ts";
import type { ExerciseResearchDossier } from "../src/features/enrichment/domain/model.ts";
import { hashCanonicalExerciseSnapshot } from "../src/features/enrichment/server/research-reservation.ts";
import { finalizeExerciseResearch } from "../src/features/enrichment/server/research-finalization.ts";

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
  const commits: CommitBody[] = [];
  const reads: string[] = [];
  let sequence = 0;

  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const rawBody = typeof init?.body === "string" ? init.body : undefined;

    if (url.pathname.endsWith("/documents:beginTransaction")) {
      sequence += 1;
      return jsonResponse({ transaction: "finalize-tx-" + sequence });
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
    reads.push(path);
    const doc = documents.get(path);
    return doc
      ? jsonResponse(doc)
      : jsonResponse({ error: { status: "NOT_FOUND", message: path } }, 404);
  }) as typeof fetch;

  return { fetchImpl, commits, reads };
}

const now = new Date("2026-12-19T12:00:00.000Z");
const uid = "owner";
const exerciseId = "exercise-a";
const requestId = "request-a";
const versionId = "version-a";
const rootPath = "users/owner/exerciseEnrichments/exercise-a";
const requestPath = rootPath + "/requests/" + requestId;
const exercisePath = "users/owner/exercises/exercise-a";
const versionPath = rootPath + "/versions/" + versionId;
const exercise = {
  id: exerciseId,
  name: "Agachamento",
  primaryClassification: { kind: "muscle-group", name: "Quadríceps femoral" },
  execution: { kind: "single" },
};
const exerciseSnapshotHash = hashCanonicalExerciseSnapshot(exercise);
const leaseExpiresAt = new Date(now.getTime() + 180_000).toISOString();

const dossier: ExerciseResearchDossier = {
  schemaVersion: 1,
  id: "dossier-1",
  exerciseId,
  exerciseName: "Agachamento",
  locale: "pt-BR",
  status: "pending-human-review",
  createdAt: now.toISOString(),
  summary: "Resumo técnico do exercício.",
  claims: [{
    id: "claim-1",
    topic: "execution",
    statement: "Mantenha o tronco estável durante o movimento.",
    evidenceSummary: "A fonte descreve a execução com estabilidade do tronco.",
    agentConfidence: "medium",
    sourceIds: ["source-1"],
    evidenceStatus: "linked",
  }],
  sources: [{
    id: "source-1",
    title: "Guia de execução",
    url: "https://example.org/squat-guide",
    excerpt: "Descrição da execução.",
    accessedAt: now.toISOString(),
    licenseStatus: "not-assessed",
  }],
  mediaCandidates: [{
    id: "media-1",
    kind: "image",
    title: "Demonstração do agachamento",
    url: "https://example.org/squat.jpg",
    sourceId: "source-1",
    reviewStatus: "pending-human-review",
    licenseStatus: "not-assessed",
  }],
  limitations: ["Conteúdo pendente de revisão humana."],
  generation: {
    model: "deepseek/deepseek-v4.1-flash-1214",
    promptVersion: "exercise-research-v1",
    inputTokens: 1200,
    outputTokens: 850,
    webSearchRequests: 1,
  },
};

function initial(overrides: {
  request?: Record<string, unknown>;
  root?: Record<string, unknown>;
  exercise?: Record<string, unknown> | null;
  version?: Record<string, unknown>;
} = {}) {
  const documents: Record<string, Record<string, unknown>> = {
    [requestPath]: {
      status: "running",
      exerciseId,
      exerciseSnapshotHash,
      leaseExpiresAt,
      startedAt: now.toISOString(),
      model: "deepseek/deepseek-v4.1-flash-1214",
    },
    [rootPath]: {
      exerciseId,
      activeRequestId: requestId,
      activeRequestLeaseExpiresAt: leaseExpiresAt,
      latestVersionId: null,
      latestVersionNumber: 3,
      lastDecisionSequence: 0,
      reviewProjection: null,
    },
  };
  if (overrides.request) documents[requestPath] = overrides.request;
  if (overrides.root) documents[rootPath] = overrides.root;
  if (overrides.exercise !== null) documents[exercisePath] = overrides.exercise ?? exercise;
  if (overrides.version) documents[versionPath] = overrides.version;
  return documents;
}

function input(overrides: Partial<Parameters<typeof finalizeExerciseResearch>[1]> = {}) {
  return {
    uid,
    exerciseId,
    requestId,
    exerciseSnapshotHash,
    versionId,
    dossier,
    now,
    ...overrides,
  };
}

function writes(mock: ReturnType<typeof createFirestoreMock>) {
  return mock.commits[0]?.writes ?? [];
}

function writeForPath(mock: ReturnType<typeof createFirestoreMock>, path: string) {
  const fullName = "projects/test-project/databases/(default)/documents/" + path;
  return writes(mock).find((write) => {
    const update = write.update as { name?: string } | undefined;
    return update?.name === fullName;
  });
}

function dataFromWrite(write: Record<string, unknown> | undefined) {
  assert.ok(write);
  const update = write.update as { fields: FirestoreDocument["fields"] };
  return decodeDocument({ name: "written", fields: update.fields } as FirestoreDocument);
}

test("successful finalization creates immutable version children and updates request/root atomically", async () => {
  const mock = createFirestoreMock(initial());
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await finalizeExerciseResearch(db, input());

  assert.equal(result.kind, "succeeded");
  if (result.kind !== "succeeded") return;
  assert.equal(result.versionId, versionId);
  assert.equal(result.versionNumber, 4);
  assert.equal(result.request.status, "succeeded");
  assert.equal(result.request.resultVersionId, versionId);
  assert.equal(result.root.latestVersionId, versionId);
  assert.equal(result.root.latestVersionNumber, 4);
  assert.equal(result.root.activeRequestId, null);
  assert.equal((result.root.reviewProjection as Record<string, unknown>).pendingCount, 2);

  assert.equal(mock.commits.length, 1);
  assert.equal(writes(mock).length, 6);
  assert.equal(mock.reads.includes(exercisePath), true);
  assert.equal(mock.reads.includes(requestPath), true);
  assert.equal(mock.reads.includes(rootPath), true);
  assert.equal(mock.reads.includes(versionPath), true);

  const versionWrite = writeForPath(mock, versionPath);
  const claimWrite = writeForPath(mock, versionPath + "/claims/claim-1");
  const sourceWrite = writeForPath(mock, versionPath + "/sources/source-1");
  const mediaWrite = writeForPath(mock, versionPath + "/mediaCandidates/media-1");
  for (const write of [versionWrite, claimWrite, sourceWrite, mediaWrite]) {
    assert.deepEqual(write?.currentDocument, { exists: false });
  }

  const version = dataFromWrite(versionWrite);
  assert.equal(version.versionNumber, 4);
  assert.equal(String(version.contentHash).length, 64);
  assert.notEqual(version.contentHash, "");
  assert.deepEqual(version.generation, {
    ...dossier.generation,
    requestId,
  });
  const versionFields = (versionWrite?.update as { fields: Record<string, Record<string, unknown>> }).fields;
  assert.equal(versionFields.createdAt.timestampValue, now.toISOString());

  assert.equal(dataFromWrite(claimWrite).versionId, versionId);
  assert.equal(dataFromWrite(sourceWrite).url, dossier.sources[0].url);
  assert.equal(
    (sourceWrite?.update as { fields: Record<string, Record<string, unknown>> }).fields.accessedAt.timestampValue,
    new Date(dossier.sources[0].accessedAt).toISOString(),
  );
  assert.equal(dataFromWrite(mediaWrite).versionId, versionId);

  const requestWrite = writeForPath(mock, requestPath);
  const rootWrite = writeForPath(mock, rootPath);
  assert.equal(dataFromWrite(requestWrite).status, "succeeded");
  assert.equal(dataFromWrite(rootWrite).latestVersionNumber, 4);
  assert.equal(
    (requestWrite?.update as { fields: Record<string, Record<string, unknown>> }).fields.finishedAt.timestampValue,
    now.toISOString(),
  );
});

test("repeating finalization after a successful commit returns the existing version without writes", async () => {
  const mock = createFirestoreMock(initial({
    request: {
      status: "succeeded",
      exerciseId,
      resultVersionId: "version-existing",
    },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await finalizeExerciseResearch(db, input());

  assert.deepEqual(result, {
    kind: "already_succeeded",
    versionId: "version-existing",
    request: {
      status: "succeeded",
      exerciseId,
      resultVersionId: "version-existing",
    },
  });
  assert.equal(writes(mock).length, 0);
});

test("changed exercise fails the request and releases the active lock atomically", async () => {
  const changedExercise = { ...exercise, name: "Agachamento frontal" };
  const mock = createFirestoreMock(initial({ exercise: changedExercise }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await finalizeExerciseResearch(db, input());

  assert.equal(result.kind, "exercise_changed");
  assert.equal(writes(mock).length, 2);
  assert.equal(dataFromWrite(writeForPath(mock, requestPath)).status, "failed");
  assert.equal(dataFromWrite(writeForPath(mock, rootPath)).activeRequestId, null);
  assert.equal(writeForPath(mock, versionPath), undefined);
});

test("a lost root lock prevents a stale worker from publishing a version", async () => {
  const mock = createFirestoreMock(initial({
    root: {
      exerciseId,
      activeRequestId: "request-newer",
      activeRequestLeaseExpiresAt: leaseExpiresAt,
      latestVersionId: null,
      latestVersionNumber: 3,
    },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await finalizeExerciseResearch(db, input());

  assert.equal(result.kind, "lock_lost");
  assert.equal(writes(mock).length, 0);
});

test("an existing deterministic version ID fails closed instead of overwriting immutable content", async () => {
  const mock = createFirestoreMock(initial({
    version: { versionId, contentHash: "previous-content" },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await finalizeExerciseResearch(db, input());

  assert.equal(result.kind, "version_conflict");
  assert.equal(writes(mock).length, 2);
  assert.equal(dataFromWrite(writeForPath(mock, requestPath)).status, "failed");
  assert.equal((dataFromWrite(writeForPath(mock, requestPath)).failure as Record<string, unknown>).code, "version_id_conflict");
  assert.equal(dataFromWrite(writeForPath(mock, rootPath)).activeRequestId, null);
});

test("invalid cross-version source references fail without creating partial version documents", async () => {
  const invalidDossier = {
    ...dossier,
    claims: [{ ...dossier.claims[0], sourceIds: ["source-missing"] }],
  };
  const mock = createFirestoreMock(initial());
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await finalizeExerciseResearch(db, input({ dossier: invalidDossier }));

  assert.deepEqual(result, {
    kind: "invalid_dossier",
    code: "invalid_claim_source_reference",
  });
  assert.equal(writes(mock).length, 2);
  assert.equal(writeForPath(mock, versionPath), undefined);
  assert.equal(dataFromWrite(writeForPath(mock, requestPath)).status, "failed");
});

test("an orphaned child document blocks publication without overwriting immutable content", async () => {
  const documents = initial();
  documents[versionPath + "/claims/claim-1"] = {
    versionId,
    id: "claim-1",
    statement: "pre-existing content",
  };
  const mock = createFirestoreMock(documents);
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await finalizeExerciseResearch(db, input());

  assert.equal(result.kind, "version_conflict");
  assert.equal(writes(mock).length, 2);
  assert.equal(writeForPath(mock, versionPath), undefined);
  assert.equal(writeForPath(mock, versionPath + "/claims/claim-1"), undefined);
  assert.equal(dataFromWrite(writeForPath(mock, requestPath)).status, "failed");
  assert.equal((dataFromWrite(writeForPath(mock, requestPath)).failure as Record<string, unknown>).code, "version_child_id_conflict");
  assert.equal(dataFromWrite(writeForPath(mock, rootPath)).activeRequestId, null);
});

test("missing exercise fails and releases the request lock", async () => {
  const mock = createFirestoreMock(initial({ exercise: null }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await finalizeExerciseResearch(db, input());

  assert.equal(result.kind, "exercise_unavailable");
  assert.equal(writes(mock).length, 2);
  assert.equal(dataFromWrite(writeForPath(mock, requestPath)).status, "failed");
  assert.equal(dataFromWrite(writeForPath(mock, rootPath)).activeRequestId, null);
});

test("a request that is not running cannot publish a version", async () => {
  const mock = createFirestoreMock(initial({
    request: { status: "reserved", exerciseId, exerciseSnapshotHash, leaseExpiresAt },
  }));
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await finalizeExerciseResearch(db, input());

  assert.deepEqual(result, { kind: "invalid_state", status: "reserved" });
  assert.equal(writes(mock).length, 0);
});

test("all version documents remain under the 32 KiB budget and aggregate version budget", async () => {
  const oversized = {
    ...dossier,
    summary: "x".repeat(35 * 1024),
  };
  const mock = createFirestoreMock(initial());
  const db = new FirestoreRest("test-project", "owner-token", mock.fetchImpl);

  const result = await finalizeExerciseResearch(db, input({ dossier: oversized }));

  assert.equal(result.kind, "invalid_dossier");
  if (result.kind !== "invalid_dossier") return;
  assert.equal(result.code, "document_too_large");
  assert.equal(writes(mock).length, 2);
});
