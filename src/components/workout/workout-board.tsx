"use client";

import { ExerciseCard } from "./exercise-card";
import type { ExerciseMarkerChange, ExercisePresentation } from "./workout-presentation";
import styles from "./workout-board.module.css";

type WorkoutBoardProps = {
  exercises: readonly ExercisePresentation[];
  onMarkerChange: (placementId: string, marker: ExerciseMarkerChange) => void;
};

export function WorkoutBoard({ exercises, onMarkerChange }: WorkoutBoardProps) {
  const toDo = exercises.filter((exercise) => exercise.marker !== "completed");
  const completed = exercises.filter((exercise) => exercise.marker === "completed");

  return (
    <section className={styles.board} aria-label="Quadro de exercícios">
      <BoardLane title="A fazer" exercises={toDo} onMarkerChange={onMarkerChange} />
      <BoardLane title="Feitos" exercises={completed} onMarkerChange={onMarkerChange} />
    </section>
  );
}

function BoardLane({
  title,
  exercises,
  onMarkerChange,
}: Readonly<{
  title: string;
  exercises: readonly ExercisePresentation[];
  onMarkerChange: WorkoutBoardProps["onMarkerChange"];
}>) {
  return (
    <section className={styles.lane} aria-label={`${title}: ${exercises.length}`}>
      <header className={styles.laneHeader}>
        <h3>{title}</h3>
        <span>{exercises.length}</span>
      </header>
      {exercises.length ? (
        <div className={styles.laneTrack}>
          {exercises.map((exercise) => (
            <div className={styles.cardSlot} key={exercise.placementId}>
              <ExerciseCard compact exercise={exercise} onMarkerChange={onMarkerChange} />
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.empty}>Nenhum exercício nesta categoria.</p>
      )}
    </section>
  );
}
