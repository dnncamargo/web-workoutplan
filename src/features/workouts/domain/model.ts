import { validateExerciseCollection, type Exercise, type ExerciseExecutionDefinition, type ExerciseId, type ExercisePrimaryClassification, type ExerciseStepId, type Id, type OwnerId } from "../../exercises/domain/model.ts";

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

const workoutSheetNameCollator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

export function sortWorkoutSheetsByName<T extends Pick<WorkoutSheet, "name">>(sheets: readonly T[]): T[] {
  return [...sheets].sort((left, right) => workoutSheetNameCollator.compare(left.name, right.name));
}

export interface PublicExerciseSummary { id: ExerciseId; name: string; execution: ExerciseExecutionDefinition }
export interface PublicExercisePlacement { id: PlacementId; exercise: PublicExerciseSummary; prescription?: ExercisePrescription }
export interface PublicCircuitView { id: CircuitId; name?: string; placements: PublicExercisePlacement[] }
export interface PublicWorkoutSheetView { id: WorkoutSheetId; name: string; circuits: PublicCircuitView[] }
export interface ConjugatedExerciseStepSnapshot { id: ExerciseStepId; name: string; instruction?: string }
export type ExerciseExecutionSnapshot = ExerciseExecutionDefinition;
export interface ExerciseDisplaySnapshot {
  selectedExerciseId: ExerciseId;
  selectedName: string;
  /** Captured for new snapshots; absent only in older records or legacy unclassified exercises. */
  primaryClassification?: ExercisePrimaryClassification;
  execution: ExerciseExecutionSnapshot;
  /** Legacy fields accepted only when reading historical snapshots created before base/variation was removed. */
  baseExerciseId?: ExerciseId;
  baseName?: string;
  variation?: { id: ExerciseId; name: string };
}
export interface ExercisePlacementSnapshot { placementId: PlacementId; exercise: ExerciseDisplaySnapshot; prescription?: ExercisePrescription }
export interface CircuitSnapshot { circuitId: CircuitId; name?: string; placements: ExercisePlacementSnapshot[] }
export interface WorkoutSnapshot { workoutSheetId: WorkoutSheetId; workoutName: string; circuits: CircuitSnapshot[] }

