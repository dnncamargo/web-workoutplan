import assert from "node:assert/strict";
import test from "node:test";
import {
  VALIDATION_PROMPT_VERSION,
  createFailedValidationDocument,
  validateExerciseValidationRequest,
  validateValidationAgentOutput,
} from "../src/features/enrichment/domain/validation-model.ts";
import type { ResearchClaim, ResearchSource } from "../src/features/enrichment/domain/model.ts";

const claims: ResearchClaim[] = [
  {
    id: "claim-1",
    topic: "execution",
    statement: "Mantenha o controle do movimento.",
    evidenceSummary: "A fonte descreve o controle durante a execução.",
    agentConfidence: "medium",
    sourceIds: ["source-1"],
    evidenceStatus: "linked",
  },
  {
    id: "claim-2",
    topic: "musculature",
    statement: "O exercício envolve o quadríceps.",
    evidenceSummary: "A fonte descreve os músculos envolvidos.",
    agentConfidence: "low",
    sourceIds: [],
    evidenceStatus: "insufficient",
  },
];

const sources: ResearchSource[] = [{
  id: "source-1",
  title: "Anatomy reference",
  url: "https://example.org/anatomy",
  excerpt: "Relevant excerpt.",
  accessedAt: "2026-12-20T10:00:00.000Z",
  licenseStatus: "not-assessed",
}];

const output = {
  summary: "O dossiê foi revisado criticamente.",
  limitations: ["Uma afirmação possui evidência incompleta."],
  claimAssessments: [
    {
      claimId: "claim-1",
      assessment: "supported",
      summary: "A fonte sustenta a orientação de controle.",
      sourceIds: ["source-1"],
    },
    {
      claimId: "claim-2",
      assessment: "not_assessable",
      summary: "Não há fonte suficiente para confirmar esta afirmação.",
      sourceIds: [],
    },
  ],
};

test("validation request accepts exactly the exercise and version identifiers", () => {
  assert.deepEqual(
    validateExerciseValidationRequest({ exerciseId: "squat", versionId: "version-a" }),
    [],
  );
  assert.ok(validateExerciseValidationRequest({ exerciseId: "squat" }).length > 0);
  assert.ok(validateExerciseValidationRequest({
    exerciseId: "squat",
    versionId: "version-a",
    uid: "forged-owner",
  }).length > 0);
  assert.ok(validateExerciseValidationRequest({
    exerciseId: "squat/../other",
    versionId: "version-a",
  }).length > 0);
  assert.ok(validateExerciseValidationRequest(null).length > 0);
});

test("validation output requires exactly one valid assessment for every claim", () => {
  assert.deepEqual(validateValidationAgentOutput(output, claims, sources), []);
});

test("validation output rejects omitted, duplicate and unknown claims", () => {
  assert.ok(validateValidationAgentOutput({
    ...output,
    claimAssessments: output.claimAssessments.slice(0, 1),
  }, claims, sources).some((error) => error.includes("exactly one")));

  assert.ok(validateValidationAgentOutput({
    ...output,
    claimAssessments: [
      output.claimAssessments[0],
      { ...output.claimAssessments[0] },
    ],
  }, claims, sources).some((error) => error.includes("duplicate")));

  assert.ok(validateValidationAgentOutput({
    ...output,
    claimAssessments: [
      { ...output.claimAssessments[0], claimId: "claim-from-another-version" },
      output.claimAssessments[1],
    ],
  }, claims, sources).some((error) => error.includes("does not belong")));
});

test("validation output rejects invented sources, unknown fields and unsupported assessments", () => {
  assert.ok(validateValidationAgentOutput({
    ...output,
    claimAssessments: [
      { ...output.claimAssessments[0], sourceIds: ["made-up-source"] },
      output.claimAssessments[1],
    ],
  }, claims, sources).some((error) => error.includes("sources in this version")));

  assert.ok(validateValidationAgentOutput({
    ...output,
    unexpected: "field",
  }, claims, sources).some((error) => error.includes("unknown fields")));

  assert.ok(validateValidationAgentOutput({
    ...output,
    claimAssessments: [
      { ...output.claimAssessments[0], assessment: "probably_true" },
      output.claimAssessments[1],
    ],
  }, claims, sources).some((error) => error.includes("assessment is invalid")));
});

test("empty dossier is valid only with an empty assessment list", () => {
  assert.deepEqual(validateValidationAgentOutput({
    summary: "Nenhuma afirmação disponível.",
    limitations: [],
    claimAssessments: [],
  }, [], []), []);
  assert.ok(validateValidationAgentOutput(output, [], []).length > 0);
});

test("failed validation document records a bounded failure without changing human review", () => {
  const createdAt = new Date("2026-12-20T12:00:00.000Z");
  const failed = createFailedValidationDocument({
    runId: "a".repeat(64),
    versionId: "version-a",
    contentHash: "b".repeat(64),
    model: "qwen/qwen4-35b-a3b",
    promptVersion: VALIDATION_PROMPT_VERSION,
    createdAt,
    failureCode: "lease_expired",
  });
  assert.equal(failed.status, "failed");
  assert.equal(failed.claimAssessments.length, 0);
  assert.deepEqual(failed.limitations, ["validation_failed:lease_expired"]);
  assert.equal(failed.createdAt, createdAt);
  assert.equal("reviewProjection" in failed, false);
});
