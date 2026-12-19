"use client";

import { FocusCarousel } from "./focus-carousel";
import { WorkoutBoard } from "./workout-board";
import { Icon } from "@/components/ui/icon";
import { InlineNotice } from "@/components/ui/inline-notice";
import type { RefObject } from "react";
import type {
  CircuitPresentation,
  ExerciseMarkerChange,
  WorkoutProgressPresentation,
  WorkoutViewMode,
} from "./workout-presentation";
import styles from "./active-workout-view.module.css";

export type ActiveWorkoutViewProps = {
  workoutName: string;
  circuits: readonly CircuitPresentation[];
  activeCircuitId: string;
  progress: WorkoutProgressPresentation;
  viewMode: WorkoutViewMode;
  onCircuitChange: (circuitId: string) => void;
  onViewModeChange: (mode: WorkoutViewMode) => void;
  onMarkerChange: (placementId: string, marker: ExerciseMarkerChange) => void;
  onFinish: () => void;
  onChangeWorkout: () => void;
  feedback?: { tone: "error" | "success"; message: string } | null;
  busy?: boolean;
  titleRef: RefObject<HTMLHeadingElement | null>;
};

export function ActiveWorkoutView({
  workoutName,
  circuits,
  activeCircuitId,
  progress,
  viewMode,
  onCircuitChange,
  onViewModeChange,
  onMarkerChange,
  onFinish,
  onChangeWorkout,
  feedback,
  busy = false,
  titleRef,
}: ActiveWorkoutViewProps) {
  const activeCircuit = circuits.find((circuit) => circuit.id === activeCircuitId);
  const safeTotal = Math.max(progress.total, 0);
  const completed = Math.min(Math.max(progress.completed, 0), safeTotal);
  const progressValue = safeTotal === 0 ? 0 : (completed / safeTotal) * 100;

  return (
    <div className={styles.activeWorkout}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.workoutHeading}>
            <span className={styles.status}><span aria-hidden="true" />Em andamento</span>
            <h1 ref={titleRef} tabIndex={-1}>{workoutName}</h1>
          </div>
          <button className={styles.changeButton} type="button" onClick={onChangeWorkout} disabled={busy}>Trocar ficha</button>
          <p className={styles.progressText}>
            <strong>{completed} de {safeTotal}</strong> exercícios realizados
          </p>
          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-label="Progresso do treino"
            aria-valuemin={0}
            aria-valuemax={safeTotal}
            aria-valuenow={completed}
            aria-valuetext={`${completed} de ${safeTotal} exercícios realizados`}
          >
            <span style={{ width: `${progressValue}%` }} />
          </div>
        </div>
      </header>

      <div className={styles.content}>
        {feedback && <InlineNotice tone={feedback.tone}>{feedback.message}</InlineNotice>}
        {busy && <p role="status">Salvando…</p>}
        <section className={styles.circuits} aria-label="Circuitos do treino">
          <div className={styles.circuitTabs} role="group" aria-label="Selecionar circuito">
            {circuits.map((circuit, index) => {
              const selected = circuit.id === activeCircuitId;
              const name = circuit.name?.trim() || `Circuito ${index + 1}`;
              return (
                <button
                  className={selected ? styles.circuitTabSelected : styles.circuitTab}
                  type="button"
                  key={circuit.id}
                  aria-pressed={selected}
                  onClick={() => onCircuitChange(circuit.id)}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </section>

        <div className={styles.modeRow}>
          <div className={styles.modeSwitch} role="group" aria-label="Visualização dos exercícios">
            <button
              className={viewMode === "focus" ? styles.modeSelected : styles.modeButton}
              type="button"
              aria-pressed={viewMode === "focus"}
              onClick={() => onViewModeChange("focus")}
            >
              <Icon name="list" size={18} />Foco
            </button>
            <button
              className={viewMode === "board" ? styles.modeSelected : styles.modeButton}
              type="button"
              aria-pressed={viewMode === "board"}
              onClick={() => onViewModeChange("board")}
            >
              <Icon name="columns" size={18} />Quadro
            </button>
          </div>
        </div>

        {activeCircuit ? (
          <section className={styles.exerciseArea} aria-label={activeCircuit.name || "Exercícios do circuito"}>
            {viewMode === "focus" ? (
              <FocusCarousel
                key={activeCircuit.id}
                circuitName={activeCircuit.name || "circuito atual"}
                exercises={activeCircuit.exercises}
                onMarkerChange={onMarkerChange}
                disabled={busy}
              />
            ) : (
              <WorkoutBoard exercises={activeCircuit.exercises} onMarkerChange={onMarkerChange} disabled={busy} />
            )}
          </section>
        ) : (
          <p className={styles.noCircuit} role="status">Nenhum circuito selecionado.</p>
        )}
      </div>

      <footer className={styles.finishBar}>
        <div className={styles.finishInner}>
          <p>Você pode finalizar o treino mesmo com exercícios sem marcação.</p>
          <button className={styles.finishButton} type="button" onClick={onFinish} disabled={busy}>
            Finalizar treino
          </button>
        </div>
      </footer>
    </div>
  );
}
