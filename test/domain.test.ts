import assert from "node:assert/strict";
import test from "node:test";
import {
  groupExercisesByPrimaryClassification,
  sortExercisesByName,
  sortExercisesByPrimaryClassification,
  validateExercise,
  validateExerciseForWrite,
  validateExerciseCollection,
  type Exercise,
} from "../src/features/exercises/domain/model.ts";
import {
  createPublicWorkoutSheetView,
  createWorkoutSnapshot,
  sortWorkoutSheetsByName,
  validatePrescription,
  validatePublicWorkoutSheetView,
  validateWorkoutSheet,
  validateWorkoutSnapshot,
  type WorkoutSheet,
} from "../src/features/workouts/domain/model.ts";
import {
  addCivilDays,
  completeManually,
  parseCivilDate,
  parseISOInstant,
  reconcileAutomaticCompletion,
  selectWorkout,
  setExerciseMarker,
  validateActiveOccurrences,
  validateOccurrence,
} from "../src/features/occurrences/domain/model.ts";
import type { ExerciseStepId } from "../src/features/exercises/domain/model.ts";
import { snapshotToPresentation, occurrenceToHistoryPresentation, formatPrescription } from "../src/components/workout/workout-presentation.ts";
import { getLocalCivilDate } from "../src/features/occurrences/domain/local-date.ts";
import { groupOccurrencesBySelectedOn } from "../src/features/occurrences/domain/history.ts";
import { createExerciseResearchDossier, validateExerciseResearchRequest, validateResearchAgentOutput, type ResearchAgentOutput } from "../src/features/enrichment/domain/model.ts";
import { verifyOwnerAuthorization } from "../src/features/auth/server/owner-auth.ts";
import { runExerciseResearch } from "../src/features/enrichment/server/openrouter-research.ts";

const base: Exercise = {
  id: "base" as Exercise["id"],
  name: "Barbell squat",
  primaryClassification: { kind: "muscle-group", name: "Quadríceps femoral" },
  execution: { kind: "single" },
};
const variation: Exercise = {
  id: "variation" as Exercise["id"],
  name: "Goblet squat",
  primaryClassification: { kind: "muscle-group", name: "Glúteos" },
  execution: { kind: "single" },
};
const conjugated: Exercise = {
  id: "conjugated" as Exercise["id"],
  name: "Press conjugado",
  primaryClassification: { kind: "specific-muscle", name: "Peitoral maior" },
  execution: {
    kind: "conjugated",
    steps: [
      { id: "step-a" as ExerciseStepId, name: "Barra" },
      { id: "step-b" as ExerciseStepId, name: "Halteres", instruction: "Alternar" },
    ],
  },
};
function makeSheet(id = "sheet"): WorkoutSheet {
  return {
    id: id as WorkoutSheet["id"],
    ownerId: "owner" as WorkoutSheet["ownerId"],
    name: "A",
    circuits: [
      {
        id: "circuit" as WorkoutSheet["circuits"][number]["id"],
        placements: [
          { id: "p1" as WorkoutSheet["circuits"][number]["placements"][number]["id"], exerciseId: base.id, prescription: { kind: "single", sets: 3, target: { kind: "repetitions", count: 8 } } },
          { id: "p2" as WorkoutSheet["circuits"][number]["placements"][number]["id"], exerciseId: variation.id },
          {
            id: "p3" as WorkoutSheet["circuits"][number]["placements"][number]["id"],
            exerciseId: conjugated.id,
            prescription: { kind: "conjugated", steps: [{ stepId: "step-a" as ExerciseStepId, load: { kind: "drop-set", referenceKg: 20, techniqueMarker: "drop-set" } }] },
          },
        ],
      },
    ],
  };
}
const exercises = [base, variation, conjugated];
const civil = (value: string) => parseCivilDate(value)!;

test("exercise names sort in pt-BR order with case, accents and natural numbers", () => {
  const items = [
    { ...base, id: "supino-10" as Exercise["id"], name: "supino 10" },
    { ...base, id: "biceps" as Exercise["id"], name: "bíceps" },
    { ...base, id: "supino-2" as Exercise["id"], name: "Supino 2" },
    { ...base, id: "agachamento" as Exercise["id"], name: "Agachamento" },
  ];
  const original = [...items];
  assert.deepEqual(
    sortExercisesByName(items).map((item) => item.id),
    ["agachamento", "biceps", "supino-2", "supino-10"],
  );
  assert.deepEqual(items, original);
});

