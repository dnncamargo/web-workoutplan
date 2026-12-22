export const RESEARCH_PROMPT_VERSION = "exercise-research-v2";

export const RESEARCH_OUTPUT_LIMITS = {
  summaryChars: 1200,
  claims: 12,
  statementChars: 450,
  evidenceSummaryChars: 600,
  sourcesPerClaim: 3,
  mediaCandidates: 3,
  mediaTitleChars: 180,
  limitations: 6,
  limitationChars: 500,
} as const;

export const researchTopics = [
  "execution",
  "musculature",
  "joints",
  "biomechanics",
  "safety",
] as const;

export type ResearchTopic = (typeof researchTopics)[number];
export type ResearchConfidence = "low" | "medium" | "high";

export interface ExerciseResearchRequest {
  exerciseId: string;
  exerciseName: string;
}

export interface ResearchAgentClaim {
  topic: ResearchTopic;
  statement: string;
  evidenceSummary: string;
  confidence: ResearchConfidence;
  sourceUrls: string[];
}

export interface ResearchAgentMediaCandidate {
  kind: "image" | "video";
  title: string;
  url: string;
  sourceUrl: string;
}

export interface ResearchAgentOutput {
  summary: string;
  claims: ResearchAgentClaim[];
  mediaCandidates: ResearchAgentMediaCandidate[];
  limitations: string[];
}

export interface ResearchSourceCitation {
  url: string;
  title: string;
  excerpt: string;
}

export interface ResearchSource {
  id: string;
  title: string;
  url: string;
  excerpt: string;
  accessedAt: string;
  licenseStatus: "not-assessed";
}

export interface ResearchClaim {
  id: string;
  parentClaimId?: string;
  topic: ResearchTopic;
  statement: string;
  evidenceSummary: string;
  agentConfidence: ResearchConfidence;
  sourceIds: string[];
  evidenceStatus: "linked" | "insufficient";
}

export interface ResearchMediaCandidate {
  id: string;
  parentMediaId?: string;
  kind: "image" | "video";
  title: string;
  url: string;
  sourceId: string;
  reviewStatus: "pending-human-review";
  licenseStatus: "not-assessed";
}

export interface ResearchGenerationMetadata {
  model: string;
  promptVersion: string;
  inputTokens: number;
  outputTokens: number;
  webSearchRequests: number;
}

export interface ExerciseResearchDossier {
  schemaVersion: 1;
  id: string;
  exerciseId: string;
  exerciseName: string;
  locale: "pt-BR";
  status: "pending-human-review";
  createdAt: string;
  summary: string;
  claims: ResearchClaim[];
  sources: ResearchSource[];
  mediaCandidates: ResearchMediaCandidate[];
  limitations: string[];
  generation: ResearchGenerationMetadata;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every((key) => allowed.includes(key));
}

export function validateExerciseResearchRequest(value: unknown): string[] {
  if (!isRecord(value)) return ["request must be an object"];
  const errors: string[] = [];
  if (!hasOnlyKeys(value, ["exerciseId"])) errors.push("request contains unknown fields");
  if (!isNonEmptyString(value.exerciseId, 128)) errors.push("exerciseId must be a non-empty string up to 128 characters");
  return errors;
}

