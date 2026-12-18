import type { Id, OwnerId } from "../../exercises/domain/model.ts";
import { snapshotPlacementIds, validateWorkoutSnapshot, type PlacementId, type WorkoutSheetId, type WorkoutSnapshot } from "../../workouts/domain/model.ts";

export type OccurrenceId = Id<"OccurrenceId">;
export type CivilDate = Id<"CivilDate">;
export type ISOInstant = Id<"ISOInstant">;
export type ExerciseCompletionMarker = "completed" | "partial";
export type CompletionSource = "manual" | "automatic";
interface OccurrenceBase {
  id: OccurrenceId; ownerId: OwnerId; workoutSheetId: WorkoutSheetId; selectedOn: CivilDate; selectedAt: ISOInstant;
  snapshot: WorkoutSnapshot; exerciseMarkers: Partial<Record<PlacementId, ExerciseCompletionMarker>>;
}
export type TrainingOccurrence =
  | (OccurrenceBase & { state: "active" })
  | (OccurrenceBase & { state: "completed"; completionSource: CompletionSource; completedOn: CivilDate })
  | (OccurrenceBase & { state: "replaced" });
export type HistoricalRecord = Extract<TrainingOccurrence, { state: "completed" }>;

export function parseCivilDate(value: unknown): CivilDate | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1) return null;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const monthLengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= monthLengths[month - 1] ? value as CivilDate : null;
}
export function parseISOInstant(value: unknown): ISOInstant | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(value)) return null;
  if (!parseCivilDate(value.slice(0, 10))) return null;
  const [hours, minutes, seconds] = value.slice(11, 19).split(":").map(Number);
  if (hours > 23 || minutes > 59 || seconds > 59) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? value as ISOInstant : null;
}
export function compareCivilDates(left: CivilDate, right: CivilDate): -1 | 0 | 1 { return left < right ? -1 : left > right ? 1 : 0; }
export function addCivilDays(value: CivilDate, days: number): CivilDate {
  if (!Number.isInteger(days)) throw new Error("days must be an integer");
  if (!parseCivilDate(value)) throw new Error("value must be a valid CivilDate");
  let [year, month, day] = value.split("-").map(Number);
  const direction = Math.sign(days);
  for (let remaining = Math.abs(days); remaining > 0; remaining -= 1) {
    day += direction;
    if (direction > 0) {
      const lastDay = daysInMonth(year, month);
      if (day > lastDay) { day = 1; month += 1; if (month > 12) { month = 1; year += 1; } }
    } else if (day < 1) {
      month -= 1; if (month < 1) { month = 12; year -= 1; }
      day = daysInMonth(year, month);
    }
  }
  if (year < 0 || year > 9999) throw new Error("result cannot be represented as CivilDate");
  return `${year.toString().padStart(4, "0")}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}` as CivilDate;
}
function daysInMonth(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export type SelectOccurrenceResult = { kind: "created" | "reused" | "replaced"; active: TrainingOccurrence; previous?: TrainingOccurrence } | { kind: "confirmation-required"; active: TrainingOccurrence };
export function selectWorkout(input: {
  active?: TrainingOccurrence; ownerId: OwnerId; workoutSheetId: WorkoutSheetId; occurrenceId: OccurrenceId;
  selectedOn: CivilDate; selectedAt: ISOInstant; snapshot: WorkoutSnapshot; confirmReplacement?: boolean;
}): SelectOccurrenceResult {
  if (input.snapshot.workoutSheetId !== input.workoutSheetId) throw new Error("workoutSheetId must match snapshot");
  if (input.active?.ownerId === input.ownerId && input.active.state === "active") {
    if (input.active.workoutSheetId === input.workoutSheetId) return { kind: "reused", active: input.active };
    if (!input.confirmReplacement) return { kind: "confirmation-required", active: input.active };
    if (input.occurrenceId === input.active.id) throw new Error("replacement occurrence must have a new id");
    const previous: TrainingOccurrence = { ...input.active, state: "replaced" };
    return { kind: "replaced", previous, active: create(input) };
  }
  return { kind: "created", active: create(input) };
}
function create(input: { ownerId: OwnerId; workoutSheetId: WorkoutSheetId; occurrenceId: OccurrenceId; selectedOn: CivilDate; selectedAt: ISOInstant; snapshot: WorkoutSnapshot }): TrainingOccurrence {
  if (!parseCivilDate(input.selectedOn) || !parseISOInstant(input.selectedAt)) throw new Error("selection dates must be valid");
  if (input.snapshot.workoutSheetId !== input.workoutSheetId) throw new Error("workoutSheetId must match snapshot");
  return { id: input.occurrenceId, ownerId: input.ownerId, workoutSheetId: input.workoutSheetId, selectedOn: input.selectedOn, selectedAt: input.selectedAt, snapshot: structuredClone(input.snapshot), exerciseMarkers: {}, state: "active" };
}
export function completeManually(occurrence: TrainingOccurrence, completedOn: CivilDate): HistoricalRecord {
  if (occurrence.state !== "active") throw new Error("Only an active occurrence can be completed");
  if (!parseCivilDate(completedOn)) throw new Error("completedOn must be a valid CivilDate");
  return { ...occurrence, snapshot: structuredClone(occurrence.snapshot), exerciseMarkers: { ...occurrence.exerciseMarkers }, state: "completed", completionSource: "manual", completedOn };
}
export function reconcileAutomaticCompletion(occurrence: TrainingOccurrence, today: CivilDate): TrainingOccurrence {
  if (!parseCivilDate(today)) throw new Error("today must be a valid CivilDate");
  if (occurrence.state !== "active" || compareCivilDates(today, occurrence.selectedOn) <= 0) return occurrence;
  return { ...occurrence, snapshot: structuredClone(occurrence.snapshot), exerciseMarkers: { ...occurrence.exerciseMarkers }, state: "completed", completionSource: "automatic", completedOn: addCivilDays(occurrence.selectedOn, 1) };
}
export function setExerciseMarker(occurrence: TrainingOccurrence, placementId: PlacementId, marker: ExerciseCompletionMarker | undefined): TrainingOccurrence {
  if (occurrence.state === "replaced") throw new Error("Markers cannot be changed on a replaced occurrence");
  if (!snapshotPlacementIds(occurrence.snapshot).has(placementId)) throw new Error("placementId must belong to the occurrence snapshot");
  const exerciseMarkers = { ...occurrence.exerciseMarkers };
  if (marker === undefined) delete exerciseMarkers[placementId];
  else if (marker === "completed" || marker === "partial") exerciseMarkers[placementId] = marker;
  else throw new Error("marker must be completed or partial");
  return { ...occurrence, exerciseMarkers };
}
export function validateOccurrence(value: unknown): string[] {
  if (!isRecord(value)) return ["occurrence must be an object"];
  const errors: string[] = [];
  const state = value.state;
  const baseKeys = ["id", "ownerId", "workoutSheetId", "selectedOn", "selectedAt", "snapshot", "exerciseMarkers", "state"];
  const allowedKeys = state === "completed" ? [...baseKeys, "completionSource", "completedOn"] : baseKeys;
  for (const key of Object.keys(value)) if (!allowedKeys.includes(key)) errors.push(`${key} is not allowed for ${String(state)} occurrence`);
  for (const field of ["id", "ownerId", "workoutSheetId"]) if (typeof value[field] !== "string" || !value[field]) errors.push(`${field} is required`);
  const selectedOn = parseCivilDate(value.selectedOn);
  if (!selectedOn) errors.push("selectedOn must be a valid CivilDate");
  if (!parseISOInstant(value.selectedAt)) errors.push("selectedAt must be a valid UTC ISOInstant");
  const snapshotErrors = validateWorkoutSnapshot(value.snapshot);
  errors.push(...snapshotErrors.map((error) => `snapshot.${error}`));
  if (isRecord(value.snapshot) && value.workoutSheetId !== value.snapshot.workoutSheetId) errors.push("workoutSheetId must match snapshot.workoutSheetId");
  if (!isRecord(value.exerciseMarkers)) errors.push("exerciseMarkers must be an object");
  else {
    const ids = snapshotErrors.length === 0 && isRecord(value.snapshot) && Array.isArray(value.snapshot.circuits)
      ? snapshotPlacementIds(value.snapshot as unknown as WorkoutSnapshot)
      : new Set<string>();
    for (const [id, marker] of Object.entries(value.exerciseMarkers)) {
      if (!ids.has(id as PlacementId)) errors.push(`exerciseMarkers.${id} must reference a snapshot placement`);
      if (marker !== "completed" && marker !== "partial") errors.push(`exerciseMarkers.${id} must be completed or partial`);
    }
  }
  if (value.state === "completed") {
    if (value.completionSource !== "manual" && value.completionSource !== "automatic") errors.push("completionSource is invalid");
    if (!parseCivilDate(value.completedOn)) errors.push("completedOn must be a valid CivilDate");
    const completedOn = parseCivilDate(value.completedOn);
    if (value.completionSource === "automatic" && selectedOn && completedOn) {
      try {
        if (completedOn !== addCivilDays(selectedOn, 1)) errors.push("automatic completedOn must be the day after selectedOn");
      } catch {
        errors.push("automatic completedOn is outside the supported CivilDate range");
      }
    }
  } else if (value.state !== "active" && value.state !== "replaced") errors.push("state must be active, completed, or replaced");
  if (value.state !== "completed" && ("completionSource" in value || "completedOn" in value)) errors.push("only completed occurrences have completion fields");
  return errors;
}
export function validateActiveOccurrences(occurrences: readonly TrainingOccurrence[]): string[] {
  const owners = new Set<string>(); const ids = new Set<string>(); const errors: string[] = [];
  occurrences.forEach((occurrence, index) => {
    if (ids.has(occurrence.id)) errors.push(`occurrences[${index}].id must be unique`); ids.add(occurrence.id);
    if (occurrence.state === "active") { if (owners.has(occurrence.ownerId)) errors.push(`owner ${occurrence.ownerId} has more than one active occurrence`); owners.add(occurrence.ownerId); }
  });
  return errors;
}
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
