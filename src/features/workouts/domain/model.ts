import type { Exercise, ExerciseExecutionDefinition, ExerciseId, ExerciseStepId, Id, OwnerId } from "../../exercises/domain/model.ts";

export type WorkoutSheetId = Id<"WorkoutSheetId">;
export type CircuitId = Id<"CircuitId">;
export type PlacementId = Id<"PlacementId">;
export type LoadPrescription = { kind: "fixed"; kg: number } | { kind: "drop-set"; referenceKg: number; techniqueMarker: "drop-set" };
export type ExecutionTarget = { kind: "repetitions"; count: number } | { kind: "failure" } | { kind: "duration"; seconds: number };
export interface SingleExercisePrescription { kind: "single"; sets?: number; load?: LoadPrescription; target?: ExecutionTarget }
export interface ConjugatedStepPrescription { stepId: ExerciseStepId; sets?: number; load?: LoadPrescription; target?: ExecutionTarget }
export interface ConjugatedExercisePrescription { kind: "conjugated"; steps: ConjugatedStepPrescription[] }
export type ExercisePrescription = SingleExercisePrescription | ConjugatedExercisePrescription;
export interface ExercisePlacement { id: PlacementId; exerciseId: ExerciseId; prescription?: ExercisePrescription }
export interface Circuit { id: CircuitId; name?: string; placements: ExercisePlacement[] }
export interface WorkoutSheet { id: WorkoutSheetId; ownerId: OwnerId; name: string; circuits: Circuit[] }

export interface PublicExerciseSummary { id: ExerciseId; name: string; execution: ExerciseExecutionDefinition; baseExercise?: { id: ExerciseId; name: string } }
export interface PublicExercisePlacement { id: PlacementId; exercise: PublicExerciseSummary; prescription?: ExercisePrescription }
export interface PublicCircuitView { id: CircuitId; name?: string; placements: PublicExercisePlacement[] }
export interface PublicWorkoutSheetView { id: WorkoutSheetId; name: string; circuits: PublicCircuitView[] }
export interface ConjugatedExerciseStepSnapshot { id: ExerciseStepId; name: string; instruction?: string }
export type ExerciseExecutionSnapshot = ExerciseExecutionDefinition;
export interface ExerciseDisplaySnapshot {
  selectedExerciseId: ExerciseId; selectedName: string; baseExerciseId: ExerciseId; baseName: string;
  variation?: { id: ExerciseId; name: string }; execution: ExerciseExecutionSnapshot;
}
export interface ExercisePlacementSnapshot { placementId: PlacementId; exercise: ExerciseDisplaySnapshot; prescription?: ExercisePrescription }
export interface CircuitSnapshot { circuitId: CircuitId; name?: string; placements: ExercisePlacementSnapshot[] }
export interface WorkoutSnapshot { workoutSheetId: WorkoutSheetId; workoutName: string; circuits: CircuitSnapshot[] }

export function validatePrescription(value: unknown, exercise: Exercise): string[] {
  const errors: string[] = [];
  if (!isRecord(value) || (value.kind !== "single" && value.kind !== "conjugated")) return ["prescription.kind must be single or conjugated"];
  if (exercise.execution.kind === "single" && value.kind !== "single") errors.push("prescription.kind must match single exercise execution");
  if (exercise.execution.kind === "conjugated" && value.kind !== "conjugated") errors.push("prescription.kind must match conjugated exercise execution");
  if (value.kind === "single") validatePrescriptionFields(value, "prescription", errors);
  else {
    if (!Array.isArray(value.steps)) errors.push("prescription.steps must be an array");
    else {
      const ids = new Set<unknown>();
      value.steps.forEach((step, i) => {
        if (!isRecord(step) || typeof step.stepId !== "string") { errors.push(`prescription.steps[${i}].stepId is required`); return; }
        if (ids.has(step.stepId)) errors.push(`prescription.steps[${i}].stepId must be unique`);
        ids.add(step.stepId);
        if (exercise.execution.kind === "conjugated" && !exercise.execution.steps.some((definition) => definition.id === step.stepId)) errors.push(`prescription.steps[${i}].stepId must reference an exercise step`);
        validatePrescriptionFields(step, `prescription.steps[${i}]`, errors);
      });
    }
  }
  return errors;
}
function validatePrescriptionFields(value: Record<string, unknown>, path: string, errors: string[]): void {
  if (value.sets !== undefined && !positiveInteger(value.sets)) errors.push(`${path}.sets must be a positive integer`);
  if (value.load !== undefined) {
    if (!isRecord(value.load)) errors.push(`${path}.load must be an object`);
    else if (value.load.kind === "fixed") { if (!positiveFinite(value.load.kg)) errors.push(`${path}.load.kg must be finite and positive`); }
    else if (value.load.kind === "drop-set") {
      if (!positiveFinite(value.load.referenceKg)) errors.push(`${path}.load.referenceKg must be finite and positive`);
      if (value.load.techniqueMarker !== "drop-set") errors.push(`${path}.load.techniqueMarker must be drop-set`);
      if (Object.keys(value.load).some((key) => !["kind", "referenceKg", "techniqueMarker"].includes(key))) errors.push(`${path}.load may only contain referenceKg and techniqueMarker for drop-set`);
    } else errors.push(`${path}.load.kind must be fixed or drop-set`);
  }
  if (value.target !== undefined) {
    if (!isRecord(value.target)) errors.push(`${path}.target must be an object`);
    else if (value.target.kind === "repetitions") { if (!positiveInteger(value.target.count)) errors.push(`${path}.target.count must be a positive integer`); }
    else if (value.target.kind === "duration") { if (!positiveInteger(value.target.seconds)) errors.push(`${path}.target.seconds must be a positive integer`); }
    else if (value.target.kind !== "failure") errors.push(`${path}.target.kind is invalid`);
  }
}

