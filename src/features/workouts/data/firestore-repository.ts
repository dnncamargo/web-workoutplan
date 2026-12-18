import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import {
  createPublicWorkoutSheetView,
  validatePublicWorkoutSheetView,
  validateWorkoutSheet,
  type PublicWorkoutSheetView,
  type WorkoutSheet,
} from "../domain/model.ts";
import {
  validateExerciseCollection,
  type Exercise,
  type OwnerId,
} from "../../exercises/domain/model.ts";
import { assertFirestoreDocumentId } from "../../../lib/firebase/firestore-paths.ts";

function exercisesPath(ownerId: OwnerId): string {
  assertFirestoreDocumentId(ownerId, "ownerId");
  return "users/" + ownerId + "/exercises";
}

function sheetsPath(ownerId: OwnerId): string {
  assertFirestoreDocumentId(ownerId, "ownerId");
  return "users/" + ownerId + "/workoutSheets";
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

function assertOwnerExercises(ownerId: OwnerId, exercises: readonly Exercise[]): void {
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

function assertSheet(sheet: WorkoutSheet, ownerId: OwnerId, exercises: readonly Exercise[]): PublicWorkoutSheetView {
  assertFirestoreDocumentId(sheet.id, "workoutSheet.id");
  if (sheet.ownerId !== ownerId) throw new Error("Workout sheet ownerId must match its private path.");
  assertOwnerExercises(ownerId, exercises);
  const errors = validateWorkoutSheet(sheet, exercises);
  if (errors.length > 0) throw new Error("Invalid workout sheet: " + errors.join("; "));
  const projection = createPublicWorkoutSheetView(sheet, exercises);
  const projectionErrors = validatePublicWorkoutSheetView(projection);
  if (projectionErrors.length > 0) {
    throw new Error("Invalid public workout sheet projection: " + projectionErrors.join("; "));
  }
  return projection;
}

export async function saveWorkoutSheet(
  db: Firestore,
  ownerId: OwnerId,
  sheet: WorkoutSheet,
): Promise<PublicWorkoutSheetView> {
  return runTransaction(db, async (transaction) => {
    const exercisesSnapshot = await transaction.get(collection(db, exercisesPath(ownerId)));
    const exercises = mapExerciseDocuments(exercisesSnapshot.docs);
    const projection = assertSheet(sheet, ownerId, exercises);

    transaction.set(doc(db, sheetsPath(ownerId) + "/" + sheet.id), sheet);
    transaction.set(doc(db, "workoutPlans/" + sheet.id), projection);
    return projection;
  });
}

export async function getWorkoutSheet(
  db: Firestore,
  ownerId: OwnerId,
  sheetId: string,
): Promise<WorkoutSheet | null> {
  assertFirestoreDocumentId(sheetId, "sheetId");
  const [sheetSnapshot, exercisesSnapshot] = await Promise.all([
    getDoc(doc(db, sheetsPath(ownerId) + "/" + sheetId)),
    getDocs(collection(db, exercisesPath(ownerId))),
  ]);
  if (!sheetSnapshot.exists()) return null;
  const sheet = sheetSnapshot.data() as WorkoutSheet;
  const exercises = mapExerciseDocuments(exercisesSnapshot.docs);
  if (sheet.id !== sheetId) throw new Error("Workout sheet document ID does not match its stored ID.");
  assertSheet(sheet, ownerId, exercises);
  return sheet;
}

export async function listWorkoutSheets(
  db: Firestore,
  ownerId: OwnerId,
): Promise<WorkoutSheet[]> {
  const [sheetsSnapshot, exercisesSnapshot] = await Promise.all([
    getDocs(collection(db, sheetsPath(ownerId))),
    getDocs(collection(db, exercisesPath(ownerId))),
  ]);
  const exercises = mapExerciseDocuments(exercisesSnapshot.docs);
  assertOwnerExercises(ownerId, exercises);
  const sheets = sheetsSnapshot.docs.map((item) => {
    const sheet = item.data() as WorkoutSheet;
    if (sheet.id !== item.id) throw new Error("Workout sheet document ID does not match its stored ID.");
    return sheet;
  });
  for (const sheet of sheets) assertSheet(sheet, ownerId, exercises);
  return sheets;
}

export async function getPublicWorkoutSheet(
  db: Firestore,
  sheetId: string,
): Promise<PublicWorkoutSheetView | null> {
  assertFirestoreDocumentId(sheetId, "sheetId");
  const snapshot = await getDoc(doc(db, "workoutPlans/" + sheetId));
  if (!snapshot.exists()) return null;
  const projection = snapshot.data() as PublicWorkoutSheetView;
  const errors = validatePublicWorkoutSheetView(projection);
  if (errors.length > 0 || projection.id !== sheetId) {
    throw new Error("Invalid public workout sheet: " + errors.join("; "));
  }
  return projection;
}

export async function listPublicWorkoutSheets(
  db: Firestore,
): Promise<PublicWorkoutSheetView[]> {
  const snapshot = await getDocs(collection(db, "workoutPlans"));
  return snapshot.docs.map((item) => {
    const projection = item.data() as PublicWorkoutSheetView;
    const errors = validatePublicWorkoutSheetView(projection);
    if (errors.length > 0 || projection.id !== item.id) {
      throw new Error("Invalid public workout sheet " + item.id + ": " + errors.join("; "));
    }
    return projection;
  });
}

export async function deleteWorkoutSheet(
  db: Firestore,
  ownerId: OwnerId,
  sheetId: string,
): Promise<void> {
  assertFirestoreDocumentId(sheetId, "sheetId");
  const batch = writeBatch(db);
  batch.delete(doc(db, sheetsPath(ownerId) + "/" + sheetId));
  batch.delete(doc(db, "workoutPlans/" + sheetId));
  await batch.commit();
}