test("exercise listings sort by primary classification and exercise name", () => {
  const items = [
    { ...base, id: "step-up" as Exercise["id"], name: "Step up", primaryClassification: { kind: "muscle-group" as const, name: "Glúteos" } },
    { ...base, id: "squat" as Exercise["id"], name: "Barbell squat", primaryClassification: { kind: "muscle-group" as const, name: "Quadríceps femoral" } },
    { ...base, id: "kickback" as Exercise["id"], name: "Cable kickback", primaryClassification: { kind: "muscle-group" as const, name: "Glúteos" } },
    { ...base, id: "unclassified" as Exercise["id"], name: "Unclassified", primaryClassification: undefined },
  ];
  assert.deepEqual(sortExercisesByPrimaryClassification(items).map((item) => item.id), ["kickback", "step-up", "squat", "unclassified"]);
  const groups = groupExercisesByPrimaryClassification(items);
  assert.deepEqual(groups.map((group) => group.label), ["Glúteos", "Quadríceps femoral", "Classificação pendente"]);
  assert.deepEqual(groups[0].exercises.map((item) => item.id), ["kickback", "step-up"]);
  const sameLabel = groupExercisesByPrimaryClassification([
    { ...base, id: "specific" as Exercise["id"], primaryClassification: { kind: "specific-muscle" as const, name: "Bíceps braquial" } },
    { ...base, id: "group" as Exercise["id"], primaryClassification: { kind: "muscle-group" as const, name: "Bíceps braquial" } },
  ]);
  assert.deepEqual(sameLabel.map((group) => group.classification?.kind), ["muscle-group", "specific-muscle"]);
});

test("sorting exercises and sheets never changes placement or circuit order", () => {
  const sheet = makeSheet();
  const snapshot = createWorkoutSnapshot(sheet, sortExercisesByName(exercises));
  assert.deepEqual(snapshot.circuits[0].placements.map((placement) => placement.placementId), sheet.circuits[0].placements.map((placement) => placement.id));
  assert.deepEqual(sheet.circuits[0].placements.map((placement) => placement.exerciseId), [base.id, variation.id, conjugated.id]);
  assert.deepEqual(snapshot.circuits[0].placements.map((placement) => placement.exercise.selectedExerciseId), [base.id, variation.id, conjugated.id]);

  const z = { ...makeSheet("z"), name: "Treino Z" };
  const a = { ...makeSheet("a"), name: "Treino A" };
  const sortedSheets = sortWorkoutSheetsByName([z, a]);
  assert.deepEqual(sortedSheets.map((item) => item.name), ["Treino A", "Treino Z"]);
  assert.deepEqual(sortedSheets[0].circuits.map((item) => item.id), a.circuits.map((item) => item.id));
  assert.deepEqual(sortedSheets[0].circuits[0].placements.map((item) => item.id), a.circuits[0].placements.map((item) => item.id));
});

function activeFor(sheet = makeSheet(), id = "occ-1") {
  return selectWorkout({
    ownerId: sheet.ownerId,
    workoutSheetId: sheet.id,
    occurrenceId: id as never,
    selectedOn: civil("2024-02-28"),
    selectedAt: parseISOInstant("2024-02-28T23:00:00Z")!,
    snapshot: createWorkoutSnapshot(sheet, exercises),
  }).active;
}

test("exercise accepts one primary classification and legacy relationship data for reading", () => {
  assert.deepEqual(validateExercise(base), []);
  assert.deepEqual(validateExercise(variation), []);
  assert.deepEqual(validateExercise(conjugated), []);
  assert.deepEqual(validateExerciseCollection(exercises), []);
  assert.deepEqual(validateExercise({ ...base, primaryClassification: { kind: "specific-muscle", name: "Bíceps braquial" } }), []);
  assert.deepEqual(validateExercise({ ...variation, relationship: { kind: "variation", baseExerciseId: "already-removed-base" } }), []);
  assert.deepEqual(validateExerciseForWrite(base), []);
  assert.ok(validateExerciseForWrite({ ...base, primaryClassification: undefined }).some((error) => error.includes("primaryClassification is required")));
  assert.ok(validateExerciseForWrite({ ...variation, relationship: { kind: "variation", baseExerciseId: "base" } }).some((error) => error.includes("relationship is legacy")));
  assert.deepEqual(
    validateExercise({
      ...base,
      anatomy: {
        muscleGroups: [{ kind: "muscle-group", source: "catalog", id: "g", name: "Legs" }],
        muscles: [{ muscle: { kind: "specific-muscle", source: "custom", ownerId: "owner", id: "m", name: "Quad" }, role: "primary" }],
      },
      biomechanics: [{ attribute: "tempo", value: true }],
    }),
    [],
  );
});

test("local civil date uses device calendar fields rather than UTC", () => {
  const localMorning = new Date(2025, 0, 2, 0, 30);
  assert.equal(getLocalCivilDate(localMorning), "2025-01-02");
});

