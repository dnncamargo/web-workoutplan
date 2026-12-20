import type { ResearchClaim, ResearchMediaCandidate, ReviewDecisionAction, ReviewFlagCategory, ReviewItemType } from "./model.ts";

export interface HistoricalDecision {
  id: string;
  sequence: number;
  versionId: string;
  itemType: ReviewItemType;
  itemId: string;
  action: ReviewDecisionAction;
  flagCategory?: ReviewFlagCategory;
  note?: string;
  actorUid: string;
  createdAt: unknown;
}

export interface HistoricalItemState {
  itemType: ReviewItemType;
  itemId: string;
  status: "pending" | "approved" | "rejected" | "flagged";
  decision: HistoricalDecision | null;
}

export interface ClaimLineageView {
  claim: ResearchClaim;
  relation: "preserved" | "corrected" | "unavailable";
  parentClaimId: string | null;
}

export interface MediaLineageView {
  media: ResearchMediaCandidate;
  relation: "preserved" | "unavailable";
  parentMediaId: string | null;
}

export function decisionsForVersion(decisions: readonly HistoricalDecision[], versionId: string): HistoricalDecision[] {
  return decisions.filter((decision) => decision.versionId === versionId)
    .slice().sort((left, right) => left.sequence - right.sequence || left.id.localeCompare(right.id));
}

export function deriveHistoricalItemStates(
  claims: readonly ResearchClaim[],
  media: readonly ResearchMediaCandidate[],
  decisions: readonly HistoricalDecision[],
): HistoricalItemState[] {
  const items = [
    ...claims.map((claim) => ({ itemType: "claim" as const, itemId: claim.id })),
    ...media.map((candidate) => ({ itemType: "media" as const, itemId: candidate.id })),
  ];
  const latest = new Map<string, HistoricalDecision>();
  for (const decision of decisions) {
    const key = decision.itemType + ":" + decision.itemId;
    const previous = latest.get(key);
    if (!previous || decision.sequence > previous.sequence) latest.set(key, decision);
  }
  return items.map((item) => {
    const decision = latest.get(item.itemType + ":" + item.itemId) ?? null;
    return { ...item, decision, status: decision?.action === "approve" ? "approved" : decision?.action === "reject" ? "rejected" : decision?.action === "flag" ? "flagged" : "pending" };
  });
}

export function claimLineage(claims: readonly ResearchClaim[], editedClaimId: string | null): ClaimLineageView[] {
  return claims.map((claim) => ({
    claim,
    parentClaimId: typeof claim.parentClaimId === "string" ? claim.parentClaimId : null,
    relation: typeof claim.parentClaimId !== "string" ? "unavailable" : claim.id === editedClaimId ? "corrected" : "preserved",
  }));
}

export function mediaLineage(media: readonly ResearchMediaCandidate[]): MediaLineageView[] {
  return media.map((candidate) => ({
    media: candidate,
    parentMediaId: typeof candidate.parentMediaId === "string" ? candidate.parentMediaId : null,
    relation: typeof candidate.parentMediaId === "string" ? "preserved" : "unavailable",
  }));
}
