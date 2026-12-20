import assert from "node:assert/strict";
import test from "node:test";
import {
  applyReviewDecision,
  type EnrichmentReviewProjection,
} from "../src/features/enrichment/domain/model.ts";

function projection(overrides: Partial<EnrichmentReviewProjection> = {}): EnrichmentReviewProjection {
  return {
    versionId: "version-a",
    state: "not_started",
    itemCount: 3,
    pendingCount: 3,
    approvedCount: 0,
    rejectedCount: 0,
    flaggedCount: 0,
    itemStates: {},
    computedAt: "2026-12-19T12:00:00.000Z",
    ...overrides,
  };
}

test("first item decision moves review projection into progress", () => {
  const result = applyReviewDecision(projection(), "claim:claim-a", "approve", "now");
  assert.equal(result.state, "in_progress");
  assert.equal(result.pendingCount, 2);
  assert.equal(result.approvedCount, 1);
  assert.deepEqual(result.itemStates, { "claim:claim-a": "approved" });
  assert.equal(result.computedAt, "now");
});

test("decision can replace a previous status without changing item totals", () => {
  const approved = projection({
    state: "in_progress",
    pendingCount: 2,
    approvedCount: 1,
    itemStates: { "claim:claim-a": "approved" },
  });
  const flagged = applyReviewDecision(approved, "claim:claim-a", "flag", "later");
  assert.equal(flagged.pendingCount, 2);
  assert.equal(flagged.approvedCount, 0);
  assert.equal(flagged.flaggedCount, 1);
  assert.equal(flagged.state, "in_progress");
});

test("last decision completes the review and rejection remains distinct", () => {
  const partlyReviewed = projection({
    state: "in_progress",
    pendingCount: 1,
    approvedCount: 1,
    rejectedCount: 1,
    itemStates: {
      "claim:claim-a": "approved",
      "media:media-a": "rejected",
    },
  });
  const completed = applyReviewDecision(partlyReviewed, "claim:claim-b", "reject", "done");
  assert.equal(completed.state, "completed");
  assert.equal(completed.pendingCount, 0);
  assert.equal(completed.rejectedCount, 2);
  assert.equal(completed.itemCount, 3);
});

test("repeating the same action still preserves a valid projection", () => {
  const alreadyApproved = projection({
    state: "in_progress",
    pendingCount: 2,
    approvedCount: 1,
    itemStates: { "claim:claim-a": "approved" },
  });
  const result = applyReviewDecision(alreadyApproved, "claim:claim-a", "approve", "later");
  assert.equal(result.pendingCount, 2);
  assert.equal(result.approvedCount, 1);
  assert.deepEqual(result.itemStates, alreadyApproved.itemStates);
});

test("inconsistent projection counts are rejected", () => {
  assert.throws(
    () => applyReviewDecision(projection({ approvedCount: 1 }), "claim:a", "approve", "now"),
    /inconsistent/,
  );
});

test("item state count must agree with the counters", () => {
  assert.throws(
    () => applyReviewDecision(projection({
      approvedCount: 1,
      pendingCount: 2,
      itemStates: {},
    }), "claim:a", "approve", "now"),
    /do not match/,
  );
});