test("snapshot presentation preserves exercise identity, conjugated steps, prescriptions and markers", () => {
  const snapshot = createWorkoutSnapshot(makeSheet(), exercises);
  const presentation = snapshotToPresentation(snapshot, { exerciseMarkers: { p1: "completed", p3: "partial" } as never });
  assert.equal(presentation.circuits[0].exercises[1].name, "Goblet squat");
  assert.equal(presentation.circuits[0].exercises[1].exerciseId, "variation");
  assert.equal("relationship" in presentation.circuits[0].exercises[1], false);
  assert.equal(presentation.circuits[0].exercises[0].execution.kind, "single");
  assert.equal(presentation.circuits[0].exercises[0].execution.kind === "single" && presentation.circuits[0].exercises[0].execution.prescription, "3 séries · 8 repetições");
  const conjugate = presentation.circuits[0].exercises[2];
  assert.equal(conjugate.marker, "partial");
  assert.equal(conjugate.execution.kind, "conjugated");
  if (conjugate.execution.kind === "conjugated") {
    assert.equal(conjugate.execution.steps[1].instruction, "Alternar");
    assert.equal(conjugate.execution.steps[0].prescription, "20 kg (drop set)");
  }
  assert.equal(formatPrescription({ kind: "single", target: { kind: "duration", seconds: 35 } }), "35 s");
});

test("historical presentation distinguishes manual workout completion from exercise markers", () => {
  const active = activeFor();

  // Finalização manual sem marcar nenhum exercício.
  const completed = completeManually(active, civil("2024-02-29"));
  const presentation = occurrenceToHistoryPresentation(completed);

  assert.equal(presentation.workoutName, "A");
  assert.equal(presentation.selectedOn, "2024-02-28");
  assert.equal(presentation.completedOn, "2024-02-29");
  assert.equal(presentation.completionSource, "manual");

  // Finalizar o treino não marca automaticamente os exercícios.
  assert.equal(presentation.circuits[0].exercises[0].marker, undefined);
  assert.equal(presentation.circuits[0].exercises[1].marker, undefined);
});

test("historical presentation preserves automatic completion and individual exercise markers", () => {
  const active = activeFor();

  const marked = setExerciseMarker(active, "p1" as never, "completed");
  const partiallyMarked = setExerciseMarker(marked, "p3" as never, "partial");

  const completed = reconcileAutomaticCompletion(partiallyMarked, civil("2024-03-01"));

  assert.equal(completed.state, "completed");

  if (completed.state !== "completed") {
    throw new Error("Expected automatic completion.");
  }

  const presentation = occurrenceToHistoryPresentation(completed);

  assert.equal(presentation.selectedOn, "2024-02-28");
  assert.equal(presentation.completedOn, "2024-02-29");
  assert.equal(presentation.completionSource, "automatic");

  assert.equal(presentation.circuits[0].exercises[0].marker, "completed");
  assert.equal(presentation.circuits[0].exercises[1].marker, undefined);
  assert.equal(presentation.circuits[0].exercises[2].marker, "partial");
});

test("history groups multiple completed activities by selectedOn", () => {
  const first = activeFor();
  const second = activeFor(makeSheet("sheet-2"), "occ-2");
  const records = [completeManually(first, civil("2024-02-29")), completeManually(second, civil("2024-02-29"))];
  const grouped = groupOccurrencesBySelectedOn(records);
  assert.equal(grouped.get("2024-02-28")?.length, 2);
  assert.equal(grouped.get("2024-02-29"), undefined);
});

test("correcting a completed marker preserves completion and snapshot fields", () => {
  const completed = completeManually(activeFor(), civil("2024-02-29"));
  const corrected = setExerciseMarker(completed, "p1" as never, "partial");
  assert.equal(corrected.state, "completed");
  if (corrected.state === "completed") {
    assert.equal(corrected.completedOn, "2024-02-29");
    assert.equal(corrected.completionSource, "manual");
  }
  assert.deepEqual(corrected.snapshot, completed.snapshot);
  assert.equal(corrected.exerciseMarkers["p1" as never], "partial");
});
test("exercise rejects malformed steps and unknown fields", () => {
  for (const steps of [
    [conjugated.execution.kind === "conjugated" ? conjugated.execution.steps[0] : null],
    [
      { id: "same", name: "a" },
      { id: "same", name: "b" },
    ],
    [
      { id: "a", name: "" },
      { id: "b", name: "b" },
    ],
    [
      { id: "a", name: "a", instruction: 1 },
      { id: "b", name: "b" },
    ],
    [
      { id: "a", name: "a", email: "private" },
      { id: "b", name: "b" },
    ],
  ]) {
    assert.notDeepEqual(validateExercise({ ...conjugated, execution: { kind: "conjugated", steps } }), []);
  }
  assert.ok(validateExercise({ ...base, unexpected: true }).length);
  assert.ok(validateExercise({ ...base, execution: { kind: "single", ownerId: "private" } }).length);
  assert.ok(validateExercise({ ...base, relationship: { kind: "base", ownerId: "private" } }).length);
  assert.ok(validateExercise({ ...variation, relationship: { kind: "variation", baseExerciseId: "base", email: "private" } }).length);
});
test("exercise collection ignores legacy base references but validates exercise identity and classification", () => {
  assert.deepEqual(validateExerciseCollection([{ ...variation, relationship: { kind: "variation", baseExerciseId: "deleted-legacy-base" } }]), []);
  assert.ok(validateExerciseCollection([base, base]).some((e) => e.includes("unique")));
  assert.ok(validateExerciseCollection([{ ...base, name: "" }]).length);
  assert.ok(validateExerciseCollection([{ ...base, primaryClassification: { kind: "movement", name: "Curl" } }]).length);
});
test("anatomy and biomechanics enforce exact shapes and scalar values", () => {
  const catalog = { kind: "muscle-group", source: "catalog", id: "g", name: "Legs" };
  assert.ok(validateExercise({ ...base, anatomy: { muscleGroups: [catalog, { ...catalog }] } }).some((e) => e.includes("unique")));
  assert.ok(validateExercise({ ...base, anatomy: { muscleGroups: [{ ...catalog, email: "x" }] } }).length);
  assert.ok(validateExercise({ ...base, anatomy: { muscles: [{ muscle: { kind: "specific-muscle", source: "custom", id: "m", name: "Quad" }, role: "primary" }] } }).length);
  assert.ok(validateExercise({ ...base, anatomy: { muscles: [{ muscle: { kind: "specific-muscle", source: "catalog", id: "m", name: "Quad" }, role: "major" }] } }).length);
  assert.ok(validateExercise({ ...base, biomechanics: [{ attribute: "x", value: Infinity }] }).length);
  assert.ok(validateExercise({ ...base, biomechanics: [{ attribute: "x", value: "ok", private: true }] }).length);
});

