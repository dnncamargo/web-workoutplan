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
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : Number.NaN;
  if (typeof value === "string") return Date.parse(value);
  if (typeof value === "object" && value !== null && "toDate" in value && typeof value.toDate === "function") {
    try {
      const date: unknown = value.toDate();
      return date instanceof Date && Number.isFinite(date.getTime()) ? date.getTime() : Number.NaN;
    } catch {
      return Number.NaN;
    }
  }
  return Number.NaN;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRun(value: unknown): value is ValidationRunRecord {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" && typeof value.versionId === "string" &&
    typeof value.contentHash === "string" &&
    ["running", "succeeded", "failed", "indeterminate"].includes(String(value.status)) &&
    Number.isFinite(timestamp(value.createdAt));
}

function isAssessment(value: unknown): value is ClaimAssessment["assessment"] {
  return ["supported", "partially_supported", "unsupported", "contradicted", "not_assessable"].includes(String(value));
}

function matchingValidation(
  recordValue: unknown,
  run: ValidationRunRecord,
  versionId: string,
  contentHash: string,
  claims: readonly ResearchClaim[],
  sources: readonly ResearchSource[],
): recordValue is PersistedValidationRecord {
  if (!isRecord(recordValue)) return false;
  const record = recordValue;
  if (record.id !== run.id || record.runId !== run.id || record.versionId !== versionId ||
    record.contentHash !== contentHash || record.status !== "completed" || run.status !== "succeeded" ||
    typeof record.summary !== "string" || !record.summary.trim() || typeof record.model !== "string" || !record.model.trim() ||
    typeof record.promptVersion !== "string" || !record.promptVersion.trim() || !Number.isFinite(timestamp(record.createdAt)) ||
    !Array.isArray(record.limitations) || record.limitations.length > 16 ||
    !record.limitations.every((item) => typeof item === "string" && item.trim().length > 0 && item.length <= 500) ||
    !Array.isArray(record.claimAssessments) ||
    record.claimAssessments.length !== claims.length) return false;
  const claimIds = new Set(claims.map((claim) => claim.id));
  const sourceIds = new Set(sources.map((source) => source.id));
  const seen = new Set<string>();
  return record.claimAssessments.every((item) => {
    if (!isRecord(item)) return false;
    if (typeof item.claimId !== "string" || !claimIds.has(item.claimId) || seen.has(item.claimId) || !isAssessment(item.assessment) ||
      typeof item.summary !== "string" || !item.summary.trim() || item.summary.length > 1200 || !Array.isArray(item.sourceIds) || item.sourceIds.length > 8 ||
      !item.sourceIds.every((sourceId) => typeof sourceId === "string" && sourceIds.has(sourceId))) return false;
    seen.add(item.claimId);
    return true;
  }) && seen.size === claimIds.size;
}

/** Selects the newest run deterministically and only exposes a fully matching dossier result. */
export function selectAutomatedValidation(
  runValues: readonly unknown[],
  validations: readonly unknown[],
  versionId: string,
  contentHash: string,
  claims: readonly ResearchClaim[],
  sources: readonly ResearchSource[],
): AutomatedValidationView {
  const sorted = runValues.filter(isRun).filter((run) => run.versionId === versionId && run.contentHash === contentHash)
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
