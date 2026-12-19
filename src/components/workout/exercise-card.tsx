import { Icon } from "@/components/ui/icon";
import type { ExerciseMarkerChange, ExercisePresentation } from "./workout-presentation";
import styles from "./exercise-card.module.css";

type ExerciseCardProps = {
  exercise: ExercisePresentation;
  compact?: boolean;
  disabled?: boolean;
  historical?: boolean;
  onMarkerChange?: (placementId: string, marker: ExerciseMarkerChange) => void;
};

export function ExerciseCard({ exercise, compact = false, disabled = false, historical = false, onMarkerChange }: ExerciseCardProps) {
  const conjugated = exercise.execution.kind === "conjugated";
  const markerLabel = historical
  ? exercise.marker === "completed"
    ? "Exercício realizado"
    : exercise.marker === "partial"
      ? "Exercício parcialmente realizado"
      : "Exercício não marcado"
  : exercise.marker === "completed"
    ? "Realizado"
    : exercise.marker === "partial"
      ? "Parcialmente realizado"
      : "Não marcado";

  return (
    <article className={`${styles.card} ${compact ? styles.compact : ""}`}>
      <ExercisePreview preview={exercise.preview} exerciseName={exercise.name} />
      <div className={styles.content}>
        <div className={styles.titleRow}>
          <h3>{exercise.name}</h3>
          {conjugated ? <span className={styles.kind}>Conjugado</span> : null}
        </div>

        {exercise.relationship ? (
          <p className={styles.relationship}>
            {exercise.relationship.variationName
              ? `Variação de ${exercise.relationship.baseName}`
              : "Exercício-base"}
          </p>
        ) : null}

        {exercise.execution.kind === "single" ? (
          <div className={styles.details}>
            {exercise.execution.prescription ? (
              <p className={styles.prescription}>{exercise.execution.prescription}</p>
            ) : null}
            {exercise.execution.instruction ? (
              <p className={styles.instruction}>{exercise.execution.instruction}</p>
            ) : null}
          </div>
        ) : (
          <ol className={styles.steps} aria-label="Etapas do exercício conjugado">
            {exercise.execution.steps.map((step, index) => (
              <li key={step.id} className={styles.step}>
                <span className={styles.stepNumber} aria-hidden="true">{index + 1}</span>
                <div className={styles.stepContent}>
                  <strong>{step.name}</strong>
                  {step.prescription ? <span className={styles.prescription}>{step.prescription}</span> : null}
                  {step.instruction ? <span className={styles.instruction}>{step.instruction}</span> : null}
                </div>
              </li>
            ))}
          </ol>
        )}

        <p className={`${styles.markerStatus} ${
          exercise.marker === "completed"
            ? styles.markerStatusCompleted
            : exercise.marker === "partial"
              ? styles.markerStatusPartial
              : ""
        }`}>
          {exercise.marker === "completed" ? <Icon name="circleCheck" size={16} /> : null}
          {exercise.marker === "partial" ? <Icon name="circleDashed" size={16} /> : null}
          {markerLabel}
        </p>

        {onMarkerChange ? (
          <div className={styles.markerActions} role="group" aria-label={`Marcação de ${exercise.name}`}>
            <button
              className={exercise.marker === "completed" ? styles.markerButtonSelected : styles.markerButton}
              type="button"
              aria-pressed={exercise.marker === "completed"}
              disabled={disabled}
              onClick={() => onMarkerChange(exercise.placementId, exercise.marker === "completed" ? null : "completed")}
            >
              <Icon name="check" size={17} />
              Realizado
            </button>
            <button
              className={exercise.marker === "partial" ? styles.markerButtonSelected : styles.markerButton}
              type="button"
              aria-pressed={exercise.marker === "partial"}
              disabled={disabled}
              onClick={() => onMarkerChange(exercise.placementId, exercise.marker === "partial" ? null : "partial")}
            >
              Parcial
            </button>
            {exercise.marker ? (
              <button
                className={styles.clearButton}
                type="button"
                disabled={disabled}
                onClick={() => onMarkerChange(exercise.placementId, null)}
              >
                Remover marcação
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

function ExercisePreview({
  preview,
  exerciseName,
}: Readonly<{
  preview?: ExercisePresentation["preview"];
  exerciseName: string;
}>) {
  if (preview) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className={styles.previewImage} src={preview.src} alt={preview.alt || `Prévia de ${exerciseName}`} loading="lazy" />
    );
  }

  return (
    <div className={styles.previewPlaceholder} role="img" aria-label={`Prévia não disponível para ${exerciseName}`}>
      <Icon name="imageOff" size={24} />
      <span>Prévia indisponível</span>
    </div>
  );
}