test("prescriptions validate positive values, exact shapes, execution match and partial conjugate steps", () => {
  assert.deepEqual(validatePrescription(makeSheet().circuits[0].placements[0].prescription, base), []);
  const conjugateRx = { kind: "conjugated", steps: [{ stepId: "step-a", load: { kind: "drop-set", referenceKg: 20, techniqueMarker: "drop-set" } }] };
  assert.deepEqual(validatePrescription(conjugateRx, conjugated), []);
  for (const value of [-1, 1.5, NaN, Infinity]) {
    assert.ok(validatePrescription({ kind: "single", sets: value }, base).length);
    assert.ok(validatePrescription({ kind: "single", target: { kind: "repetitions", count: value } }, base).length);
    assert.ok(validatePrescription({ kind: "single", target: { kind: "duration", seconds: value } }, base).length);
  }
  for (const kg of [-1, NaN, Infinity]) assert.ok(validatePrescription({ kind: "single", load: { kind: "fixed", kg } }, base).length);
  assert.ok(validatePrescription({ kind: "single", load: { kind: "fixed", kg: 0 } }, base).length, "fixed load zero is rejected");
  assert.ok(
    validatePrescription({ kind: "conjugated", steps: [{ stepId: "step-a", load: { kind: "drop-set", referenceKg: 0, techniqueMarker: "drop-set" } }] }, conjugated).length,
    "drop-set reference load zero is rejected",
  );
  assert.ok(validatePrescription({ kind: "single", load: { kind: "fixed", kg: "12" } }, base).length, "numeric strings are rejected");
  assert.ok(validatePrescription({ kind: "conjugated", steps: [{ stepId: "step-a", load: { kind: "drop-set", referenceKg: "12", techniqueMarker: "drop-set" } }] }, conjugated).length);
  assert.ok(validatePrescription({ kind: "single", target: { kind: "failure", private: true } }, base).length);
  assert.ok(validatePrescription({ kind: "single", load: { kind: "drop-set", referenceKg: 10, techniqueMarker: "drop-set", reductions: [5] } }, base).length);
  assert.ok(validatePrescription({ kind: "conjugated", steps: [{ stepId: "missing" }] }, conjugated).length);
  assert.ok(validatePrescription({ kind: "conjugated", steps: [{ stepId: "step-a" }, { stepId: "step-a" }] }, conjugated).length);
  assert.ok(validatePrescription({ kind: "conjugated", steps: [{ stepId: "step-a", email: "private" }] }, conjugated).length);
  assert.ok(validatePrescription({ kind: "conjugated", steps: [] }, base).length);
});
test("workout validation checks identities, references and the complete exercise collection", () => {
  const sheet = makeSheet();
  assert.deepEqual(validateWorkoutSheet(sheet, exercises), []);
  assert.ok(validateWorkoutSheet({ ...sheet, circuits: [sheet.circuits[0], sheet.circuits[0]] }, exercises).some((e) => e.includes("unique")));
  assert.ok(
    validateWorkoutSheet({ ...sheet, circuits: [{ ...sheet.circuits[0], placements: [sheet.circuits[0].placements[0], sheet.circuits[0].placements[0]] }] }, exercises).some((e) =>
      e.includes("unique"),
    ),
  );
  assert.ok(validateWorkoutSheet({ ...sheet, circuits: [{ ...sheet.circuits[0], placements: [{ ...sheet.circuits[0].placements[0], exerciseId: "missing" as never }] }] }, exercises).length);
  assert.deepEqual(validateWorkoutSheet(sheet, [base, variation, conjugated]), []);
});

