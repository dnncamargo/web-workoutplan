"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

function getScrollPaddingLeft(track: HTMLElement): number {
  const value = Number.parseFloat(window.getComputedStyle(track).scrollPaddingLeft);
  return Number.isFinite(value) ? value : 0;
}

function getSlideScrollLeft(track: HTMLElement, slide: HTMLElement): number {
  const trackLeft = track.getBoundingClientRect().left;
  const slideLeft = slide.getBoundingClientRect().left;
  const scrollPadding = getScrollPaddingLeft(track);
  const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);

  return Math.min(maxScroll, Math.max(0, track.scrollLeft + slideLeft - trackLeft - scrollPadding));
}

export function FocusCarousel({ circuitName, exercises, onMarkerChange, disabled = false }: FocusCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const currentPlacementRef = useRef<string | null>(null);
  const [currentPlacementId, setCurrentPlacementId] = useState<string | null>(null);

  const orderedExercises = useMemo(() => orderExercisesForFocus(exercises), [exercises]);
  const orderKey = JSON.stringify(orderedExercises.map((exercise) => exercise.placementId));

  const selectedIndex = currentPlacementId ? orderedExercises.findIndex((exercise) => exercise.placementId === currentPlacementId) : 0;

  const currentIndex = Math.max(selectedIndex, 0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const previousIndex = currentPlacementRef.current ? orderedExercises.findIndex((exercise) => exercise.placementId === currentPlacementRef.current) : -1;

    const targetIndex = previousIndex >= 0 ? previousIndex : 0;
    const placementId = orderedExercises[targetIndex]?.placementId ?? null;

    currentPlacementRef.current = placementId;
    setCurrentPlacementId(placementId);

    if (!placementId) return;

    const slide = Array.from(track.children).find((child) => (child as HTMLElement).dataset.placementId === placementId) as HTMLElement | undefined;

    if (slide) {
      track.scrollTo({
        left: getSlideScrollLeft(track, slide),
        behavior: "auto",
      });
    }
  }, [orderKey, orderedExercises]);

  function updateCurrentIndex() {
    const track = trackRef.current;
    if (!track) return;

    const slides = Array.from(track.children) as HTMLElement[];

    if (slides.length === 0) {
      currentPlacementRef.current = null;
      setCurrentPlacementId(null);
      return;
    }

    const trackRect = track.getBoundingClientRect();
    const viewportCenter = trackRect.left + track.clientWidth / 2;

    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;

    slides.forEach((slide, index) => {
      const rect = slide.getBoundingClientRect();
      const slideCenter = rect.left + rect.width / 2;
      const distance = Math.abs(slideCenter - viewportCenter);

      if (distance < closestDistance) {
        closestIndex = index;
        closestDistance = distance;
      }
    });

    const nextPlacementId = orderedExercises[closestIndex]?.placementId ?? null;

    if (nextPlacementId === currentPlacementRef.current) return;

    currentPlacementRef.current = nextPlacementId;
    setCurrentPlacementId(nextPlacementId);
  }

  function moveBy(offset: -1 | 1) {
    const track = trackRef.current;
    const targetIndex = currentIndex + offset;

    if (!track || targetIndex < 0 || targetIndex >= orderedExercises.length) {
      return;
    }

    const slide = track.children[targetIndex] as HTMLElement | undefined;
    if (!slide) return;

    track.scrollTo({
      left: getSlideScrollLeft(track, slide),
      behavior: getScrollBehavior(),
    });
  }

  if (orderedExercises.length === 0) {
    return (
      <p className={styles.empty} role="status">
        Este circuito ainda não tem exercícios.
      </p>
    );
  }

  const activeExercise = orderedExercises[currentIndex] ?? orderedExercises[0];

  return (
    <section className={styles.carousel} aria-label={`Modo Foco, ${circuitName}`}>
      <div className={styles.controls}>
        <p className={styles.position} aria-live="polite">
          <span>
            Exercício {currentIndex + 1} de {orderedExercises.length}
          </span>
          <strong>{activeExercise.name}</strong>
        </p>

        <div className={styles.arrows}>
          <button type="button" aria-label="Exercício anterior" onClick={() => moveBy(-1)} disabled={currentIndex === 0}>
            <Icon name="chevronLeft" size={20} />
          </button>

          <button type="button" aria-label="Próximo exercício" onClick={() => moveBy(1)} disabled={currentIndex >= orderedExercises.length - 1}>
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
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            moveBy(-1);
          }

          if (event.key === "ArrowRight") {
            event.preventDefault();
            moveBy(1);
          }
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
