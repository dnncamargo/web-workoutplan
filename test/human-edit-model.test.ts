import assert from "node:assert/strict";
import test from "node:test";
import { buildHumanEditVersion } from "../src/features/enrichment/domain/human-edit-model.ts";
import type { ResearchClaim, ResearchMediaCandidate } from "../src/features/enrichment/domain/model.ts";

const parent = {
  versionId: "version-a",
  exerciseId: "squat",
  versionNumber: 1,
  exerciseNameAtGeneration: "Agachamento",
  exerciseSnapshotHash: "a".repeat(64),
  locale: "pt-BR" as const,
  summary: "Resumo original.",
  limitations: ["Limitação original."],
  generation: {
    model: "deepseek/deepseek-v4.1-flash-1214",
    promptVersion: "exercise-research-v1",
    inputTokens: 100,
    outputTokens: 250,
    webSearchRequests: 2,
    requestId: "b".repeat(64),
  },
};
const claims: ResearchClaim[] = [
  {
    id: "claim-a",
    topic: "execution",
    statement: "Manter a coluna neutra.",
    evidenceSummary: "A fonte descreve a execução.",
    agentConfidence: "medium",
    sourceIds: ["source-a"],
    evidenceStatus: "linked",
  },
  {
    id: "claim-b",
    topic: "musculature",
    statement: "O quadríceps participa do movimento.",
    evidenceSummary: "A fonte descreve os músculos envolvidos.",
    agentConfidence: "high",
    sourceIds: ["source-a"],
    evidenceStatus: "linked",
  },
];
const sources = [{
  id: "source-a",
  title: "Fonte acadêmica",
  url: "https://example.org/source",
  excerpt: "Trecho relevante.",
  accessedAt: "2026-12-20T10:00:00.000Z",
  licenseStatus: "not-assessed" as const,
}];
const mediaCandidates: ResearchMediaCandidate[] = [{
  id: "media-a",
  kind: "video",
  title: "Demonstração",
  url: "https://example.org/video",
  sourceId: "source-a",
  reviewStatus: "pending-human-review",
  licenseStatus: "not-assessed",
}];

test("creates an immutable human-edit version and preserves source provenance", async () => {
  const createdAt = new Date("2026-12-20T12:00:00.000Z");
  const bundle = await buildHumanEditVersion({
    ownerUid: "owner-uid",
    parent,
    versionId: "version-b",
    editedClaimId: "claim-a",
    statement: "Manter a coluna alinhada durante a descida.",
    evidenceSummary: "A fonte descreve o alinhamento do tronco durante a execução.",
    claims,
    sources,
    mediaCandidates,
    newClaimIds: ["claim-new-a", "claim-new-b"],
    newMediaIds: ["media-new-a"],
    createdAt,
  });

  assert.equal(bundle.version.origin, "human-edit");
  assert.equal(bundle.version.parentVersionId, "version-a");
  assert.equal(bundle.version.createdByUid, "owner-uid");
  assert.equal(bundle.version.editedClaimId, "claim-a");
  assert.equal(bundle.version.versionNumber, 2);
  assert.equal(bundle.version.claimCount, 2);
  assert.equal(bundle.version.mediaCount, 1);
  assert.deepEqual(bundle.version.claimLineage, { "claim-new-a": "claim-a", "claim-new-b": "claim-b" });
  assert.deepEqual(bundle.version.mediaLineage, { "media-new-a": "media-a" });
  assert.deepEqual(bundle.version.sourceIds, ["source-a"]);
  assert.match(bundle.version.contentHash, /^[a-f0-9]{64}$/);
  assert.equal(bundle.version.summary, parent.summary);
  assert.deepEqual(bundle.version.limitations, parent.limitations);
  assert.deepEqual(bundle.version.generation, parent.generation);

  assert.equal(bundle.claims[0]?.statement, "Manter a coluna alinhada durante a descida.");
  assert.equal(bundle.claims[0]?.evidenceSummary, "A fonte descreve o alinhamento do tronco durante a execução.");
  assert.equal(bundle.claims[0]?.parentClaimId, "claim-a");
  assert.equal(bundle.claims[1]?.statement, claims[1]?.statement);
  assert.equal(bundle.claims[1]?.parentClaimId, "claim-b");
  assert.notEqual(bundle.claims[0]?.id, claims[0]?.id);
  assert.notEqual(bundle.claims[1]?.id, claims[1]?.id);

  assert.equal(bundle.sources[0]?.id, "source-a");
  assert.equal(bundle.sources[0]?.versionId, "version-b");
  assert.equal(bundle.sources[0]?.url, sources[0]?.url);
  assert.equal(bundle.sources[0]?.accessedAt.toISOString(), sources[0]?.accessedAt);

  assert.notEqual(bundle.mediaCandidates[0]?.id, "media-a");
  assert.equal(bundle.mediaCandidates[0]?.parentMediaId, "media-a");
  assert.equal(bundle.mediaCandidates[0]?.reviewStatus, "pending-human-review");
  assert.equal(bundle.mediaCandidates[0]?.sourceId, "source-a");
  assert.equal(createdAt.toISOString(), "2026-12-20T12:00:00.000Z");
});

test("rejects unchanged, missing, oversized, and orphaned claim edits", async () => {
  const base = {
    ownerUid: "owner-uid",
    parent,
    versionId: "version-b",
    editedClaimId: "claim-a",
    statement: claims[0]!.statement,
    evidenceSummary: claims[0]!.evidenceSummary,
    claims,
    sources,
    mediaCandidates,
    newClaimIds: ["claim-new-a", "claim-new-b"],
    newMediaIds: ["media-new-a"],
    createdAt: new Date("2026-12-20T12:00:00.000Z"),
  };

  await assert.rejects(buildHumanEditVersion(base), /Nenhuma alteração/);
  await assert.rejects(buildHumanEditVersion({ ...base, editedClaimId: "claim-missing" }), /não pertence/);
  await assert.rejects(buildHumanEditVersion({ ...base, statement: "x".repeat(701) }), /700 caracteres/);
  await assert.rejects(buildHumanEditVersion({
    ...base,
    claims: claims.map((claim) => ({ ...claim, sourceIds: ["missing-source"] })),
    statement: "Texto corrigido.",
  }), /não pertence à versão atual/);
});