test("new snapshots preserve exercise ID/name and historical snapshots remain readable", () => {
  const sheet = makeSheet();
  const snapshot = createWorkoutSnapshot(sheet, exercises);
  assert.deepEqual(validateWorkoutSnapshot(snapshot), []);
  const selected = snapshot.circuits[0].placements[1].exercise;
  assert.equal(selected.selectedExerciseId, variation.id);
  assert.equal(selected.selectedName, "Goblet squat");
  assert.deepEqual(selected.primaryClassification, variation.primaryClassification);
  assert.equal("baseExerciseId" in selected, false);
  assert.equal("variation" in selected, false);
  assert.equal(snapshot.circuits[0].placements[2].exercise.execution.kind, "conjugated");
  if (snapshot.circuits[0].placements[2].exercise.execution.kind === "conjugated") {
    assert.equal(snapshot.circuits[0].placements[2].exercise.execution.steps[1].instruction, "Alternar");
  }

  const legacySnapshot = structuredClone(snapshot) as unknown as {
    circuits: Array<{ placements: Array<{ exercise: Record<string, unknown> }> }>;
  };
  const legacyBase = legacySnapshot.circuits[0].placements[0].exercise;
  for (const circuit of legacySnapshot.circuits) {
    for (const placement of circuit.placements) delete placement.exercise.primaryClassification;
  }
  legacyBase.baseExerciseId = legacyBase.selectedExerciseId;
  legacyBase.baseName = legacyBase.selectedName;
  const legacyVariation = legacySnapshot.circuits[0].placements[1].exercise;
  legacyVariation.baseExerciseId = "old-base-id";
  legacyVariation.baseName = "Old generic base";
  legacyVariation.variation = { id: legacyVariation.selectedExerciseId, name: legacyVariation.selectedName };
  assert.deepEqual(validateWorkoutSnapshot(legacySnapshot), []);
  const invalidLegacySnapshot = structuredClone(legacySnapshot);
  invalidLegacySnapshot.circuits[0].placements[1].exercise.variation = { id: "wrong", name: "Goblet squat" };
  assert.ok(validateWorkoutSnapshot(invalidLegacySnapshot).length);

  const extraField = structuredClone(snapshot) as unknown as Record<string, unknown>;
  (extraField.circuits as Array<Record<string, unknown>>)[0].private = true;
  assert.ok(validateWorkoutSnapshot(extraField).length);
  const invalidExecution = structuredClone(snapshot);
  if (invalidExecution.circuits[0].placements[2].exercise.execution.kind === "conjugated") {
    invalidExecution.circuits[0].placements[2].exercise.execution.steps[0] = { id: "x" as never, name: "X", private: true } as never;
  }
  assert.ok(validateWorkoutSnapshot(invalidExecution).length);
  sheet.name = "Changed";
  sheet.circuits[0].placements[0].prescription = undefined;
  assert.equal(snapshot.workoutName, "A");
  assert.ok(snapshot.circuits[0].placements[0].prescription);
});
test("public projection copies only allowed fields and validates nested data", () => {
  const view = createPublicWorkoutSheetView(makeSheet(), exercises);
  assert.deepEqual(validatePublicWorkoutSheetView(view), []);
  assert.equal("ownerId" in view, false);
  const injected = structuredClone(view) as unknown as Record<string, unknown>;
  const circuits = injected.circuits as Array<Record<string, unknown>>;
  const placements = circuits[0].placements as Array<Record<string, unknown>>;
  const conjugatedPublic = placements[2].exercise as Record<string, unknown>;
  const execution = conjugatedPublic.execution as { steps: Array<Record<string, unknown>> };
  execution.steps[0].email = "private@example.com";
  assert.ok(validatePublicWorkoutSheetView(injected).some((e) => e.includes("email")));
  const badRx = structuredClone(view) as unknown as Record<string, unknown>;
  const badPlacements = (badRx.circuits as Array<Record<string, unknown>>)[0].placements as Array<Record<string, unknown>>;
  (badPlacements[0].prescription as Record<string, unknown>).ownerId = "private";
  assert.ok(validatePublicWorkoutSheetView(badRx).some((e) => e.includes("ownerId")));
  const privateTarget = makeSheet();
  privateTarget.circuits[0].placements[0].prescription = { kind: "single", target: { kind: "repetitions", count: 8, email: "private@example.com" } } as never;
  assert.throws(() => createPublicWorkoutSheetView(privateTarget, exercises), /invalid workout sheet/);
  for (const target of [
    { kind: "failure", private: true },
    { kind: "duration", seconds: 30, ownerId: "private" },
  ]) {
    const targetSheet = makeSheet();
    targetSheet.circuits[0].placements[0].prescription = { kind: "single", target } as never;
    assert.throws(() => createPublicWorkoutSheetView(targetSheet, exercises), /invalid workout sheet/);
  }
  const invalidExercise = [{ ...base, execution: null } as unknown as Exercise];
  assert.ok(
    validateWorkoutSheet({ ...makeSheet(), circuits: [{ ...makeSheet().circuits[0], placements: [{ ...makeSheet().circuits[0].placements[0], prescription: { kind: "single" } }] }] }, invalidExercise)
      .length,
  );
  const invalidSnapshot = createWorkoutSnapshot(makeSheet(), exercises);
  const brokenExecution = structuredClone(invalidSnapshot) as unknown as Record<string, unknown>;
  const brokenCircuits = brokenExecution.circuits as Array<Record<string, unknown>>;
  const brokenPlacements = brokenCircuits[0].placements as Array<Record<string, unknown>>;
  (brokenPlacements[0].exercise as Record<string, unknown>).execution = null;
  (brokenPlacements[0] as Record<string, unknown>).prescription = { kind: "single" };
  assert.ok(validateWorkoutSnapshot(brokenExecution).length);
  const badPublic = structuredClone(view) as unknown as Record<string, unknown>;
  const badPublicPlacements = (badPublic.circuits as Array<Record<string, unknown>>)[0].placements as Array<Record<string, unknown>>;
  (badPublicPlacements[0].exercise as Record<string, unknown>).execution = null;
  (badPublicPlacements[0] as Record<string, unknown>).prescription = { kind: "single" };
  assert.ok(validatePublicWorkoutSheetView(badPublic).length);
  assert.throws(() =>
    createPublicWorkoutSheetView(
      { ...makeSheet(), circuits: [{ ...makeSheet().circuits[0], placements: [{ ...makeSheet().circuits[0].placements[0], exerciseId: "base" as never }] }] },
      invalidExercise,
    ),
  );
});

