import assert from "node:assert/strict";
import test from "node:test";
import { selectAutomatedValidation, type PersistedValidationRecord, type ValidationRunRecord } from "../src/features/enrichment/domain/validation-read-model.ts";
import type { ResearchClaim, ResearchSource } from "../src/features/enrichment/domain/model.ts";

const claims = [
  { id: "claim-a", statement: "Afirmação A" },
  { id: "claim-b", statement: "Afirmação B" },
] as ResearchClaim[];
const sources = [{ id: "source-a", title: "Fonte A", url: "https://example.com" }] as ResearchSource[];
const run = (status: ValidationRunRecord["status"], id = "run-a"): ValidationRunRecord => ({
  id, versionId: "version-a", contentHash: "hash-a", status, createdAt: new Date("2026-12-20T10:00:00Z"),
});
const validation = (overrides: Partial<PersistedValidationRecord> = {}): PersistedValidationRecord => ({
  id: "run-a", runId: "run-a", versionId: "version-a", contentHash: "hash-a", status: "completed",
  model: "qwen/test", promptVersion: "v1", createdAt: new Date("2026-12-20T10:00:00Z"),
  summary: "Resumo", limitations: ["Limitação"],
  claimAssessments: [
    { claimId: "claim-a", assessment: "supported", summary: "Justificativa A", sourceIds: ["source-a"] },
    { claimId: "claim-b", assessment: "not_assessable", summary: "Justificativa B", sourceIds: [] },
  ], ...overrides,
});

test("returns not requested when the current version has no run", () => {
  assert.equal(selectAutomatedValidation([], [], "version-a", "hash-a", claims, sources).state, "not_requested");
});

test("maps running, failed, and indeterminate runs without leaking internal failure codes", () => {
  assert.equal(selectAutomatedValidation([run("running")], [], "version-a", "hash-a", claims, sources).state, "running");
  assert.equal(selectAutomatedValidation([run("failed")], [validation({ status: "failed" })], "version-a", "hash-a", claims, sources).state, "failed");
  assert.equal(selectAutomatedValidation([run("indeterminate")], [], "version-a", "hash-a", claims, sources).state, "indeterminate");
});

test("returns assessments and source references only when every identity matches", () => {
  const result = selectAutomatedValidation([run("succeeded")], [validation()], "version-a", "hash-a", claims, sources);
  assert.equal(result.state, "completed");
  assert.equal(result.validation?.claimAssessments[0]?.claimId, "claim-a");
  assert.deepEqual(result.validation?.claimAssessments[0]?.sourceIds, ["source-a"]);
  assert.equal(selectAutomatedValidation([run("succeeded")], [validation({ contentHash: "hash-old" })], "version-a", "hash-a", claims, sources).state, "failed");
  assert.equal(selectAutomatedValidation([run("succeeded")], [validation()], "version-b", "hash-a", claims, sources).state, "not_requested");
  assert.equal(selectAutomatedValidation([run("succeeded")], [validation()], "version-a", "hash-b", claims, sources).state, "not_requested");
});

test("selects the latest matching run deterministically and rejects mixed claim or source references", () => {
  const older = run("succeeded", "run-a");
  const newer = { ...run("running", "run-b"), createdAt: new Date("2026-12-20T11:00:00Z") };
  assert.equal(selectAutomatedValidation([older, newer], [validation()], "version-a", "hash-a", claims, sources).runId, "run-b");
  assert.equal(selectAutomatedValidation([run("succeeded")], [validation({ claimAssessments: [{ claimId: "other", assessment: "supported", summary: "x", sourceIds: [] }] })], "version-a", "hash-a", claims, sources).state, "failed");
  assert.equal(selectAutomatedValidation([run("succeeded")], [validation({ claimAssessments: [{ claimId: "claim-a", assessment: "supported", summary: "x", sourceIds: ["other"] }, { claimId: "claim-b", assessment: "unsupported", summary: "y", sourceIds: [] }] })], "version-a", "hash-a", claims, sources).state, "failed");
});

test("rejects invalid limitations and malformed claim assessment entries without throwing", () => {
  const invalidLimitations = [
    [42],
    [""],
    ["x".repeat(501)],
    Array.from({ length: 17 }, () => "Limitação"),
  ];
  for (const limitations of invalidLimitations) {
    assert.equal(selectAutomatedValidation([run("succeeded")], [validation({ limitations: limitations as unknown as string[] })], "version-a", "hash-a", claims, sources).state, "failed");
  }
  for (const claimAssessments of [
    [null, { claimId: "claim-b", assessment: "unsupported", summary: "x", sourceIds: [] }],
    [{ claimId: "claim-a", assessment: "supported", summary: "x", sourceIds: null }, { claimId: "claim-b", assessment: "unsupported", summary: "y", sourceIds: [] }],
    [{ claimId: "claim-a", assessment: "unknown", summary: "x", sourceIds: [] }, { claimId: "claim-b", assessment: "unsupported", summary: "y", sourceIds: [] }],
  ]) {
    assert.equal(selectAutomatedValidation([run("succeeded")], [validation({ claimAssessments: claimAssessments as unknown as PersistedValidationRecord["claimAssessments"] })], "version-a", "hash-a", claims, sources).state, "failed");
  }
});

test("rejects inconsistent references and malformed timestamps safely", () => {
  const mixedRun = { ...run("succeeded"), contentHash: "different-hash" };
  assert.equal(selectAutomatedValidation([mixedRun], [validation()], "version-a", "hash-a", claims, sources).state, "not_requested");
  const badTimestampRun = { ...run("succeeded"), createdAt: { toDate: () => { throw new Error("bad timestamp"); } } };
  assert.equal(selectAutomatedValidation([badTimestampRun], [validation()], "version-a", "hash-a", claims, sources).state, "not_requested");
  const badTimestampValidation = { ...validation(), createdAt: { toDate: () => { throw new Error("bad timestamp"); } } };
  assert.equal(selectAutomatedValidation([run("succeeded")], [badTimestampValidation], "version-a", "hash-a", claims, sources).state, "failed");
});