export function validateWorkoutSheet(value: unknown, exercises: readonly Exercise[]): string[] {
  if (!isRecord(value)) return ["workoutSheet must be an object"];
  const errors: string[] = [];
  if (typeof value.id !== "string" || !value.id) errors.push("id is required");
  if (typeof value.ownerId !== "string" || !value.ownerId) errors.push("ownerId is required");
  if (typeof value.name !== "string" || !value.name) errors.push("name is required");
  if (!Array.isArray(value.circuits)) return [...errors, "circuits must be an array"];
  const circuitIds = new Set<unknown>(); const placementIds = new Set<unknown>();
  value.circuits.forEach((circuit, ci) => {
    if (!isRecord(circuit)) { errors.push(`circuits[${ci}] must be an object`); return; }
    if (typeof circuit.id !== "string" || !circuit.id) errors.push(`circuits[${ci}].id is required`);
    if (circuitIds.has(circuit.id)) errors.push(`circuits[${ci}].id must be unique`); circuitIds.add(circuit.id);
    if (circuit.name !== undefined && typeof circuit.name !== "string") errors.push(`circuits[${ci}].name must be a string`);
    if (!Array.isArray(circuit.placements)) { errors.push(`circuits[${ci}].placements must be an array`); return; }
    circuit.placements.forEach((placement, pi) => {
      const path = `circuits[${ci}].placements[${pi}]`;
      if (!isRecord(placement)) { errors.push(`${path} must be an object`); return; }
      if (typeof placement.id !== "string" || !placement.id) errors.push(`${path}.id is required`);
      if (placementIds.has(placement.id)) errors.push(`${path}.id must be unique`); placementIds.add(placement.id);
      const exercise = exercises.find((item) => item.id === placement.exerciseId);
      if (!exercise) errors.push(`${path}.exerciseId must reference an existing exercise`);
      else if (placement.prescription !== undefined) errors.push(...validatePrescription(placement.prescription, exercise).map((error) => `${path}.${error}`));
    });
  });
  return errors;
}

export function createWorkoutSnapshot(sheet: WorkoutSheet, exercises: readonly Exercise[]): WorkoutSnapshot {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  return {
    workoutSheetId: sheet.id, workoutName: sheet.name,
    circuits: sheet.circuits.map((circuit) => ({ circuitId: circuit.id, ...(circuit.name === undefined ? {} : { name: circuit.name }), placements: circuit.placements.map((placement) => {
      const selected = byId.get(placement.exerciseId);
      if (!selected) throw new Error(`Exercise ${placement.exerciseId} was not found`);
      const base = selected.relationship.kind === "base" ? selected : byId.get(selected.relationship.baseExerciseId);
      if (!base || base.relationship.kind !== "base") throw new Error(`Base exercise for ${selected.id} was not found`);
      return { placementId: placement.id, exercise: {
        selectedExerciseId: selected.id, selectedName: selected.name, baseExerciseId: base.id, baseName: base.name,
        ...(selected.relationship.kind === "variation" ? { variation: { id: selected.id, name: selected.name } } : {}),
        execution: copy(selected.execution),
      }, ...(placement.prescription === undefined ? {} : { prescription: copy(placement.prescription) }) };
    }) }))
  };
}

export function createPublicWorkoutSheetView(sheet: WorkoutSheet, exercises: readonly Exercise[]): PublicWorkoutSheetView {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  return { id: sheet.id, name: sheet.name, circuits: sheet.circuits.map((circuit) => ({ id: circuit.id, ...(circuit.name === undefined ? {} : { name: circuit.name }), placements: circuit.placements.map((placement) => {
    const exercise = byId.get(placement.exerciseId);
    if (!exercise) throw new Error(`Exercise ${placement.exerciseId} was not found`);
    const base = exercise.relationship.kind === "variation" ? byId.get(exercise.relationship.baseExerciseId) : undefined;
    return { id: placement.id, exercise: { id: exercise.id, name: exercise.name, execution: copy(exercise.execution), ...(base ? { baseExercise: { id: base.id, name: base.name } } : {}) }, ...(placement.prescription === undefined ? {} : { prescription: copy(placement.prescription) }) };
  }) })) };
}