test("civil dates validate leap years, low years, UTC instants and calendar arithmetic", () => {
  assert.equal(civil("0004-02-29"), "0004-02-29");
  assert.equal(parseCivilDate("0100-02-29"), null);
  assert.equal(parseCivilDate("2023-02-29"), null);
  assert.equal(parseISOInstant("2024-02-30T00:00:00Z"), null);
  assert.equal(parseISOInstant("2024-01-01T24:00:00Z"), null);
  assert.equal(parseISOInstant("2024-01-01T00:60:00Z"), null);
  assert.equal(parseISOInstant("2024-01-01T00:00:00-05:00"), null);
  assert.equal(parseISOInstant("2024-01-01T00:00:00Z"), "2024-01-01T00:00:00Z");
  assert.equal(addCivilDays(civil("0001-12-31"), 1), "0002-01-01");
  assert.equal(addCivilDays(civil("2024-02-29"), 1), "2024-03-01");
  assert.equal(addCivilDays(civil("2024-12-31"), 1), "2025-01-01");
  assert.throws(() => addCivilDays("2023-02-29" as never, 1));
});
test("occurrence selection, replacement, completion, markers and active uniqueness follow transitions", () => {
  const sheet = makeSheet();
  const active = activeFor(sheet);
  assert.equal(active.state, "active");
  assert.equal(
    selectWorkout({
      ownerId: sheet.ownerId,
      workoutSheetId: sheet.id,
      occurrenceId: "new" as never,
      selectedOn: civil("2024-03-01"),
      selectedAt: parseISOInstant("2024-03-01T00:00:00Z")!,
      snapshot: createWorkoutSnapshot(sheet, exercises),
      active,
    }).kind,
    "reused",
  );
  const nextSheet = makeSheet("next");
  const input = {
    ownerId: sheet.ownerId,
    workoutSheetId: nextSheet.id,
    occurrenceId: "occ-2" as never,
    selectedOn: civil("2024-03-01"),
    selectedAt: parseISOInstant("2024-03-01T00:00:00Z")!,
    snapshot: createWorkoutSnapshot(nextSheet, exercises),
    active,
  };
  assert.equal(selectWorkout(input).kind, "confirmation-required");
  const replaced = selectWorkout({ ...input, confirmReplacement: true });
  assert.equal(replaced.kind, "replaced");
  if (replaced.kind === "replaced") {
    assert.notEqual(replaced.active.id, active.id);
    assert.equal(replaced.previous?.state, "replaced");
  }
  assert.throws(() => selectWorkout({ ...input, occurrenceId: active.id, confirmReplacement: true }));
  const marked = setExerciseMarker(active, "p1" as never, "partial");
  assert.throws(() => setExerciseMarker(marked, "outside" as never, "completed"));
  assert.throws(() => setExerciseMarker({ ...active, state: "replaced" }, "p1" as never, "completed"));
  const completed = completeManually(marked, civil("2024-02-29"));
  const corrected = setExerciseMarker(completed, "p1" as never, "completed");
  assert.equal(corrected.state, "completed");
  if (corrected.state === "completed") {
    assert.equal(corrected.completedOn, completed.completedOn);
    assert.equal(corrected.completionSource, "manual");
  }
  assert.deepEqual(validateOccurrence(active), []);
  const completedRecord = completeManually(active, civil("2024-02-29"));
  assert.ok(validateOccurrence({ ...completedRecord, workoutSheetId: "different" }).length);
  assert.ok(validateOccurrence({ ...active, privateData: true }).length);
  assert.ok(validateOccurrence({ ...active, completionSource: "manual" }).length);
  assert.ok(validateOccurrence({ ...completedRecord, unexpected: true }).length);
  assert.ok(validateOccurrence({ ...completedRecord, completionSource: "automatic", completedOn: civil("2024-03-04") }).length);
  assert.ok(validateOccurrence({ ...completedRecord, selectedOn: "bad" as never, completionSource: "automatic", completedOn: civil("2024-03-04") }).length);
  const snapshotCases: unknown[] = [
    { ...active, snapshot: { workoutSheetId: active.workoutSheetId, workoutName: "Broken", circuits: [null] } },
    { ...active, snapshot: { workoutSheetId: active.workoutSheetId, workoutName: "Broken", circuits: [{ circuitId: "c" }] } },
    { ...active, snapshot: { workoutSheetId: active.workoutSheetId, workoutName: "Broken", circuits: [{ circuitId: "c", placements: [null] }] } },
  ];
  for (const malformed of snapshotCases) assert.doesNotThrow(() => assert.ok(validateOccurrence(malformed).length));
  const maxDateOccurrence = { ...completedRecord, selectedOn: civil("9999-12-31"), completionSource: "automatic", completedOn: civil("9999-12-31") };
  assert.doesNotThrow(() => assert.ok(validateOccurrence(maxDateOccurrence).length));
  const otherOwner = { ...activeFor(makeSheet("other-sheet"), "occurrence-2"), id: "occurrence-2" as never, ownerId: "owner-2" as never };
  const firstOwner = { ...active, id: "occurrence-1" as never, ownerId: "owner-1" as never };
  assert.deepEqual(validateActiveOccurrences([firstOwner, otherOwner]), []);
  assert.ok(validateActiveOccurrences([firstOwner, { ...firstOwner, id: "occurrence-3" as never }]).length, "one owner cannot have two active occurrences");
  assert.ok(validateActiveOccurrences([firstOwner, { ...otherOwner, id: firstOwner.id, state: "replaced" }]).length, "occurrence IDs are unique across states");
  const completedOne = completeManually(firstOwner, civil("2024-02-29"));
  const completedTwo = completeManually({ ...firstOwner, id: "occurrence-4" as never }, civil("2024-02-29"));
  assert.deepEqual(validateActiveOccurrences([completedOne, completedTwo]), []);
  const auto = reconcileAutomaticCompletion(active, civil("2024-03-03"));
  assert.equal(auto.state, "completed");
  if (auto.state === "completed") assert.equal(auto.completedOn, "2024-02-29");
  assert.equal(reconcileAutomaticCompletion(auto, civil("2024-03-04")), auto);
  assert.equal(addCivilDays(civil("2024-02-28"), 1), "2024-02-29");
});


