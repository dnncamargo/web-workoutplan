import type { Metadata } from "next";
import { TodayWorkout } from "./today-workout";

export const metadata: Metadata = { title: "Hoje" };

export default function HomePage() {
  return <TodayWorkout />;
}
