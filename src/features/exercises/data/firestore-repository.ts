import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
  type Firestore,
} from "firebase/firestore";
import {
  validateExerciseCollection,
  validateExerciseForWrite,
  type Exercise,
  type OwnerId,
} from "../domain/model.ts";
import { assertFirestoreDocumentId } from "../../../lib/firebase/firestore-paths.ts";

function exercisesPath(ownerId: OwnerId): string {
  assertFirestoreDocumentId(ownerId, "ownerId");
  return "users/" + ownerId + "/exercises";
}

function sheetsPath(ownerId: OwnerId): string {
  assertFirestoreDocumentId(ownerId, "ownerId");
  return "users/" + ownerId + "/workoutSheets";
}

function assertExerciseCollection(ownerId: OwnerId, exercises: readonly Exercise[]): void {
  const errors = validateExerciseCollection(exercises);
  for (const exercise of exercises) {
    for (const group of exercise.anatomy?.muscleGroups ?? []) {
      if (group.source === "custom" && group.ownerId !== ownerId) {
        errors.push("Custom muscle groups must belong to the exercise owner.");
      }
    }
    for (const item of exercise.anatomy?.muscles ?? []) {
      if (item.muscle.source === "custom" && item.muscle.ownerId !== ownerId) {
        errors.push("Custom muscles must belong to the exercise owner.");
      }
    }
  }
  if (errors.length > 0) throw new Error("Invalid exercise collection: " + errors.join("; "));
}

function assertPublicCatalog(exercises: readonly Exercise[]): void {
  const errors = validateExerciseCollection(exercises);
  for (const exercise of exercises) {
    if ((exercise.anatomy?.muscleGroups ?? []).some((item) => item.source === "custom")) {
      errors.push("Public catalog exercises cannot contain owner-specific muscle groups.");
    }
    if ((exercise.anatomy?.muscles ?? []).some((item) => item.muscle.source === "custom")) {
      errors.push("Public catalog exercises cannot contain owner-specific muscles.");
    }
  }
  if (errors.length > 0) throw new Error("Invalid public exercise catalog: " + errors.join("; "));
}

function mapExerciseDocuments(
  documents: readonly { id: string; data: () => unknown }[],
): Exercise[] {
  return documents.map((document) => {
    const exercise = document.data() as Exercise;
    if (!exercise || exercise.id !== document.id) {
      throw new Error("Exercise document ID must match its stored exercise ID.");
    }
    return exercise;
  });
}

export async function listExercises(
  db: Firestore,
  ownerId: OwnerId,
): Promise<Exercise[]> {
  const snapshot = await getDocs(collection(db, exercisesPath(ownerId)));
  const exercises = mapExerciseDocuments(snapshot.docs);
  assertExerciseCollection(ownerId, exercises);
  return exercises;
}

export async function saveExercise(
  db: Firestore,
  ownerId: OwnerId,
  exercise: Exercise,
): Promise<void> {
  assertFirestoreDocumentId(exercise.id, "exercise.id");
  const writeErrors = validateExerciseForWrite(exercise);
  if (writeErrors.length > 0) {
    throw new Error("Invalid exercise for write: " + writeErrors.join("; "));
  }
  const snapshot = await getDocs(collection(db, exercisesPath(ownerId)));
  const current = mapExerciseDocuments(snapshot.docs);
  const next = current.filter((item) => item.id !== exercise.id).concat(exercise);
  assertExerciseCollection(ownerId, next);
  await setDoc(doc(db, exercisesPath(ownerId) + "/" + exercise.id), exercise);
}

export async function deleteExercise(
  db: Firestore,
  ownerId: OwnerId,
  exerciseId: string,
): Promise<boolean> {
  assertFirestoreDocumentId(exerciseId, "exerciseId");
  const [exercisesSnapshot, sheetsSnapshot] = await Promise.all([
    getDocs(collection(db, exercisesPath(ownerId))),
    getDocs(collection(db, sheetsPath(ownerId))),
  ]);
  const exercises = mapExerciseDocuments(exercisesSnapshot.docs);
  if (!exercises.some((item) => item.id === exerciseId)) return false;

  const remaining = exercises.filter((item) => item.id !== exerciseId);
  assertExerciseCollection(ownerId, remaining);

  const referencedBySheet = sheetsSnapshot.docs.some((item) => {
    const sheet = item.data();
    return Array.isArray(sheet.circuits) && sheet.circuits.some((circuit: unknown) => {
      if (typeof circuit !== "object" || circuit === null || !("placements" in circuit)) return false;
      const placements = (circuit as { placements?: unknown }).placements;
      return Array.isArray(placements) && placements.some((placement: unknown) =>
        typeof placement === "object" &&
        placement !== null &&
        "exerciseId" in placement &&
        (placement as { exerciseId?: unknown }).exerciseId === exerciseId
      );
    });
  });
  if (referencedBySheet) {
    throw new Error("An exercise referenced by a workout sheet cannot be deleted.");
  }

  await deleteDoc(doc(db, exercisesPath(ownerId) + "/" + exerciseId));
  return true;
}

export async function listPublicExerciseCatalog(db: Firestore): Promise<Exercise[]> {
  const snapshot = await getDocs(collection(db, "exerciseLibrary"));
  const exercises = mapExerciseDocuments(snapshot.docs);
  assertPublicCatalog(exercises);
  return exercises;
}
