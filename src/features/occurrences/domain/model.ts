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
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? value as CivilDate : null;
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
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear().toString().padStart(4, "0")}-${(date.getUTCMonth() + 1).toString().padStart(2, "0")}-${date.getUTCDate().toString().padStart(2, "0")}` as CivilDate;
}

export type SelectOccurrenceResult = { kind: "created" | "reused" | "replaced"; active: TrainingOccurrence; previous?: TrainingOccurrence } | { kind: "confirmation-required"; active: TrainingOccurrence };
export function selectWorkout(input: {
  active?: TrainingOccurrence; ownerId: OwnerId; workoutSheetId: WorkoutSheetId; occurrenceId: OccurrenceId;
  selectedOn: CivilDate; selectedAt: ISOInstant; snapshot: WorkoutSnapshot; confirmReplacement?: boolean;
}): SelectOccurrenceResult {
  if (input.active?.ownerId === input.ownerId && input.active.state === "active") {
    if (input.active.workoutSheetId === input.workoutSheetId) return { kind: "reused", active: input.active };
    if (!input.confirmReplacement) return { kind: "confirmation-required", active: input.active };
    const previous: TrainingOccurrence = { ...input.active, state: "replaced" };
    return { kind: "replaced", previous, active: create(input) };
  }
  return { kind: "created", active: create(input) };
}
function create(input: { ownerId: OwnerId; workoutSheetId: WorkoutSheetId; occurrenceId: OccurrenceId; selectedOn: CivilDate; selectedAt: ISOInstant; snapshot: WorkoutSnapshot }): TrainingOccurrence {
  return { id: input.occurrenceId, ownerId: input.ownerId, workoutSheetId: input.workoutSheetId, selectedOn: input.selectedOn, selectedAt: input.selectedAt, snapshot: structuredClone(input.snapshot), exerciseMarkers: {}, state: "active" };
}
export function completeManually(occurrence: TrainingOccurrence, completedOn: CivilDate): HistoricalRecord {
  if (occurrence.state !== "active") throw new Error("Only an active occurrence can be completed");
  return { ...occurrence, snapshot: structuredClone(occurrence.snapshot), exerciseMarkers: { ...occurrence.exerciseMarkers }, state: "completed", completionSource: "manual", completedOn };
}
export function reconcileAutomaticCompletion(occurrence: TrainingOccurrence, today: CivilDate): TrainingOccurrence {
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
  for (const field of ["id", "ownerId", "workoutSheetId"]) if (typeof value[field] !== "string" || !value[field]) errors.push(`${field} is required`);
  if (!parseCivilDate(value.selectedOn)) errors.push("selectedOn must be a valid CivilDate");
  if (!parseISOInstant(value.selectedAt)) errors.push("selectedAt must be a valid UTC ISOInstant");
  errors.push(...validateWorkoutSnapshot(value.snapshot).map((error) => `snapshot.${error}`));
  if (!isRecord(value.exerciseMarkers)) errors.push("exerciseMarkers must be an object");
  else {
    const ids = isRecord(value.snapshot) && Array.isArray(value.snapshot.circuits)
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
