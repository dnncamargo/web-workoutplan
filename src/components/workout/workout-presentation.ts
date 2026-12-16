export type ExerciseMarker = "completed" | "partial";
export type ExerciseMarkerChange = ExerciseMarker | null;

export type ExerciseStepPresentation = {
  id: string;
  name: string;
  instruction?: string;
  prescription?: string;
};

type ExercisePresentationBase = {
  placementId: string;
  name: string;
  relationship?: { baseName: string; variationName?: string };
  preview?: { src: string; alt: string };
  marker?: ExerciseMarker;
};

export type ExercisePresentation = ExercisePresentationBase & (
  | {
      execution: {
        kind: "single";
        instruction?: string;
        prescription?: string;
      };
    }
  | {
      execution: {
        kind: "conjugated";
        steps: readonly [ExerciseStepPresentation, ExerciseStepPresentation, ...ExerciseStepPresentation[]];
      };
    }
);

export type CircuitPresentation = {
  id: string;
  name?: string;
  exercises: readonly ExercisePresentation[];
};

export type WorkoutViewMode = "focus" | "board";

export type WorkoutProgressPresentation = {
  completed: number;
  total: number;
};

export type HistoricalCircuitPresentation = {
  id: string;
  name?: string;
  exercises: readonly ExercisePresentation[];
};

export type HistoricalWorkoutSnapshotPresentation = {
  workoutName: string;
  selectedOn: string;
  circuits: readonly HistoricalCircuitPresentation[];
};