test("exercise research request accepts only the canonical exercise identifier", () => {
  assert.deepEqual(validateExerciseResearchRequest({ exerciseId: "exercise-1" }), []);
  assert.ok(validateExerciseResearchRequest({ exerciseId: "" }).length);
  assert.ok(validateExerciseResearchRequest({ exerciseId: "exercise-1", exerciseName: "Agachamento" }).length);
  assert.ok(validateExerciseResearchRequest({ exerciseId: "exercise-1", uid: "spoofed" }).length);
});

test("research agent output enforces exact shape, HTTPS media and bounded arrays", () => {
  const output: ResearchAgentOutput = {
    summary: "Resumo técnico.",
    claims: [{
      topic: "execution",
      statement: "Mantenha o tronco estável.",
      evidenceSummary: "A fonte descreve a estabilização do tronco.",
      confidence: "medium",
      sourceUrls: ["https://example.org/exercise"],
    }],
    mediaCandidates: [{
      kind: "video",
      title: "Demonstração técnica",
      url: "https://example.org/exercise",
      sourceUrl: "https://example.org/exercise",
    }],
    limitations: [],
  };
  assert.deepEqual(validateResearchAgentOutput(output), []);
  assert.ok(validateResearchAgentOutput({ ...output, extra: true }).length);
  assert.ok(validateResearchAgentOutput({
    ...output,
    mediaCandidates: [{ ...output.mediaCandidates[0], url: "http://example.org/video" }],
  }).length);
});