export function validateResearchAgentOutput(value: unknown): string[] {
  if (!isRecord(value)) return ["research output must be an object"];
  const errors: string[] = [];
  if (!hasOnlyKeys(value, ["summary", "claims", "mediaCandidates", "limitations"])) {
    errors.push("research output contains unknown fields");
  }
  if (!isNonEmptyString(value.summary, RESEARCH_OUTPUT_LIMITS.summaryChars)) errors.push("summary is invalid");

  if (!Array.isArray(value.claims) || value.claims.length > RESEARCH_OUTPUT_LIMITS.claims) {
    errors.push(`claims must be an array with at most ${RESEARCH_OUTPUT_LIMITS.claims} items`);
  } else {
    value.claims.forEach((claim, index) => {
      if (!isRecord(claim)) {
        errors.push(`claims[${index}] must be an object`);
        return;
      }
      if (!hasOnlyKeys(claim, ["topic", "statement", "evidenceSummary", "confidence", "sourceUrls"])) {
        errors.push(`claims[${index}] contains unknown fields`);
      }
      if (!researchTopics.includes(claim.topic as ResearchTopic)) errors.push(`claims[${index}].topic is invalid`);
      if (!isNonEmptyString(claim.statement, RESEARCH_OUTPUT_LIMITS.statementChars)) errors.push(`claims[${index}].statement is invalid`);
      if (!isNonEmptyString(claim.evidenceSummary, RESEARCH_OUTPUT_LIMITS.evidenceSummaryChars)) errors.push(`claims[${index}].evidenceSummary is invalid`);
      if (!["low", "medium", "high"].includes(String(claim.confidence))) errors.push(`claims[${index}].confidence is invalid`);
      if (!Array.isArray(claim.sourceUrls) || claim.sourceUrls.length > RESEARCH_OUTPUT_LIMITS.sourcesPerClaim ||
        !claim.sourceUrls.every((url) => isHttpsUrl(url))) {
        errors.push(`claims[${index}].sourceUrls must contain at most ${RESEARCH_OUTPUT_LIMITS.sourcesPerClaim} HTTPS URLs`);
      }
    });
  }

  if (!Array.isArray(value.mediaCandidates) || value.mediaCandidates.length > RESEARCH_OUTPUT_LIMITS.mediaCandidates) {
    errors.push(`mediaCandidates must be an array with at most ${RESEARCH_OUTPUT_LIMITS.mediaCandidates} items`);
  } else {
    value.mediaCandidates.forEach((candidate, index) => {
      if (!isRecord(candidate)) {
        errors.push(`mediaCandidates[${index}] must be an object`);
        return;
      }
      if (!hasOnlyKeys(candidate, ["kind", "title", "url", "sourceUrl"])) {
        errors.push(`mediaCandidates[${index}] contains unknown fields`);
      }
      if (!["image", "video"].includes(String(candidate.kind))) errors.push(`mediaCandidates[${index}].kind is invalid`);
      if (!isNonEmptyString(candidate.title, RESEARCH_OUTPUT_LIMITS.mediaTitleChars)) errors.push(`mediaCandidates[${index}].title is invalid`);
      if (!isHttpsUrl(candidate.url)) errors.push(`mediaCandidates[${index}].url must be HTTPS`);
      if (!isHttpsUrl(candidate.sourceUrl)) errors.push(`mediaCandidates[${index}].sourceUrl must be HTTPS`);
    });
  }

  if (!Array.isArray(value.limitations) || value.limitations.length > RESEARCH_OUTPUT_LIMITS.limitations ||
    !value.limitations.every((item) => isNonEmptyString(item, RESEARCH_OUTPUT_LIMITS.limitationChars))) {
    errors.push(`limitations must contain at most ${RESEARCH_OUTPUT_LIMITS.limitations} non-empty strings`);
  }
  return errors;
}

export function createExerciseResearchDossier(args: {
  request: ExerciseResearchRequest;
  output: ResearchAgentOutput;
  citations: ResearchSourceCitation[];
  generation: ResearchGenerationMetadata;
  id: string;
  createdAt: string;
}): ExerciseResearchDossier {
  const uniqueCitations = new Map<string, ResearchSourceCitation>();
  for (const citation of args.citations) {
    if (isHttpsUrl(citation.url) && !uniqueCitations.has(citation.url)) {
      uniqueCitations.set(citation.url, citation);
    }
  }

  const sources: ResearchSource[] = [...uniqueCitations.values()].map((citation, index) => ({
    id: `source-${index + 1}`,
    title: citation.title.trim() || new URL(citation.url).hostname,
    url: citation.url,
    excerpt: citation.excerpt.slice(0, 2400),
    accessedAt: args.createdAt,
    licenseStatus: "not-assessed",
  }));
  const sourceIdByUrl = new Map(sources.map((source) => [source.url, source.id]));

  const claims: ResearchClaim[] = args.output.claims.map((claim, index) => {
    const sourceIds = [...new Set(claim.sourceUrls)]
      .map((url) => sourceIdByUrl.get(url))
      .filter((sourceId): sourceId is string => Boolean(sourceId));
    return {
      id: `claim-${index + 1}`,
      topic: claim.topic,
      statement: claim.statement.trim(),
      evidenceSummary: claim.evidenceSummary.trim(),
      agentConfidence: claim.confidence,
      sourceIds,
      evidenceStatus: sourceIds.length > 0 ? "linked" : "insufficient",
    };
  });

  const mediaCandidates: ResearchMediaCandidate[] = args.output.mediaCandidates.flatMap((candidate, index) => {
    const sourceId = sourceIdByUrl.get(candidate.sourceUrl);
    if (!sourceId) return [];
    return [{
      id: `media-${index + 1}`,
      kind: candidate.kind,
      title: candidate.title.trim(),
      url: candidate.url,
      sourceId,
      reviewStatus: "pending-human-review" as const,
      licenseStatus: "not-assessed" as const,
    }];
  });

  const limitations = [...args.output.limitations];
  if (sources.length === 0) {
    limitations.push("A pesquisa não retornou citações rastreáveis; as afirmações permanecem sem fontes verificadas pelo aplicativo.");
  }
  if (claims.some((claim) => claim.evidenceStatus === "insufficient")) {
    limitations.push("Uma ou mais afirmações não puderam ser vinculadas a citações retornadas pelo mecanismo de pesquisa.");
  }
  if (mediaCandidates.length < args.output.mediaCandidates.length) {
    limitations.push("Uma ou mais referências visuais não puderam ser vinculadas a uma página de origem citada e foram descartadas.");
  }

  return {
    schemaVersion: 1,
    id: args.id,
    exerciseId: args.request.exerciseId,
    exerciseName: args.request.exerciseName,
    locale: "pt-BR",
    status: "pending-human-review",
    createdAt: args.createdAt,
    summary: args.output.summary.trim(),
    claims,
    sources,
    mediaCandidates,
    limitations: [...new Set(limitations)].slice(0, 16),
    generation: args.generation,
  };
}


