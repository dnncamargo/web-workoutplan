import assert from "node:assert/strict";
import test from "node:test";
import { claimLineage, decisionsForVersion, deriveHistoricalItemStates, mediaLineage } from "../src/features/enrichment/domain/history-model.ts";
import type { ResearchClaim, ResearchMediaCandidate } from "../src/features/enrichment/domain/model.ts";

const claims: ResearchClaim[] = [
  { id: "claim-new", parentClaimId: "claim-old", topic: "execution", statement: "corrigida", evidenceSummary: "e", agentConfidence: "high", sourceIds: [], evidenceStatus: "linked" },
  { id: "claim-other", topic: "safety", statement: "preservada", evidenceSummary: "e", agentConfidence: "medium", sourceIds: [], evidenceStatus: "linked" },
] ;
const media: ResearchMediaCandidate[] = [{ id: "media-new", parentMediaId: "media-old", kind: "video", title: "Vídeo", url: "https://example.com/v", sourceId: "source-a", reviewStatus: "pending-human-review", licenseStatus: "not-assessed" }];

test("historical decisions are isolated by version and ordered by sequence", () => {
  const decisions = [
    { id: "d-3", sequence: 3, versionId: "v1", itemType: "claim", itemId: "claim-new", action: "reject", actorUid: "u", createdAt: "" },
    { id: "d-2", sequence: 2, versionId: "v2", itemType: "claim", itemId: "claim-new", action: "approve", actorUid: "u", createdAt: "" },
    { id: "d-1", sequence: 1, versionId: "v1", itemType: "claim", itemId: "claim-new", action: "approve", actorUid: "u", createdAt: "" },
  ] as const;
  assert.deepEqual(decisionsForVersion(decisions, "v1").map((item) => item.sequence), [1, 3]);
  assert.equal(deriveHistoricalItemStates(claims, media, decisionsForVersion(decisions, "v1"))[0]?.status, "rejected");
  assert.equal(deriveHistoricalItemStates(claims, media, decisionsForVersion(decisions, "v1"))[1]?.status, "pending");
});

test("lineage marks corrected and preserved items without inventing missing links", () => {
  assert.equal(claimLineage(claims, "claim-new")[0]?.relation, "corrected");
  assert.equal(claimLineage(claims, "claim-new")[1]?.relation, "unavailable");
  assert.equal(mediaLineage(media)[0]?.parentMediaId, "media-old");
});
