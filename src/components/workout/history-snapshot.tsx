import { useId } from "react";
import { Icon } from "@/components/ui/icon";
import { ExerciseCard } from "./exercise-card";
import type { HistoricalWorkoutSnapshotPresentation } from "./workout-presentation";
import styles from "./history-snapshot.module.css";

export function HistorySnapshot({
  snapshot,
  onMarkerChange,
  disabled = false,
}: Readonly<{ snapshot: HistoricalWorkoutSnapshotPresentation; onMarkerChange?: (placementId: string, marker: import("./workout-presentation").ExerciseMarkerChange) => void; disabled?: boolean }>) {
  const titleId = useId();

  return (
    <article className={styles.snapshot} aria-labelledby={titleId}>
      <header className={styles.header}>
        <span className={styles.label}>Snapshot histórico</span>
        <h2 id={titleId}>{snapshot.workoutName}</h2>
        <div className={styles.completion}>
          <strong>Treino finalizado</strong>
          <p>
            Finalização {snapshot.completionSource === "manual" ? "manual" : "automática"}
            {" · "}
            <time dateTime={snapshot.completedOn}>{formatCivilDate(snapshot.completedOn)}</time>
          </p>
        </div>
        <p className={styles.date}>
          <Icon name="calendar" size={18} />
          <time dateTime={snapshot.selectedOn}>{formatCivilDate(snapshot.selectedOn)}</time>
          <span>Data da atividade</span>
        </p>
      </header>

      <div className={styles.circuits}>
        {snapshot.circuits.map((circuit, index) => (
          <section className={styles.circuit} key={circuit.id} aria-label={circuit.name || `Circuito ${index + 1}`}>
            <div className={styles.circuitHeading}>
              <div>
                <span className={styles.order}>Circuito {index + 1}</span>
                <h3>{circuit.name?.trim() || `Circuito ${index + 1}`}</h3>
              </div>
              <span className={styles.count}>{circuit.exercises.length} exercícios</span>
            </div>

            {circuit.exercises.length ? (
              <ol className={styles.exerciseList}>
                {circuit.exercises.map((exercise, exerciseIndex) => (
                  <li key={exercise.placementId}>
                    <span className={styles.exerciseOrder}>{exerciseIndex + 1}</span>
                    <ExerciseCard exercise={exercise} compact historical disabled={disabled} onMarkerChange={onMarkerChange} />
                  </li>
                ))}
              </ol>
            ) : (
              <p className={styles.empty}>Este circuito não tinha exercícios no momento da atividade.</p>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}

function formatCivilDate(civilDate: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(civilDate);
  if (!match) return civilDate;

  const [, year, month, day] = match;
  const localDate = new Date(Number(year), Number(month) - 1, Number(day), 12);
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" }).format(localDate);
}
