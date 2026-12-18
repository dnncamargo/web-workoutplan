import assert from "node:assert/strict";
import test from "node:test";
import { validateExercise, validateExerciseCollection, type Exercise } from "../src/features/exercises/domain/model.ts";
import { createPublicWorkoutSheetView, createWorkoutSnapshot, validatePrescription, validatePublicWorkoutSheetView, validateWorkoutSheet, type WorkoutSheet } from "../src/features/workouts/domain/model.ts";
import { addCivilDays, completeManually, parseCivilDate, parseISOInstant, reconcileAutomaticCompletion, selectWorkout, setExerciseMarker, validateOccurrence } from "../src/features/occurrences/domain/model.ts";

const base: Exercise = { id: "base" as Exercise["id"], name: "Squat", relationship: { kind: "base" }, execution: { kind: "single" } };
const variation: Exercise = { id: "variation" as Exercise["id"], name: "Goblet squat", relationship: { kind: "variation", baseExerciseId: base.id }, execution: { kind: "single" } };
const conjugated: Exercise = {
  id: "conjugated" as Exercise["id"], name: "Press conjugado", relationship: { kind: "base" },
  execution: { kind: "conjugated", steps: [{ id: "step-a" as Exercise["execution"] extends { kind: "conjugated"; steps: (infer S)[] } ? S extends { id: infer I } ? I : never : never, name: "Barra" }, { id: "step-b" as never, name: "Halteres", instruction: "Alternar" }] },
};
const sheet: WorkoutSheet = {
  id: "sheet" as WorkoutSheet["id"], ownerId: "owner" as WorkoutSheet["ownerId"], name: "A",
  circuits: [{ id: "circuit" as WorkoutSheet["circuits"][number]["id"], placements: [
    { id: "p1" as WorkoutSheet["circuits"][number]["placements"][number]["id"], exerciseId: base.id, prescription: { kind: "single", sets: 3, target: { kind: "repetitions", count: 8 } } },
    { id: "p2" as WorkoutSheet["circuits"][number]["placements"][number]["id"], exerciseId: variation.id },
    { id: "p3" as WorkoutSheet["circuits"][number]["placements"][number]["id"], exerciseId: conjugated.id, prescription: { kind: "conjugated", steps: [{ stepId: "step-a" as never, load: { kind: "drop-set", referenceKg: 20, techniqueMarker: "drop-set" } }] } },
  ] }],
};
const exercises = [base, variation, conjugated];
const snapshot = createWorkoutSnapshot(sheet, exercises);
const activeInput = {
  ownerId: "owner" as typeof sheet.ownerId, workoutSheetId: sheet.id, occurrenceId: "occ-1" as never,
  selectedOn: parseCivilDate("2024-02-28")!, selectedAt: parseISOInstant("2024-02-28T23:00:00Z")!, snapshot,
};

test("exercise validation covers simple, conjugated, relationships, anatomy and optional biomechanics", () => {
  assert.deepEqual(validateExercise(base), []);
  assert.deepEqual(validateExercise(conjugated), []);
  assert.ok(validateExercise({ ...conjugated, execution: { kind: "conjugated", steps: [conjugated.execution.kind === "conjugated" ? conjugated.execution.steps[0] : null] } }).some((error) => error.includes("at least two")));
  assert.ok(validateExercise({ ...variation, relationship: { kind: "variation", baseExerciseId: variation.id } }, [variation]).some((error) => error.includes("itself")));
  assert.deepEqual(validateExerciseCollection([base, variation, conjugated]), []);
  const anatomy: Exercise = { ...base, anatomy: { muscleGroups: [{ kind: "muscle-group", source: "custom", ownerId: "owner" as never, id: "g", name: "Legs" }], muscles: [{ muscle: { kind: "specific-muscle", source: "catalog", id: "quad", name: "Quadriceps" }, role: "primary" }], }, biomechanics: [{ attribute: "tempo", value: "controlled" }] };
  assert.deepEqual(validateExercise(anatomy), []);
  assert.ok(validateExercise({ ...anatomy, anatomy: { muscles: [{ muscle: anatomy.anatomy!.muscles![0].muscle, role: "major" }] } }).some((error) => error.includes("role")));
});