test("research dossier links claims only to URLs cited by OpenRouter and keeps uncited claims flagged", () => {
  const output: ResearchAgentOutput = {
    summary: "Resumo.",
    claims: [
      {
        topic: "execution",
        statement: "Afirmação com fonte.",
        evidenceSummary: "Trecho relacionado.",
        confidence: "high",
        sourceUrls: ["https://example.org/exercise"],
      },
      {
        topic: "safety",
        statement: "Afirmação sem fonte retornada.",
        evidenceSummary: "Não foi localizada evidência suficiente.",
        confidence: "low",
        sourceUrls: ["https://not-cited.example/exercise"],
      },
    ],
    mediaCandidates: [
      {
        kind: "video",
        title: "Vídeo com URL de recurso separada",
        url: "https://cdn.example.org/demo.mp4",
        sourceUrl: "https://example.org/exercise",
      },
      {
        kind: "image",
        title: "Recurso sem página citada",
        url: "https://cdn.example.org/unverified.jpg",
        sourceUrl: "https://not-cited.example/page",
      },
    ],
    limitations: [],
  };
  const dossier = createExerciseResearchDossier({
    request: { exerciseId: "exercise-1", exerciseName: "Agachamento" },
    output,
    citations: [{
      url: "https://example.org/exercise",
      title: "Fonte institucional",
      excerpt: "Trecho citado.",
    }],
    generation: { model: "deepseek/deepseek-v4.1-flash-1214", promptVersion: "exercise-research-v2", inputTokens: 10, outputTokens: 20, webSearchRequests: 1 },
    id: "dossier-1",
    createdAt: "2026-12-19T12:00:00.000Z",
  });

  assert.equal(dossier.status, "pending-human-review");
  assert.equal(dossier.sources.length, 1);
  assert.equal(dossier.claims[0].evidenceStatus, "linked");
  assert.deepEqual(dossier.claims[0].sourceIds, ["source-1"]);
  assert.equal(dossier.claims[1].evidenceStatus, "insufficient");
  assert.deepEqual(dossier.claims[1].sourceIds, []);
  assert.equal(dossier.mediaCandidates.length, 1);
  assert.equal(dossier.mediaCandidates[0].url, "https://cdn.example.org/demo.mp4");
  assert.equal(dossier.mediaCandidates[0].sourceId, "source-1");
  assert.equal(dossier.mediaCandidates[0].reviewStatus, "pending-human-review");
  assert.ok(dossier.limitations.some((item) => item.includes("não puderam ser vinculadas")));
});

test("owner authorization verifies the token before comparing the configured UID", async () => {
  const verify = async (token: string) => {
    if (token === "valid-owner-token") return { uid: "owner-uid" };
    if (token === "valid-other-token") return { uid: "other-uid" };
    throw new Error("invalid token");
  };

  assert.deepEqual(
    await verifyOwnerAuthorization(null, "owner-uid", verify),
    { ok: false, status: 401, code: "unauthorized" },
  );
  assert.deepEqual(
    await verifyOwnerAuthorization("Bearer invalid", "owner-uid", verify),
    { ok: false, status: 401, code: "unauthorized" },
  );
  assert.deepEqual(
    await verifyOwnerAuthorization("Bearer valid-other-token", "owner-uid", verify),
    { ok: false, status: 403, code: "forbidden" },
  );
  assert.deepEqual(
    await verifyOwnerAuthorization("Bearer valid-owner-token", "owner-uid", verify),
    { ok: true, uid: "owner-uid" },
  );
  assert.deepEqual(
    await verifyOwnerAuthorization("Bearer valid-owner-token", "", verify),
    { ok: false, status: 503, code: "server_not_configured" },
  );
});

test("OpenRouter research request caps search usage and converts returned URL citations into sources", async () => {
  let sentBody: Record<string, unknown> | undefined;
  const output: ResearchAgentOutput = {
    summary: "Resumo pesquisado.",
    claims: [{
      topic: "musculature",
      statement: "O exercício envolve determinados grupos musculares.",
      evidenceSummary: "A fonte descreve os músculos envolvidos.",
      confidence: "medium",
      sourceUrls: ["https://example.org/exercise"],
    }],
    mediaCandidates: [],
    limitations: [],
  };
  const fakeFetch: typeof fetch = async (_input, init) => {
    sentBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return new Response(JSON.stringify({
      status: "completed",
      output: [{
        type: "message",
        content: [{
          type: "output_text",
          text: JSON.stringify(output),
          annotations: [{
            type: "url_citation",
            url: "https://example.org/exercise",
            title: "Fonte pesquisada",
            content: "Trecho da página.",
          }],
        }],
      }],
      usage: {
        input_tokens: 100,
        output_tokens: 200,
        server_tool_use_details: { web_search_requests: 2 },
      },
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };

  const dossier = await runExerciseResearch({
    request: { exerciseId: "exercise-1", exerciseName: "Agachamento" },
    apiKey: "test-key",
    model: "deepseek/deepseek-v4.1-flash-1214",
    fetchImpl: fakeFetch,
    now: () => new Date("2026-12-19T12:00:00.000Z"),
    createId: () => "dossier-test",
  });

  assert.equal(dossier.id, "dossier-test");
  assert.equal(dossier.generation.inputTokens, 100);
  assert.equal(dossier.generation.outputTokens, 200);
  assert.equal(dossier.generation.webSearchRequests, 2);
  assert.equal(dossier.sources[0].url, "https://example.org/exercise");

  const tools = sentBody?.tools as Array<{ type?: string; parameters?: Record<string, unknown> }>;
  assert.equal(tools[0].type, "openrouter:web_search");
  assert.equal(tools[0].parameters?.engine, "exa");
  assert.equal(tools[0].parameters?.max_uses, 3);
  assert.equal(tools[0].parameters?.max_total_results, 10);
  assert.equal(sentBody?.max_tool_calls, 3);
});
