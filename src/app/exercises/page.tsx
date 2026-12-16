import type { Metadata } from "next";
import { ExerciseLibrary } from "./exercise-library";

export const metadata: Metadata = { title: "Exercícios" };

export default function ExercisesPage() {
  return <ExerciseLibrary />;
}
