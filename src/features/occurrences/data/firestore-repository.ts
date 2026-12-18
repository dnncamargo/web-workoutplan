import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  type Firestore,
  type Transaction,
} from "firebase/firestore";
import {
  completeManually,
  reconcileAutomaticCompletion,
  selectWorkout,
  setExerciseMarker as applyExerciseMarker,
  validateOccurrence,
  type CivilDate,
  type ExerciseCompletionMarker,
  type HistoricalRecord,
  type ISOInstant,
  type OccurrenceId,
  type SelectOccurrenceResult,
  type TrainingOccurrence,
} from "../domain/model.ts";
import {
  validateWorkoutSnapshot,
  type PlacementId,
  type WorkoutSheetId,
  type WorkoutSnapshot,
} from "../../workouts/domain/model.ts";
import type { OwnerId } from "../../exercises/domain/model.ts";
import { assertFirestoreDocumentId } from "../../../lib/firebase/firestore-paths.ts";

function occurrencesPath(ownerId: OwnerId): string {
  assertFirestoreDocumentId(ownerId, "ownerId");
  return "users/" + ownerId + "/workoutOccurrences";
}

function activePointerPath(ownerId: OwnerId): string {
  assertFirestoreDocumentId(ownerId, "ownerId");
  return "users/" + ownerId + "/activeWorkout/current";
}

function validateStoredOccurrence(
  value: unknown,
  ownerId: OwnerId,
  documentId?: string,
): TrainingOccurrence {
  const errors = validateOccurrence(value);
  if (errors.length > 0) throw new Error("Invalid stored occurrence: " + errors.join("; "));
  const occurrence = value as TrainingOccurrence;
  if (occurrence.ownerId !== ownerId) throw new Error("Stored occurrence owner does not match its path.");
  if (documentId !== undefined && occurrence.id !== documentId) {
    throw new Error("Occurrence document ID does not match its stored ID.");
  }
  return occurrence;
}

function readActivePointer(value: unknown): string {
  if (
    typeof value !== "object" ||
    value === null ||
    !("occurrenceId" in value) ||
    typeof (value as { occurrenceId?: unknown }).occurrenceId !== "string" ||
    !(value as { occurrenceId: string }).occurrenceId ||
    Object.keys(value).some((key) => key !== "occurrenceId")
  ) {
    throw new Error("The active workout pointer is malformed.");
  }
  const occurrenceId = (value as { occurrenceId: string }).occurrenceId;
  assertFirestoreDocumentId(occurrenceId, "active occurrenceId");
  return occurrenceId;
}

async function readActiveInTransaction(
  db: Firestore,
  ownerId: OwnerId,
  transaction: Transaction,
): Promise<TrainingOccurrence | undefined> {
  const pointerReference = doc(db, activePointerPath(ownerId));
  const pointerSnapshot = await transaction.get(pointerReference);
  if (!pointerSnapshot.exists()) return undefined;

  const occurrenceId = readActivePointer(pointerSnapshot.data());
  const occurrenceSnapshot = await transaction.get(
    doc(db, occurrencesPath(ownerId) + "/" + occurrenceId),
  );
  if (!occurrenceSnapshot.exists()) {
    throw new Error("The active workout pointer references a missing occurrence.");
  }
  const occurrence = validateStoredOccurrence(occurrenceSnapshot.data(), ownerId, occurrenceId);
  if (occurrence.state !== "active") {
    throw new Error("The active workout pointer does not reference an active occurrence.");
  }
  return occurrence;
}

export interface SelectWorkoutOccurrenceInput {
  ownerId: OwnerId;
  workoutSheetId: WorkoutSheetId;
  occurrenceId: OccurrenceId;
  selectedOn: CivilDate;
  selectedAt: ISOInstant;
  snapshot: WorkoutSnapshot;
  confirmReplacement?: boolean;
}

