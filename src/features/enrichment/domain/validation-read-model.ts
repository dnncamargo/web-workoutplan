import type { ResearchClaim, ResearchSource } from "./model.ts";
import type { ClaimAssessment, ExerciseValidationDocument } from "./validation-model.ts";

export type ValidationRunStatus = "running" | "succeeded" | "failed" | "indeterminate";
export type AutomatedValidationState = "not_requested" | "running" | "completed" | "failed" | "indeterminate";

export interface ValidationRunRecord {
  id: string;
  versionId: string;
  contentHash: string;
  status: ValidationRunStatus;
  createdAt: unknown;
}

export interface PersistedValidationRecord extends ExerciseValidationDocument {
  id: string;
}

export interface AutomatedValidationView {
  state: AutomatedValidationState;
  runId: string | null;
  validation: PersistedValidationRecord | null;
}

function timestamp(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "string") return Date.parse(value);
  if (typeof value === "object" && value !== null && "toDate" in value && typeof value.toDate === "function") {
    const date = value.toDate();
    return date instanceof Date ? date.getTime() : Number.NaN;
  }
  return Number.NaN;
}

function isAssessment(value: unknown): value is ClaimAssessment["assessment"] {
  return ["supported", "partially_supported", "unsupported", "contradicted", "not_assessable"].includes(String(value));
}

function matchingValidation(
  record: PersistedValidationRecord | undefined,
  run: ValidationRunRecord,
  versionId: string,
  contentHash: string,
  claims: readonly ResearchClaim[],
  sources: readonly ResearchSource[],
): record is PersistedValidationRecord {
  if (!record || record.id !== run.id || record.runId !== run.id || record.versionId !== versionId ||
    record.contentHash !== contentHash || record.status !== "completed" || run.status !== "succeeded" ||
    typeof record.summary !== "string" || typeof record.model !== "string" ||
    !Array.isArray(record.limitations) || !Array.isArray(record.claimAssessments) ||
    record.claimAssessments.length !== claims.length) return false;
  const claimIds = new Set(claims.map((claim) => claim.id));
  const sourceIds = new Set(sources.map((source) => source.id));
  const seen = new Set<string>();
  return record.claimAssessments.every((item) => {
    if (!claimIds.has(item.claimId) || seen.has(item.claimId) || !isAssessment(item.assessment) ||
      typeof item.summary !== "string" || !Array.isArray(item.sourceIds) ||
      !item.sourceIds.every((sourceId) => sourceIds.has(sourceId))) return false;
    seen.add(item.claimId);
    return true;
  }) && seen.size === claimIds.size;
}

/** Selects the newest run deterministically and only exposes a fully matching dossier result. */
export function selectAutomatedValidation(
  runs: readonly ValidationRunRecord[],
  validations: readonly PersistedValidationRecord[],
  versionId: string,
  contentHash: string,
  claims: readonly ResearchClaim[],
  sources: readonly ResearchSource[],
): AutomatedValidationView {
  const sorted = runs.filter((run) => run.versionId === versionId && run.contentHash === contentHash)
    .slice().sort((a, b) => {
      const delta = timestamp(b.createdAt) - timestamp(a.createdAt);
      return (Number.isFinite(delta) && delta !== 0 ? delta : 0) || a.id.localeCompare(b.id);
    });
  const run = sorted[0];
  if (!run) return { state: "not_requested", runId: null, validation: null };
  if (run.status === "running") return { state: "running", runId: run.id, validation: null };
  if (run.status === "indeterminate") return { state: "indeterminate", runId: run.id, validation: null };
  if (run.status === "failed") return { state: "failed", runId: run.id, validation: null };
  const validation = validations.find((item) => matchingValidation(item, run, versionId, contentHash, claims, sources));
  return validation
    ? { state: "completed", runId: run.id, validation }
    : { state: "failed", runId: run.id, validation: null };
}