export function validatePrescription(value: unknown, exercise: Exercise): string[] {
  return validatePrescriptionForExecution(value, exercise.execution);
}
function validatePrescriptionForExecution(value: unknown, execution: ExerciseExecutionDefinition): string[] {
  const errors: string[] = [];
  const executionErrors = validateExecution(execution);
  if (executionErrors.length > 0) return [`execution is invalid: ${executionErrors.join(", ")}`];
  if (!isRecord(value) || (value.kind !== "single" && value.kind !== "conjugated")) return ["prescription.kind must be single or conjugated"];
  if (execution.kind === "single" && value.kind !== "single") errors.push("prescription.kind must match single exercise execution");
  if (execution.kind === "conjugated" && value.kind !== "conjugated") errors.push("prescription.kind must match conjugated exercise execution");
  if (value.kind === "single") {
    onlyKeys(value, ["kind", "sets", "load", "target"], "prescription", errors);
    validatePrescriptionFields(value, "prescription", errors);
  }
  else {
    onlyKeys(value, ["kind", "steps"], "prescription", errors);
    if (!Array.isArray(value.steps)) errors.push("prescription.steps must be an array");
    else {
      const ids = new Set<unknown>();
      value.steps.forEach((step, i) => {
        if (!isRecord(step) || typeof step.stepId !== "string") { errors.push(`prescription.steps[${i}].stepId is required`); return; }
        onlyKeys(step, ["stepId", "sets", "load", "target"], `prescription.steps[${i}]`, errors);
        if (ids.has(step.stepId)) errors.push(`prescription.steps[${i}].stepId must be unique`);
        ids.add(step.stepId);
        if (execution.kind === "conjugated" && !execution.steps.some((definition) => definition.id === step.stepId)) errors.push(`prescription.steps[${i}].stepId must reference an exercise step`);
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
    else if (value.load.kind === "fixed") { onlyKeys(value.load, ["kind", "kg"], `${path}.load`, errors); if (!positiveFinite(value.load.kg)) errors.push(`${path}.load.kg must be finite and positive`); }
    else if (value.load.kind === "drop-set") {
      onlyKeys(value.load, ["kind", "referenceKg", "techniqueMarker"], `${path}.load`, errors);
      if (!positiveFinite(value.load.referenceKg)) errors.push(`${path}.load.referenceKg must be finite and positive`);
      if (value.load.techniqueMarker !== "drop-set") errors.push(`${path}.load.techniqueMarker must be drop-set`);
    } else errors.push(`${path}.load.kind must be fixed or drop-set`);
  }
  if (value.target !== undefined) {
    if (!isRecord(value.target)) errors.push(`${path}.target must be an object`);
    else if (value.target.kind === "repetitions") { onlyKeys(value.target, ["kind", "count"], `${path}.target`, errors); if (!positiveInteger(value.target.count)) errors.push(`${path}.target.count must be a positive integer`); }
    else if (value.target.kind === "duration") { onlyKeys(value.target, ["kind", "seconds"], `${path}.target`, errors); if (!positiveInteger(value.target.seconds)) errors.push(`${path}.target.seconds must be a positive integer`); }
    else if (value.target.kind === "failure") onlyKeys(value.target, ["kind"], `${path}.target`, errors);
    else errors.push(`${path}.target.kind is invalid`);
  }
}

export function validateWorkoutSheet(value: unknown, exercises: readonly Exercise[]): string[] {
  if (!isRecord(value)) return ["workoutSheet must be an object"];
  const errors: string[] = [];
  onlyKeys(value, ["id", "ownerId", "name", "circuits"], "workoutSheet", errors);
  const collectionErrors = validateExerciseCollection(exercises);
  errors.push(...collectionErrors.map((error) => `exercises.${error}`));
  if (typeof value.id !== "string" || !value.id) errors.push("id is required");
  if (typeof value.ownerId !== "string" || !value.ownerId) errors.push("ownerId is required");
  if (typeof value.name !== "string" || !value.name) errors.push("name is required");
  if (!Array.isArray(value.circuits)) return [...errors, "circuits must be an array"];
  const circuitIds = new Set<unknown>(); const placementIds = new Set<unknown>();
  value.circuits.forEach((circuit, ci) => {
    if (!isRecord(circuit)) { errors.push(`circuits[${ci}] must be an object`); return; }
    onlyKeys(circuit, ["id", "name", "placements"], `circuits[${ci}]`, errors);
    if (typeof circuit.id !== "string" || !circuit.id) errors.push(`circuits[${ci}].id is required`);
    if (circuitIds.has(circuit.id)) errors.push(`circuits[${ci}].id must be unique`); circuitIds.add(circuit.id);
    if (circuit.name !== undefined && typeof circuit.name !== "string") errors.push(`circuits[${ci}].name must be a string`);
    if (!Array.isArray(circuit.placements)) { errors.push(`circuits[${ci}].placements must be an array`); return; }
    circuit.placements.forEach((placement, pi) => {
      const path = `circuits[${ci}].placements[${pi}]`;
      if (!isRecord(placement)) { errors.push(`${path} must be an object`); return; }
      onlyKeys(placement, ["id", "exerciseId", "prescription"], path, errors);
      if (typeof placement.id !== "string" || !placement.id) errors.push(`${path}.id is required`);
      if (placementIds.has(placement.id)) errors.push(`${path}.id must be unique`); placementIds.add(placement.id);
      const exercise = exercises.find((item) => item.id === placement.exerciseId);
      if (!exercise || validateExerciseCollection(exercises).length > 0) errors.push(`${path}.exerciseId must reference a valid exercise`);
      else if (placement.prescription !== undefined) errors.push(...validatePrescription(placement.prescription, exercise).map((error) => `${path}.${error}`));
    });
  });
  return errors;
}

export function createWorkoutSnapshot(sheet: WorkoutSheet, exercises: readonly Exercise[]): WorkoutSnapshot {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  return {
    workoutSheetId: sheet.id,
    workoutName: sheet.name,
    circuits: sheet.circuits.map((circuit) => ({
      circuitId: circuit.id,
      ...(circuit.name === undefined ? {} : { name: circuit.name }),
      // Circuit and placement arrays are copied in their existing user-defined order.
      placements: circuit.placements.map((placement) => {
        const selected = byId.get(placement.exerciseId);
        if (!selected) throw new Error(`Exercise ${placement.exerciseId} was not found`);
        return {
          placementId: placement.id,
          exercise: {
            selectedExerciseId: selected.id,
            selectedName: selected.name,
            ...(selected.primaryClassification ? { primaryClassification: copy(selected.primaryClassification) } : {}),
            execution: copy(selected.execution),
          },
          ...(placement.prescription === undefined ? {} : { prescription: copy(placement.prescription) }),
        };
      }),
    })),
  };
}

export function createPublicWorkoutSheetView(sheet: WorkoutSheet, exercises: readonly Exercise[]): PublicWorkoutSheetView {
  const errors = validateWorkoutSheet(sheet, exercises);
  if (errors.length > 0) throw new Error(`Cannot project invalid workout sheet: ${errors.join("; ")}`);
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  return {
    id: sheet.id,
    name: sheet.name,
    circuits: sheet.circuits.map((circuit) => ({
      id: circuit.id,
      ...(circuit.name === undefined ? {} : { name: circuit.name }),
      placements: circuit.placements.map((placement) => {
        const exercise = byId.get(placement.exerciseId);
        if (!exercise) throw new Error(`Exercise ${placement.exerciseId} was not found`);
        return {
          id: placement.id,
          exercise: { id: exercise.id, name: exercise.name, execution: publicExecution(exercise.execution) },
          ...(placement.prescription === undefined ? {} : { prescription: publicPrescription(placement.prescription) }),
        };
      }),
    })),
  };
}

export function validateWorkoutSnapshot(value: unknown): string[] {
  if (!isRecord(value)) return ["snapshot must be an object"];
  const errors: string[] = [];
  onlyKeys(value, ["workoutSheetId", "workoutName", "circuits"], "snapshot", errors);
  if (typeof value.workoutSheetId !== "string" || !value.workoutSheetId) errors.push("workoutSheetId is required");
  if (typeof value.workoutName !== "string" || !value.workoutName) errors.push("workoutName is required");
  if (!Array.isArray(value.circuits)) return [...errors, "circuits must be an array"];
  const circuitIds = new Set<unknown>();
  const placementIds = new Set<unknown>();
  value.circuits.forEach((circuit, ci) => {
    if (!isRecord(circuit) || typeof circuit.circuitId !== "string" || !Array.isArray(circuit.placements)) {
      errors.push(`circuits[${ci}] is invalid`);
      return;
    }
    onlyKeys(circuit, ["circuitId", "name", "placements"], `circuits[${ci}]`, errors);
    if (circuit.name !== undefined && typeof circuit.name !== "string") errors.push(`circuits[${ci}].name must be a string`);
    if (circuitIds.has(circuit.circuitId)) errors.push(`circuits[${ci}].circuitId must be unique`);
    circuitIds.add(circuit.circuitId);
    circuit.placements.forEach((placement, pi) => {
      if (!isRecord(placement) || typeof placement.placementId !== "string" || !isRecord(placement.exercise)) {
        errors.push(`circuits[${ci}].placements[${pi}] is invalid`);
        return;
      }
      const path = `circuits[${ci}].placements[${pi}]`;
      onlyKeys(placement, ["placementId", "exercise", "prescription"], path, errors);
      if (placementIds.has(placement.placementId)) errors.push(`${path}.placementId must be unique`);
      placementIds.add(placement.placementId);
      const exercise = placement.exercise;
      // Legacy base/variation fields remain optional for snapshots already stored in history.
      onlyKeys(exercise, ["selectedExerciseId", "selectedName", "primaryClassification", "execution", "baseExerciseId", "baseName", "variation"], `${path}.exercise`, errors);
      if (typeof exercise.selectedExerciseId !== "string" || !exercise.selectedExerciseId ||
          typeof exercise.selectedName !== "string" || !exercise.selectedName) {
        errors.push(`${path}.exercise identity is invalid`);
      }
      if (exercise.primaryClassification !== undefined) {
         validateSnapshotPrimaryClassification(exercise.primaryClassification, `${path}.exercise.primaryClassification`, errors);
       }
       const hasLegacyBaseId = exercise.baseExerciseId !== undefined;
      const hasLegacyBaseName = exercise.baseName !== undefined;
      if (hasLegacyBaseId !== hasLegacyBaseName) errors.push(`${path}.exercise legacy base identity is incomplete`);
      if (hasLegacyBaseId && (typeof exercise.baseExerciseId !== "string" || !exercise.baseExerciseId ||
          typeof exercise.baseName !== "string" || !exercise.baseName)) {
        errors.push(`${path}.exercise legacy base identity is invalid`);
      }
      if (exercise.variation !== undefined) {
        if (!isRecord(exercise.variation) ||
            Object.keys(exercise.variation).some((key) => !["id", "name"].includes(key)) ||
            exercise.variation.id !== exercise.selectedExerciseId ||
            exercise.variation.name !== exercise.selectedName ||
            exercise.selectedExerciseId === exercise.baseExerciseId) {
          errors.push(`${path}.exercise legacy variation relationship is invalid`);
        }
      } else if (hasLegacyBaseId && (exercise.selectedExerciseId !== exercise.baseExerciseId ||
          exercise.selectedName !== exercise.baseName)) {
        errors.push(`${path}.exercise legacy base identity is inconsistent`);
      }
      const executionErrors = validateExecution(exercise.execution);
      errors.push(...executionErrors.map((error) => `${path}.exercise.execution.${error}`));
      if (placement.prescription !== undefined && executionErrors.length === 0) {
        errors.push(...validatePrescriptionForExecution(placement.prescription, exercise.execution as ExerciseExecutionDefinition)
          .map((error) => `${path}.${error}`));
      }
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
        for (const key of Object.keys(placement.exercise)) if (!["id", "name", "execution"].includes(key)) errors.push(`${path}.exercise.${key} is not public data`);
        const executionErrors = validateExecution(placement.exercise.execution);
        errors.push(...executionErrors.map((error) => `${path}.exercise.execution.${error}`));
        const executionValid = executionErrors.length === 0;
        if (placement.prescription !== undefined && executionValid) {
          const summary = { id: placement.exercise.id, name: placement.exercise.name, execution: placement.exercise.execution };
          errors.push(...validatePrescription(placement.prescription, summary as Exercise).map((error) => `${path}.${error}`));
        }
      }
    });
  });
  return errors;
}
export function snapshotPlacementIds(snapshot: WorkoutSnapshot): Set<PlacementId> { return new Set(snapshot.circuits.flatMap((circuit) => circuit.placements.map((placement) => placement.placementId))); }
function validateExecution(value: unknown): string[] {
  const errors: string[] = [];
  if (!isRecord(value) || (value.kind !== "single" && value.kind !== "conjugated")) return ["kind must be single or conjugated"];
  if (value.kind === "single") { onlyKeys(value, ["kind"], "execution", errors); return errors; }
  onlyKeys(value, ["kind", "steps"], "execution", errors);
  if (!Array.isArray(value.steps) || value.steps.length < 2) return [...errors, "steps must contain at least two steps"];
  const ids = new Set<unknown>();
  value.steps.forEach((step, index) => {
    if (!isRecord(step)) { errors.push(`steps[${index}] must be an object`); return; }
    onlyKeys(step, ["id", "name", "instruction"], `steps[${index}]`, errors);
    if (typeof step.id !== "string" || !step.id || ids.has(step.id)) errors.push(`steps[${index}].id is invalid or repeated`);
    ids.add(step.id);
    if (typeof step.name !== "string" || !step.name) errors.push(`steps[${index}].name is required`);
    if (step.instruction !== undefined && typeof step.instruction !== "string") errors.push(`steps[${index}].instruction must be a string`);
  });
  return errors;
}
function publicExecution(execution: ExerciseExecutionDefinition): ExerciseExecutionDefinition {
  return execution.kind === "single" ? { kind: "single" } : { kind: "conjugated", steps: execution.steps.map(({ id, name, instruction }) => ({ id, name, ...(instruction === undefined ? {} : { instruction }) })) };
}
function publicPrescription(prescription: ExercisePrescription): ExercisePrescription {
  const load = (value: LoadPrescription): LoadPrescription => value.kind === "fixed"
    ? { kind: "fixed", kg: value.kg }
    : { kind: "drop-set", referenceKg: value.referenceKg, techniqueMarker: "drop-set" };
  if (prescription.kind === "single") return {
    kind: "single",
    ...(prescription.sets === undefined ? {} : { sets: prescription.sets }),
    ...(prescription.load ? { load: load(prescription.load) } : {}),
    ...(prescription.target ? { target: publicTarget(prescription.target) } : {}),
  };
  return {
    kind: "conjugated",
    steps: prescription.steps.map((step) => ({
      stepId: step.stepId,
      ...(step.sets === undefined ? {} : { sets: step.sets }),
      ...(step.load ? { load: load(step.load) } : {}),
      ...(step.target ? { target: publicTarget(step.target) } : {}),
    })),
  };
}
function publicTarget(target: ExecutionTarget): ExecutionTarget {
  if (target.kind === "repetitions") return { kind: "repetitions", count: target.count };
  if (target.kind === "duration") return { kind: "duration", seconds: target.seconds };
  return { kind: "failure" };
}
function validateSnapshotPrimaryClassification(value: unknown, path: string, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  onlyKeys(value, ["kind", "name"], path, errors);
  if (value.kind !== "muscle-group" && value.kind !== "specific-muscle") {
    errors.push(`${path}.kind is invalid`);
  }
  if (typeof value.name !== "string" || value.name.trim().length === 0) {
    errors.push(`${path}.name must be a non-empty string`);
  }
}
function copy<T>(value: T): T { return structuredClone(value); }
function positiveInteger(value: unknown): boolean { return typeof value === "number" && Number.isInteger(value) && value > 0; }
function positiveFinite(value: unknown): boolean { return typeof value === "number" && Number.isFinite(value) && value > 0; }
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
function onlyKeys(value: Record<string, unknown>, allowed: string[], path: string, errors: string[]): void { for (const key of Object.keys(value)) if (!allowed.includes(key)) errors.push(`${path}.${key} is not allowed`); }
