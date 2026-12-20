import type { ResearchClaim, ResearchSource } from "./model.ts";

export const VALIDATION_PROMPT_VERSION = "exercise-validation-v1";

export const validationAssessmentValues = [
  "supported",
  "partially_supported",
  "unsupported",
  "contradicted",
  "not_assessable",
] as const;

export type ValidationAssessment = (typeof validationAssessmentValues)[number];

export interface ClaimAssessment {
  claimId: string;
  assessment: ValidationAssessment;
  summary: string;
  sourceIds: string[];
}

export interface ValidationAgentOutput {
  summary: string;
  limitations: string[];
  claimAssessments: ClaimAssessment[];
}

export interface ValidationUsage {
  inputTokens: number;
  outputTokens: number;
  reportedCostUsd?: number;
}

export interface ExerciseValidationDocument extends ValidationAgentOutput {
  runId: string;
  versionId: string;
  contentHash: string;
  status: "completed" | "failed";
  model: string;
  promptVersion: string;
  createdAt: Date;
  usage?: ValidationUsage;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every((key) => allowed.includes(key));
}

function isText(value: unknown, maxLength: number, allowEmpty = false): value is string {
  return typeof value === "string" &&
    value.length <= maxLength &&
    (allowEmpty || value.trim().length > 0);
}

function isIdentifier(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

export function validateExerciseValidationRequest(value: unknown): string[] {
  if (!isRecord(value)) return ["request must be an object"];
  const errors: string[] = [];
  if (!hasOnlyKeys(value, ["exerciseId", "versionId"])) {
    errors.push("request contains unknown fields");
  }
  if (!isIdentifier(value.exerciseId)) errors.push("exerciseId is invalid");
  if (!isIdentifier(value.versionId)) errors.push("versionId is invalid");
  return errors;
}

export function validateValidationAgentOutput(
  value: unknown,
  claims: readonly ResearchClaim[],
  sources: readonly ResearchSource[],
): string[] {
  if (!isRecord(value)) return ["validation output must be an object"];
  const errors: string[] = [];
  if (!hasOnlyKeys(value, ["summary", "limitations", "claimAssessments"])) {
    errors.push("validation output contains unknown fields");
  }
  if (!isText(value.summary, 3000)) errors.push("summary is invalid");
  if (
    !Array.isArray(value.limitations) ||
    value.limitations.length > 16 ||
    !value.limitations.every((item) => isText(item, 500))
  ) {
    errors.push("limitations must contain at most 16 non-empty strings");
  }
  if (
    !Array.isArray(value.claimAssessments) ||
    value.claimAssessments.length !== claims.length ||
    value.claimAssessments.length > 24
  ) {
    errors.push("claimAssessments must contain exactly one entry for every claim");
    return errors;
  }

  const claimIds = new Set(claims.map((claim) => claim.id));
  const sourceIds = new Set(sources.map((source) => source.id));
  const seenClaimIds = new Set<string>();

  value.claimAssessments.forEach((assessment, index) => {
    if (!isRecord(assessment)) {
      errors.push("claimAssessments[" + index + "] must be an object");
      return;
    }
    if (!hasOnlyKeys(assessment, ["claimId", "assessment", "summary", "sourceIds"])) {
      errors.push("claimAssessments[" + index + "] contains unknown fields");
    }
    if (!isText(assessment.claimId, 128) || !claimIds.has(assessment.claimId)) {
      errors.push("claimAssessments[" + index + "].claimId does not belong to this version");
    } else if (seenClaimIds.has(assessment.claimId)) {
      errors.push("claimAssessments contains a duplicate claimId");
    } else {
      seenClaimIds.add(assessment.claimId);
    }
    if (!validationAssessmentValues.includes(assessment.assessment as ValidationAssessment)) {
      errors.push("claimAssessments[" + index + "].assessment is invalid");
    }
    if (!isText(assessment.summary, 1200)) {
      errors.push("claimAssessments[" + index + "].summary is invalid");
    }
    if (
      !Array.isArray(assessment.sourceIds) ||
      assessment.sourceIds.length > 8 ||
      !assessment.sourceIds.every((id) => typeof id === "string" && sourceIds.has(id))
    ) {
      errors.push("claimAssessments[" + index + "].sourceIds must reference sources in this version");
    }
  });

  if (seenClaimIds.size !== claimIds.size) {
    errors.push("claimAssessments omits one or more claims");
  }
  return errors;
}

export function createFailedValidationDocument(args: {
  runId: string;
  versionId: string;
  contentHash: string;
  model: string;
  promptVersion: string;
  createdAt: Date;
  failureCode: string;
}): ExerciseValidationDocument {
  return {
    runId: args.runId,
    versionId: args.versionId,
    contentHash: args.contentHash,
    status: "failed",
    model: args.model,
    promptVersion: args.promptVersion,
    createdAt: args.createdAt,
    summary: "A validação automatizada não pôde ser concluída.",
    limitations: ["validation_failed:" + args.failureCode],
    claimAssessments: [],
  };
}