export function validateWorkoutSnapshot(value: unknown): string[] {
  if (!isRecord(value) || !Array.isArray(value.circuits)) return ["snapshot must include circuits"];
  const errors: string[] = []; const circuitIds = new Set<unknown>(); const placementIds = new Set<unknown>();
  value.circuits.forEach((circuit, ci) => {
    if (!isRecord(circuit) || typeof circuit.circuitId !== "string" || !Array.isArray(circuit.placements)) { errors.push(`circuits[${ci}] is invalid`); return; }
    if (circuitIds.has(circuit.circuitId)) errors.push(`circuits[${ci}].circuitId must be unique`); circuitIds.add(circuit.circuitId);
    circuit.placements.forEach((placement, pi) => {
      if (!isRecord(placement) || typeof placement.placementId !== "string" || !isRecord(placement.exercise)) { errors.push(`circuits[${ci}].placements[${pi}] is invalid`); return; }
      if (placementIds.has(placement.placementId)) errors.push(`circuits[${ci}].placements[${pi}].placementId must be unique`); placementIds.add(placement.placementId);
      const e = placement.exercise;
      if (typeof e.selectedExerciseId !== "string" || typeof e.baseExerciseId !== "string" || typeof e.selectedName !== "string" || typeof e.baseName !== "string") errors.push(`circuits[${ci}].placements[${pi}].exercise identity is invalid`);
      if (e.variation !== undefined && (!isRecord(e.variation) || e.variation.id !== e.selectedExerciseId || e.selectedExerciseId === e.baseExerciseId)) errors.push(`circuits[${ci}].placements[${pi}].exercise variation relationship is invalid`);
      if (!isRecord(e.execution) || (e.execution.kind !== "single" && (e.execution.kind !== "conjugated" || !Array.isArray(e.execution.steps) || e.execution.steps.length < 2))) errors.push(`circuits[${ci}].placements[${pi}].exercise.execution is invalid`);
    });
  });
  return errors;
}
export function validatePublicWorkoutSheetView(value: unknown): string[] {
  if (!isRecord(value)) return ["publicWorkoutSheetView must be an object"];
  const errors: string[] = [];
  for (const key of Object.keys(value)) if (!["id", "name", "circuits"].includes(key)) errors.push(`${key} is not part of the public workout view`);
  if (typeof value.id !== "string" || !value.id) errors.push("id is required");
  if (typeof value.name !== "string" || !value.name) errors.push("name is required");
  if (!Array.isArray(value.circuits)) { errors.push("circuits must be an array"); return errors; }
  const circuitIds = new Set<string>(); const placementIds = new Set<string>();
  value.circuits.forEach((circuit, ci) => {
    if (!isRecord(circuit)) { errors.push(`circuits[${ci}] must be an object`); return; }
    for (const key of Object.keys(circuit)) if (!["id", "name", "placements"].includes(key)) errors.push(`circuits[${ci}].${key} is not public data`);
    if (typeof circuit.id !== "string" || !circuit.id || circuitIds.has(circuit.id)) errors.push(`circuits[${ci}].id is invalid or repeated`);
    circuitIds.add(String(circuit.id));
    if (!Array.isArray(circuit.placements)) { errors.push(`circuits[${ci}].placements must be an array`); return; }
    circuit.placements.forEach((placement, pi) => {
      const path = `circuits[${ci}].placements[${pi}]`;
      if (!isRecord(placement)) { errors.push(`${path} must be an object`); return; }
      for (const key of Object.keys(placement)) if (!["id", "exercise", "prescription"].includes(key)) errors.push(`${path}.${key} is not public data`);
      if (typeof placement.id !== "string" || !placement.id || placementIds.has(placement.id)) errors.push(`${path}.id is invalid or repeated`);
      placementIds.add(String(placement.id));
      if (!isRecord(placement.exercise) || typeof placement.exercise.id !== "string" || typeof placement.exercise.name !== "string") errors.push(`${path}.exercise identity is invalid`);
      else {
        for (const key of Object.keys(placement.exercise)) if (!["id", "name", "execution", "baseExercise"].includes(key)) errors.push(`${path}.exercise.${key} is not public data`);
        if (!isRecord(placement.exercise.execution) || (placement.exercise.execution.kind !== "single" && (placement.exercise.execution.kind !== "conjugated" || !Array.isArray(placement.exercise.execution.steps) || placement.exercise.execution.steps.length < 2))) errors.push(`${path}.exercise.execution is invalid`);
        if (placement.exercise.baseExercise !== undefined && (!isRecord(placement.exercise.baseExercise) || typeof placement.exercise.baseExercise.id !== "string" || typeof placement.exercise.baseExercise.name !== "string")) errors.push(`${path}.exercise.baseExercise is invalid`);
      }
    });
  });
  return errors;
}
export function snapshotPlacementIds(snapshot: WorkoutSnapshot): Set<PlacementId> { return new Set(snapshot.circuits.flatMap((circuit) => circuit.placements.map((placement) => placement.placementId))); }
function copy<T>(value: T): T { return structuredClone(value); }
function positiveInteger(value: unknown): boolean { return typeof value === "number" && Number.isInteger(value) && value > 0; }
function positiveFinite(value: unknown): boolean { return typeof value === "number" && Number.isFinite(value) && value > 0; }
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