test("prescription and workout validation enforce execution references and positive numeric values", () => {
  assert.deepEqual(validatePrescription(sheet.circuits[0].placements[0].prescription, base), []);
  assert.deepEqual(validatePrescription(sheet.circuits[0].placements[2].prescription, conjugated), []);
  assert.ok(validatePrescription({ kind: "single", sets: 1.5, load: { kind: "fixed", kg: Infinity }, target: { kind: "duration", seconds: 0 } }, base).length >= 3);
  assert.ok(validatePrescription({ kind: "conjugated", steps: [{ stepId: "missing" }] }, conjugated).some((error) => error.includes("reference")));
  assert.ok(validatePrescription({ kind: "conjugated", steps: [{ stepId: "step-a" }, { stepId: "step-a" }] }, conjugated).some((error) => error.includes("unique")));
  assert.deepEqual(validateWorkoutSheet(sheet, exercises), []);
  assert.ok(validateWorkoutSheet({ ...sheet, ownerId: undefined }, exercises).some((error) => error.includes("ownerId")));
});

test("snapshot copies historical data and public projection excludes private fields", () => {
  const captured = createWorkoutSnapshot(sheet, exercises);
  const originalName = base.name;
  (base as { name: string }).name = "Changed";
  assert.equal(captured.circuits[0].placements[0].exercise.baseName, originalName);
  assert.equal(captured.circuits[0].placements[2].exercise.execution.kind, "conjugated");
  if (captured.circuits[0].placements[2].exercise.execution.kind === "conjugated") assert.equal(captured.circuits[0].placements[2].exercise.execution.steps[1].instruction, "Alternar");
  const view = createPublicWorkoutSheetView(sheet, exercises);
  assert.deepEqual(validatePublicWorkoutSheetView(view), []);
  assert.ok(validatePublicWorkoutSheetView({ ...view, ownerId: "private" }).some((error) => error.includes("ownerId")));
  assert.equal("ownerId" in view, false);
  assert.equal("exerciseMarkers" in view, false);
  assert.equal(view.circuits[0].placements[1].exercise.baseExercise?.name, "Changed");
  (base as { name: string }).name = originalName;
});

test("civil dates, selection, completion, marker corrections and reconciliation obey transitions", () => {
  assert.equal(parseCivilDate("2023-02-29"), null);
  assert.equal(parseCivilDate("2024-02-29"), "2024-02-29");
  assert.equal(addCivilDays(parseCivilDate("2024-02-29")!, 1), "2024-03-01");
  assert.equal(addCivilDays(parseCivilDate("2024-12-31")!, 1), "2025-01-01");
  assert.equal(parseISOInstant("2024-01-01T00:00:00-05:00"), null);
  const created = selectWorkout(activeInput);
  assert.equal(created.kind, "created");
  const marked = setExerciseMarker(created.active, sheet.circuits[0].placements[0].id, "partial");
  const reopened = selectWorkout({ ...activeInput, active: marked, occurrenceId: "other" as never, selectedOn: parseCivilDate("2024-03-01")! });
  assert.equal(reopened.kind, "reused");
  assert.equal(reopened.active.id, created.active.id);
  assert.equal(reopened.active.selectedOn, created.active.selectedOn);
  assert.equal(reopened.active.exerciseMarkers["p1" as never], "partial");
  const nextInput = { ...activeInput, workoutSheetId: "another" as never, occurrenceId: "occ-2" as never };
  assert.equal(selectWorkout({ ...nextInput, active: marked }).kind, "confirmation-required");
  const replaced = selectWorkout({ ...nextInput, active: marked, confirmReplacement: true });
  assert.equal(replaced.kind, "replaced");
  if (replaced.kind === "replaced") assert.equal(replaced.previous?.state, "replaced");
  assert.throws(() => setExerciseMarker({ ...created.active, state: "replaced" }, "p1" as never, "completed"));
  const manual = completeManually(marked, parseCivilDate("2024-02-29")!);
  assert.equal(manual.state, "completed");
  const corrected = setExerciseMarker(manual, "p1" as never, "completed");
  assert.equal(corrected.state, "completed");
  if (corrected.state === "completed") assert.equal(corrected.completedOn, manual.completedOn);
  const auto = reconcileAutomaticCompletion(created.active, parseCivilDate("2024-03-03")!);
  assert.equal(auto.state, "completed");
  if (auto.state === "completed") assert.equal(auto.completedOn, "2024-02-29");
  assert.equal(reconcileAutomaticCompletion(auto, parseCivilDate("2024-03-04")!), auto);
  assert.deepEqual(validateOccurrence(created.active), []);
});