export async function selectWorkoutOccurrence(
  db: Firestore,
  input: SelectWorkoutOccurrenceInput,
): Promise<SelectOccurrenceResult> {
  assertFirestoreDocumentId(input.occurrenceId, "occurrenceId");
  const snapshotErrors = validateWorkoutSnapshot(input.snapshot);
  if (snapshotErrors.length > 0) {
    throw new Error("Invalid workout snapshot: " + snapshotErrors.join("; "));
  }
  if (input.snapshot.workoutSheetId !== input.workoutSheetId) {
    throw new Error("workoutSheetId must match snapshot.workoutSheetId.");
  }

  return runTransaction(db, async (transaction) => {
    const active = await readActiveInTransaction(db, input.ownerId, transaction);
    const result = selectWorkout({ ...input, active });

    if (result.kind === "confirmation-required" || result.kind === "reused") {
      return result;
    }

    if (result.kind === "replaced" && result.previous) {
      transaction.set(
        doc(db, occurrencesPath(input.ownerId) + "/" + result.previous.id),
        result.previous,
      );
    }
    transaction.set(
      doc(db, occurrencesPath(input.ownerId) + "/" + result.active.id),
      result.active,
    );
    transaction.set(doc(db, activePointerPath(input.ownerId)), {
      occurrenceId: result.active.id,
    });
    return result;
  });
}

export async function getActiveOccurrence(
  db: Firestore,
  ownerId: OwnerId,
): Promise<TrainingOccurrence | null> {
  const pointerSnapshot = await getDoc(doc(db, activePointerPath(ownerId)));
  if (!pointerSnapshot.exists()) return null;
  const occurrenceId = readActivePointer(pointerSnapshot.data());
  const occurrenceSnapshot = await getDoc(
    doc(db, occurrencesPath(ownerId) + "/" + occurrenceId),
  );
  if (!occurrenceSnapshot.exists()) {
    throw new Error("The active workout pointer references a missing occurrence.");
  }
  const occurrence = validateStoredOccurrence(occurrenceSnapshot.data(), ownerId, occurrenceId);
  if (occurrence.state !== "active") {
    throw new Error("The active workout pointer does not reference an active occurrence.");
  }
  return occurrence;
}

export async function completeActiveWorkoutManually(
  db: Firestore,
  ownerId: OwnerId,
  completedOn: CivilDate,
): Promise<HistoricalRecord | null> {
  return runTransaction(db, async (transaction) => {
    const active = await readActiveInTransaction(db, ownerId, transaction);
    if (!active) return null;
    const completed = completeManually(active, completedOn);
    transaction.set(
      doc(db, occurrencesPath(ownerId) + "/" + completed.id),
      completed,
    );
    transaction.delete(doc(db, activePointerPath(ownerId)));
    return completed;
  });
}

export async function reconcileActiveWorkout(
  db: Firestore,
  ownerId: OwnerId,
  today: CivilDate,
): Promise<TrainingOccurrence | null> {
  return runTransaction(db, async (transaction) => {
    const active = await readActiveInTransaction(db, ownerId, transaction);
    if (!active) return null;
    const reconciled = reconcileAutomaticCompletion(active, today);
    if (reconciled.state === "active") return reconciled;
    transaction.set(
      doc(db, occurrencesPath(ownerId) + "/" + reconciled.id),
      reconciled,
    );
    transaction.delete(doc(db, activePointerPath(ownerId)));
    return reconciled;
  });
}

export async function setOccurrenceExerciseMarker(
  db: Firestore,
  ownerId: OwnerId,
  occurrenceId: string,
  placementId: PlacementId,
  marker: ExerciseCompletionMarker | undefined,
): Promise<TrainingOccurrence> {
  assertFirestoreDocumentId(occurrenceId, "occurrenceId");
  return runTransaction(db, async (transaction) => {
    const reference = doc(db, occurrencesPath(ownerId) + "/" + occurrenceId);
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists()) throw new Error("Occurrence not found.");
    const occurrence = validateStoredOccurrence(snapshot.data(), ownerId, occurrenceId);
    const updated = applyExerciseMarker(occurrence, placementId, marker);
    transaction.set(reference, updated);
    return updated;
  });
}

export async function listCompletedOccurrences(
  db: Firestore,
  ownerId: OwnerId,
): Promise<HistoricalRecord[]> {
  const snapshot = await getDocs(collection(db, occurrencesPath(ownerId)));
  const occurrences = snapshot.docs.map((item) =>
    validateStoredOccurrence(item.data(), ownerId, item.id)
  );
  return occurrences.filter(
    (item): item is HistoricalRecord => item.state === "completed",
  );
}
