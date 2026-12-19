"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { ExerciseCard } from "./exercise-card";
import type { ExerciseMarkerChange, ExercisePresentation } from "./workout-presentation";
import styles from "./focus-carousel.module.css";

type FocusCarouselProps = {
  circuitName: string;
  exercises: readonly ExercisePresentation[];
  onMarkerChange: (placementId: string, marker: ExerciseMarkerChange) => void;
  disabled?: boolean;
};

export function FocusCarousel({ circuitName, exercises, onMarkerChange, disabled = false }: FocusCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const currentPlacementRef = useRef<string | null>(null);
  const [currentPlacementId, setCurrentPlacementId] = useState<string | null>(null);
  const orderedExercises = orderExercisesForFocus(exercises);
  const orderKey = JSON.stringify(orderedExercises.map((exercise) => exercise.placementId));
  const selectedIndex = currentPlacementId
    ? orderedExercises.findIndex((exercise) => exercise.placementId === currentPlacementId)
    : 0;
  const currentIndex = Math.max(selectedIndex, 0);

  useEffect(() => {
    const track = trackRef.current;
    const placementId = currentPlacementRef.current;
    if (!track || !placementId) return;

    const slide = Array.from(track.children).find(
      (child) => (child as HTMLElement).dataset.placementId === placementId,
    ) as HTMLElement | undefined;
    if (slide) track.scrollTo({ left: slide.offsetLeft, behavior: getScrollBehavior() });
  }, [orderKey]);

  function updateCurrentIndex() {
    const track = trackRef.current;
    if (!track) return;

    const slides = Array.from(track.children);
    if (slides.length === 0) {
      currentPlacementRef.current = null;
      setCurrentPlacementId(null);
      return;
    }

    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;
    slides.forEach((slide, index) => {
      const distance = Math.abs((slide as HTMLElement).offsetLeft - track.scrollLeft);
      if (distance < closestDistance) {
        closestIndex = index;
        closestDistance = distance;
      }
    });
    const nextPlacementId = orderedExercises[closestIndex]?.placementId ?? null;
    currentPlacementRef.current = nextPlacementId;
    setCurrentPlacementId(nextPlacementId);
  }

  function moveBy(offset: -1 | 1) {
    const track = trackRef.current;
    const slide = track?.children[currentIndex + offset] as HTMLElement | undefined;
    if (!track || !slide) return;
    track.scrollTo({ left: slide.offsetLeft, behavior: getScrollBehavior() });
  }

  if (orderedExercises.length === 0) {
    return <p className={styles.empty} role="status">Este circuito ainda não tem exercícios.</p>;
  }

  const activeExercise = orderedExercises[currentIndex] ?? orderedExercises[0];

  return (
    <section className={styles.carousel} aria-label={`Modo Foco, ${circuitName}`}>
      <div className={styles.controls}>
        <p className={styles.position} aria-live="polite">
          <span>Exercício {currentIndex + 1} de {orderedExercises.length}</span>
          <strong>{activeExercise.name}</strong>
        </p>
        <div className={styles.arrows}>
          <button
            type="button"
            aria-label="Exercício anterior"
            onClick={() => moveBy(-1)}
            disabled={currentIndex === 0}
          >
            <Icon name="chevronLeft" size={20} />
          </button>
          <button
            type="button"
            aria-label="Próximo exercício"
            onClick={() => moveBy(1)}
            disabled={currentIndex >= orderedExercises.length - 1}
          >
            <Icon name="chevronRight" size={20} />
          </button>
        </div>
      </div>

      <div
        className={styles.track}
        ref={trackRef}
        role="region"
        aria-label={`Exercícios do ${circuitName}`}
        aria-roledescription="carrossel"
        onScroll={updateCurrentIndex}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") moveBy(-1);
          if (event.key === "ArrowRight") moveBy(1);
        }}
        tabIndex={0}
      >
        {orderedExercises.map((exercise, index) => (
          <div
            className={styles.slide}
            key={exercise.placementId}
            data-placement-id={exercise.placementId}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} de ${orderedExercises.length}: ${exercise.name}`}
            aria-current={index === currentIndex ? "true" : undefined}
          >
            <ExerciseCard exercise={exercise} disabled={disabled} onMarkerChange={onMarkerChange} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function orderExercisesForFocus(exercises: readonly ExercisePresentation[]) {
  return exercises
    .map((exercise, originalIndex) => ({ exercise, originalIndex }))
    .sort((left, right) => {
      const leftIsCompleted = left.exercise.marker === "completed";
      const rightIsCompleted = right.exercise.marker === "completed";
      return Number(leftIsCompleted) - Number(rightIsCompleted) || left.originalIndex - right.originalIndex;
    })
    .map(({ exercise }) => exercise);
}

function getScrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}
