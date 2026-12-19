import type { HistoricalRecord, TrainingOccurrence, CompletionSource } from "../../features/occurrences/domain/model.ts";
import type { ExercisePrescription, WorkoutSnapshot } from "../../features/workouts/domain/model.ts";

export type ExerciseMarker = "completed" | "partial";
export type ExerciseMarkerChange = ExerciseMarker | null;
export type ExerciseStepPresentation = { id: string; name: string; instruction?: string; prescription?: string };
type ExercisePresentationBase = {
  placementId: string;
  exerciseId: string;
  name: string;
  relationship?: { baseExerciseId: string; baseName: string; variationId?: string; variationName?: string };
  preview?: { src: string; alt: string };
  marker?: ExerciseMarker;
};
export type ExercisePresentation = ExercisePresentationBase &
  (
    | { execution: { kind: "single"; instruction?: string; prescription?: string } }
    | { execution: { kind: "conjugated"; steps: readonly [ExerciseStepPresentation, ExerciseStepPresentation, ...ExerciseStepPresentation[]] } }
  );
export type CircuitPresentation = { id: string; name?: string; exercises: readonly ExercisePresentation[] };
export type WorkoutViewMode = "focus" | "board";
export type WorkoutProgressPresentation = { completed: number; total: number };
export type HistoricalCircuitPresentation = { id: string; name?: string; exercises: readonly ExercisePresentation[] };
export type HistoricalWorkoutSnapshotPresentation =
  WorkoutSnapshotPresentation & {
    selectedOn: string;
    completedOn: string;
    completionSource: CompletionSource;
  };
export type WorkoutSnapshotPresentation = {
  workoutName: string;
  circuits: readonly CircuitPresentation[];
};

export function formatPrescription(prescription: ExercisePrescription | undefined, stepId?: string): string | undefined {
  if (!prescription) return undefined;
  const fields = prescription.kind === "single" ? prescription : prescription.steps.find((step) => step.stepId === stepId);
  if (!fields) return undefined;
  const parts: string[] = [];
  if (fields.sets) parts.push(`${fields.sets} séries`);
  if (fields.load) parts.push(`${fields.load.kind === "fixed" ? fields.load.kg : fields.load.referenceKg} kg${fields.load.kind === "drop-set" ? " (drop set)" : ""}`);
  if (fields.target?.kind === "repetitions") parts.push(`${fields.target.count} repetições`);
  else if (fields.target?.kind === "duration") parts.push(`${fields.target.seconds} s`);
  else if (fields.target?.kind === "failure") parts.push("Até a falha");
  return parts.length ? parts.join(" · ") : undefined;
}

export function snapshotToPresentation(snapshot: WorkoutSnapshot, occurrence?: Pick<TrainingOccurrence, "exerciseMarkers">): WorkoutSnapshotPresentation {
  return {
    workoutName: snapshot.workoutName,
    circuits: snapshot.circuits.map((circuit) => ({
      id: circuit.circuitId,
      ...(circuit.name === undefined ? {} : { name: circuit.name }),
      exercises: circuit.placements.map((placement) => {
        const exercise = placement.exercise;
        const common = {
          placementId: placement.placementId,
          exerciseId: exercise.selectedExerciseId,
          name: exercise.selectedName,
          relationship: exercise.variation
            ? { baseExerciseId: exercise.baseExerciseId, baseName: exercise.baseName, variationId: exercise.variation.id, variationName: exercise.variation.name }
            : { baseExerciseId: exercise.baseExerciseId, baseName: exercise.baseName },
          ...(occurrence?.exerciseMarkers[placement.placementId] ? { marker: occurrence.exerciseMarkers[placement.placementId] } : {}),
        };
        if (exercise.execution.kind === "single") return { ...common, execution: { kind: "single" as const, prescription: formatPrescription(placement.prescription), instruction: undefined } };
        const steps = exercise.execution.steps.map((step) => ({
          id: step.id,
          name: step.name,
          ...(step.instruction === undefined ? {} : { instruction: step.instruction }),
          ...(formatPrescription(placement.prescription, step.id) ? { prescription: formatPrescription(placement.prescription, step.id) } : {}),
        }));
        return { ...common, execution: { kind: "conjugated" as const, steps: steps as [(typeof steps)[number], (typeof steps)[number], ...(typeof steps)[number][]] } };
      }),
    })),
  };
}

export function occurrenceToHistoryPresentation(record: HistoricalRecord): HistoricalWorkoutSnapshotPresentation {
  return {
    ...snapshotToPresentation(record.snapshot, record),
    selectedOn: record.selectedOn,
    completedOn: record.completedOn,
    completionSource: record.completionSource,
  };
}