export type ReviewItemType = "claim" | "media";
export type ReviewItemStatus = "approved" | "rejected" | "flagged";
export type ReviewDecisionAction = "approve" | "reject" | "flag";
export type ReviewFlagCategory =
  | "incorrect_information"
  | "anatomy_biomechanics"
  | "unsuitable_source"
  | "translation"
  | "media"
  | "other";

export interface EnrichmentReviewProjection {
  versionId: string;
  state: "not_started" | "in_progress" | "completed";
  itemCount: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  flaggedCount: number;
  itemStates: Record<string, ReviewItemStatus>;
  computedAt: unknown;
}

export function reviewItemKey(itemType: ReviewItemType, itemId: string): string {
  return itemType + ":" + itemId;
}

/**
 * Applies one append-only human decision to the derived per-item projection.
 * The decision event itself is persisted separately; this projection is only
 * a compact, transactionally maintained read model.
 */
export function applyReviewDecision(
  projection: EnrichmentReviewProjection,
  itemKey: string,
  action: ReviewDecisionAction,
  computedAt: unknown,
): EnrichmentReviewProjection {
  if (!itemKey.trim() || itemKey.length > 256) {
    throw new TypeError("Review item key is invalid.");
  }
  if (!Number.isInteger(projection.itemCount) || projection.itemCount < 0 ||
      !Number.isInteger(projection.pendingCount) || projection.pendingCount < 0 ||
      !Number.isInteger(projection.approvedCount) || projection.approvedCount < 0 ||
      !Number.isInteger(projection.rejectedCount) || projection.rejectedCount < 0 ||
      !Number.isInteger(projection.flaggedCount) || projection.flaggedCount < 0 ||
      projection.pendingCount + projection.approvedCount +
        projection.rejectedCount + projection.flaggedCount !== projection.itemCount) {
    throw new TypeError("Review projection counts are inconsistent.");
  }

  const itemStates = { ...(projection.itemStates ?? {}) };
  const previousStatus: ReviewItemStatus | undefined =
    Object.prototype.hasOwnProperty.call(itemStates, itemKey) ? itemStates[itemKey] : undefined;
  const nextStatus: ReviewItemStatus =
    action === "approve" ? "approved" : action === "reject" ? "rejected" : "flagged";

  const stateCounts = Object.values(itemStates).reduce(
    (counts, status) => {
      if (status === "approved" || status === "rejected" || status === "flagged") {
        counts[status] += 1;
      } else {
        throw new TypeError("Review projection contains an invalid item status.");
      }
      return counts;
    },
    { approved: 0, rejected: 0, flagged: 0 },
  );
  if (
    stateCounts.approved !== projection.approvedCount ||
    stateCounts.rejected !== projection.rejectedCount ||
    stateCounts.flagged !== projection.flaggedCount ||
    Object.keys(itemStates).length !==
      projection.approvedCount + projection.rejectedCount + projection.flaggedCount
  ) {
    throw new TypeError("Review projection item states do not match its counts.");
  }

  if (previousStatus === undefined) {
    if (projection.pendingCount === 0) {
      throw new TypeError("No pending review item is available.");
    }
  } else {
    stateCounts[previousStatus] -= 1;
  }
  itemStates[itemKey] = nextStatus;
  stateCounts[nextStatus] += 1;

  const pendingCount = projection.pendingCount - (previousStatus === undefined ? 1 : 0);
  const state = pendingCount === projection.itemCount
    ? "not_started"
    : pendingCount === 0 ? "completed" : "in_progress";

  return {
    ...projection,
    state,
    pendingCount,
    approvedCount: stateCounts.approved,
    rejectedCount: stateCounts.rejected,
    flaggedCount: stateCounts.flagged,
    itemStates,
    computedAt,
  };
}
