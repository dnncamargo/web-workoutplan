import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  writeBatch,
  type DocumentReference,
  type Firestore,
} from "firebase/firestore";
import {
  createPublicWorkoutSheetView,
  validatePublicWorkoutSheetView,
  validateWorkoutSheet,
  type ConjugatedExercisePrescription,
  type ExercisePrescription,
  type ExecutionTarget,
  type LoadPrescription,
  type PlacementId,
  type PublicWorkoutSheetView,
  type WorkoutSheet,
} from "../domain/model.ts";
import {
  validateExerciseCollection,
  type Exercise,
  type ExerciseExecutionDefinition,
  type ExerciseId,
  type ExerciseStepId,
  type OwnerId,
} from "../../exercises/domain/model.ts";
import { assertFirestoreDocumentId } from "../../../lib/firebase/firestore-paths.ts";

const MAX_BATCH_WRITES = 450;

type StoredDocument = Record<string, string | number | boolean>;
type PendingWrite = {
  reference: DocumentReference;
  data: StoredDocument;
};

function exercisesPath(ownerId: OwnerId): string {
  assertFirestoreDocumentId(ownerId, "ownerId");
  return "users/" + ownerId + "/exercises";
}

function sheetsPath(ownerId: OwnerId): string {
  assertFirestoreDocumentId(ownerId, "ownerId");
  return "users/" + ownerId + "/workoutSheets";
}

function publicPlanPath(sheetId: string): string {
  assertFirestoreDocumentId(sheetId, "sheetId");
  return "workoutPlans/" + sheetId;
}

function revisionPath(sheetId: string, revisionId: string): string {
  assertFirestoreDocumentId(revisionId, "revisionId");
  return publicPlanPath(sheetId) + "/revisions/" + revisionId;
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

function flatPrescriptionFields(
  prescription: { sets?: number; load?: LoadPrescription; target?: ExecutionTarget },
): StoredDocument {
  const fields: StoredDocument = {};
  if (prescription.sets !== undefined) fields.sets = prescription.sets;
  if (prescription.load) {
    fields.loadKind = prescription.load.kind;
    fields.loadKg = prescription.load.kind === "fixed"
      ? prescription.load.kg
      : prescription.load.referenceKg;
  }
  if (prescription.target) {
    fields.targetKind = prescription.target.kind;
    if (prescription.target.kind === "repetitions") fields.targetValue = prescription.target.count;
    if (prescription.target.kind === "duration") fields.targetValue = prescription.target.seconds;
  }
  return fields;
}

function placementDocument(
  circuitId: string,
  placement: PublicWorkoutSheetView["circuits"][number]["placements"][number],
  order: number,
): StoredDocument {
  const data: StoredDocument = {
    id: placement.id,
    circuitId,
    order,
    exerciseId: placement.exercise.id,
    exerciseName: placement.exercise.name,
    executionKind: placement.exercise.execution.kind,
    hasPrescription: placement.prescription !== undefined,
  };
  if (placement.exercise.baseExercise) {
    data.baseExerciseId = placement.exercise.baseExercise.id;
    data.baseExerciseName = placement.exercise.baseExercise.name;
  }
  if (placement.prescription) {
    data.prescriptionKind = placement.prescription.kind;
    if (placement.prescription.kind === "single") {
      Object.assign(data, flatPrescriptionFields(placement.prescription));
    }
  }
  return data;
}

function readFlatPrescription(data: Record<string, unknown>): {
  sets?: number;
  load?: LoadPrescription;
  target?: ExecutionTarget;
} {
  const result: { sets?: number; load?: LoadPrescription; target?: ExecutionTarget } = {};
  if (data.sets !== undefined) result.sets = data.sets as number;
  if (data.loadKind === "fixed" && typeof data.loadKg === "number") {
    result.load = { kind: "fixed", kg: data.loadKg };
  } else if (data.loadKind === "drop-set" && typeof data.loadKg === "number") {
    result.load = { kind: "drop-set", referenceKg: data.loadKg, techniqueMarker: "drop-set" };
  } else if (data.loadKind !== undefined || data.loadKg !== undefined) {
    throw new Error("Stored public prescription has an invalid load.");
  }

  if (data.targetKind === "repetitions" && typeof data.targetValue === "number") {
    result.target = { kind: "repetitions", count: data.targetValue };
  } else if (data.targetKind === "duration" && typeof data.targetValue === "number") {
    result.target = { kind: "duration", seconds: data.targetValue };
  } else if (data.targetKind === "failure" && data.targetValue === undefined) {
    result.target = { kind: "failure" };
  } else if (data.targetKind !== undefined || data.targetValue !== undefined) {
    throw new Error("Stored public prescription has an invalid target.");
  }
  return result;
}

function readOrderedDocuments(
  documents: readonly { id: string; data: () => Record<string, unknown> }[],
  label: string,
): Array<{ id: string; data: Record<string, unknown> }> {
  const ordered = documents.map((document) => {
    const data = document.data();
    if (typeof data.order !== "number" || !Number.isInteger(data.order) || data.order < 0) {
      throw new Error(label + " order must be a non-negative integer.");
    }
    if (data.id !== document.id) {
      throw new Error(label + " document ID does not match its stored ID.");
    }
    return { id: document.id, data };
  }).sort((left, right) => (left.data.order as number) - (right.data.order as number));

  for (let index = 1; index < ordered.length; index += 1) {
    if (ordered[index - 1].data.order === ordered[index].data.order) {
      throw new Error(label + " order values must be unique.");
    }
  }
  return ordered;
}

async function readPublicPrescriptionSteps(
  db: Firestore,
  placementPath: string,
): Promise<ConjugatedExercisePrescription["steps"]> {
  const snapshot = await getDocs(collection(db, placementPath + "/prescriptionSteps"));
  const ordered = snapshot.docs.map((document) => {
    const data = document.data();
    if (data.stepId !== document.id || typeof data.order !== "number" || !Number.isInteger(data.order)) {
      throw new Error("Stored public prescription step identity or order is invalid.");
    }
    return { id: document.id, data };
  }).sort((left, right) => left.data.order - right.data.order);

  for (let index = 1; index < ordered.length; index += 1) {
    if (ordered[index - 1].data.order === ordered[index].data.order) {
      throw new Error("Stored public prescription step order values must be unique.");
    }
  }

  return ordered.map(({ id, data }) => ({
    stepId: id as ConjugatedExercisePrescription["steps"][number]["stepId"],
    ...readFlatPrescription(data),
  }));
}

async function readPublicPlacement(
  db: Firestore,
  revision: string,
  placementId: string,
  circuitId: string,
  order: number,
): Promise<PublicWorkoutSheetView["circuits"][number]["placements"][number]> {
  const path = revision + "/placements/" + placementId;
  const snapshot = await getDoc(doc(db, path));
  if (!snapshot.exists()) throw new Error("A public workout placement is missing: " + placementId);
  const data = snapshot.data();

  if (
    data.id !== placementId ||
    data.circuitId !== circuitId ||
    data.order !== order ||
    typeof data.exerciseId !== "string" ||
    typeof data.exerciseName !== "string" ||
    (data.executionKind !== "single" && data.executionKind !== "conjugated") ||
    typeof data.hasPrescription !== "boolean"
  ) {
    throw new Error("Stored public workout placement is malformed: " + placementId);
  }

  let execution: ExerciseExecutionDefinition;
  if (data.executionKind === "single") {
    execution = { kind: "single" };
  } else {
    const stepsSnapshot = await getDocs(collection(db, path + "/steps"));
    const orderedSteps = readOrderedDocuments(stepsSnapshot.docs, "Exercise step");
    if (orderedSteps.length < 2) throw new Error("A conjugated public exercise must have at least two steps.");
    execution = {
      kind: "conjugated",
      steps: orderedSteps.map(({ id, data: step }) => {
        if (typeof step.name !== "string") throw new Error("Public exercise step name is invalid.");
        if (step.instruction !== undefined && typeof step.instruction !== "string") {
          throw new Error("Public exercise step instruction is invalid.");
        }
        return {
          id: id as ExerciseStepId,
          name: step.name,
          ...(step.instruction === undefined ? {} : { instruction: step.instruction }),
        };
      }),
    };
  }

  const exercise = {
    id: data.exerciseId as ExerciseId,
    name: data.exerciseName,
    execution,
    ...(typeof data.baseExerciseId === "string" && typeof data.baseExerciseName === "string"
      ? {
          baseExercise: {
            id: data.baseExerciseId as ExerciseId,
            name: data.baseExerciseName,
          },
        }
      : {}),
  };

  let prescription: ExercisePrescription | undefined;
  if (data.hasPrescription) {
    if (data.prescriptionKind === "single" && execution.kind === "single") {
      prescription = { kind: "single", ...readFlatPrescription(data) };
    } else if (data.prescriptionKind === "conjugated" && execution.kind === "conjugated") {
      prescription = {
        kind: "conjugated",
        steps: await readPublicPrescriptionSteps(db, path),
      };
    } else {
      throw new Error("Stored public prescription does not match exercise execution.");
    }
  } else if (data.prescriptionKind !== undefined) {
    throw new Error("A placement without a prescription cannot store prescription details.");
  }

  return {
    id: placementId as PlacementId,
    exercise,
    ...(prescription ? { prescription } : {}),
  };
}

async function readPublicRevision(
  db: Firestore,
  sheetId: string,
  revisionId: string,
): Promise<PublicWorkoutSheetView["circuits"]> {
  const revision = revisionPath(sheetId, revisionId);
  const revisionSnapshot = await getDoc(doc(db, revision));
  if (
    !revisionSnapshot.exists() ||
    revisionSnapshot.data().id !== revisionId ||
    revisionSnapshot.data().status !== "published"
  ) {
    throw new Error("The public workout sheet revision is missing or malformed.");
  }

  const circuitsSnapshot = await getDocs(collection(db, revision + "/circuits"));
  const circuits = readOrderedDocuments(circuitsSnapshot.docs, "Public circuit");
  const placementsSnapshot = await getDocs(collection(db, revision + "/placements"));

  return Promise.all(circuits.map(async ({ id, data }) => {
    if (data.name !== undefined && typeof data.name !== "string") {
      throw new Error("Public circuit name is invalid.");
    }
    const circuitPlacements = readOrderedDocuments(
      placementsSnapshot.docs.filter((item) => item.data().circuitId === id),
      "Public placement",
    );
    const placements = await Promise.all(circuitPlacements.map(({ id: placementId, data: placement }) =>
      readPublicPlacement(db, revision, placementId, id, placement.order as number)
    ));
    return {
      id: id as PublicWorkoutSheetView["circuits"][number]["id"],
      ...(data.name === undefined ? {} : { name: data.name }),
      placements,
    };
  }));
}

async function commitPendingWrites(db: Firestore, writes: readonly PendingWrite[]): Promise<void> {
  for (let offset = 0; offset < writes.length; offset += MAX_BATCH_WRITES) {
    const batch = writeBatch(db);
    for (const write of writes.slice(offset, offset + MAX_BATCH_WRITES)) {
      batch.set(write.reference, write.data);
    }
    await batch.commit();
  }
}

function addFlatPrescriptionStepWrites(
  db: Firestore,
  placementPath: string,
  prescription: ConjugatedExercisePrescription,
  writes: PendingWrite[],
): void {
  prescription.steps.forEach((step, order) => {
    writes.push({
      reference: doc(db, placementPath + "/prescriptionSteps/" + step.stepId),
      data: {
        stepId: step.stepId,
        order,
        ...flatPrescriptionFields(step),
      },
    });
  });
}

export async function saveWorkoutSheet(
  db: Firestore,
  ownerId: OwnerId,
  sheet: WorkoutSheet,
): Promise<PublicWorkoutSheetView> {
  const exercisesSnapshot = await getDocs(collection(db, exercisesPath(ownerId)));
  const exercises = mapExerciseDocuments(exercisesSnapshot.docs);
  const projection = assertSheet(sheet, ownerId, exercises);

  const rootPath = publicPlanPath(sheet.id);
  const rootReference = doc(db, rootPath);
  const revisionId = doc(collection(db, rootPath + "/revisions")).id;
  const revision = revisionPath(sheet.id, revisionId);
  const writes: PendingWrite[] = [{
    reference: doc(db, revision),
    data: { id: revisionId, status: "pending" },
  }];

  projection.circuits.forEach((circuit, circuitOrder) => {
    const circuitPath = revision + "/circuits/" + circuit.id;
    writes.push({
      reference: doc(db, circuitPath),
      data: {
        id: circuit.id,
        order: circuitOrder,
        ...(circuit.name === undefined ? {} : { name: circuit.name }),
      },
    });

    circuit.placements.forEach((placement, placementOrder) => {
      const placementPath = revision + "/placements/" + placement.id;
      writes.push({
        reference: doc(db, placementPath),
        data: placementDocument(circuit.id, placement, placementOrder),
      });

      if (placement.exercise.execution.kind === "conjugated") {
        placement.exercise.execution.steps.forEach((step, stepOrder) => {
          writes.push({
            reference: doc(db, placementPath + "/steps/" + step.id),
            data: {
              id: step.id,
              order: stepOrder,
              name: step.name,
              ...(step.instruction === undefined ? {} : { instruction: step.instruction }),
            },
          });
        });
      }

      if (placement.prescription?.kind === "conjugated") {
        addFlatPrescriptionStepWrites(db, placementPath, placement.prescription, writes);
      }
    });
  });

  await commitPendingWrites(db, writes);

  // Serialize publication through the root document. Only remove the revision
  // that was current immediately before this transaction, never a concurrent writer's
  // newly staged or newly published revision.
  const previousRevisionId = await runTransaction(db, async (transaction) => {
    const currentRoot = await transaction.get(rootReference);
    let previousId: string | undefined;
    if (currentRoot.exists()) {
      const currentData = currentRoot.data();
      if (typeof currentData.revisionId !== "string" || !currentData.revisionId) {
        throw new Error("The existing public workout sheet root is malformed.");
      }
      assertFirestoreDocumentId(currentData.revisionId, "previous revisionId");
      previousId = currentData.revisionId;
    }

    const revisionReference = doc(db, revision);
    const revisionSnapshot = await transaction.get(revisionReference);
    if (!revisionSnapshot.exists() || revisionSnapshot.data().status !== "pending") {
      throw new Error("The staged public workout revision is missing or already published.");
    }

    transaction.set(doc(db, sheetsPath(ownerId) + "/" + sheet.id), sheet);
    transaction.update(revisionReference, { status: "published" });
    transaction.set(rootReference, {
      id: sheet.id,
      name: projection.name,
      revisionId,
    });
    return previousId && previousId !== revisionId ? previousId : undefined;
  });

  if (previousRevisionId) {
    await deletePublicRevision(db, sheet.id, previousRevisionId);
  }
  return projection;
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
  const rootReference = doc(db, publicPlanPath(sheetId));

  // A concurrent save may replace and clean the revision while it is being read.
  // Retry only when the root now points to a different revision.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const rootSnapshot = await getDoc(rootReference);
    if (!rootSnapshot.exists()) return null;
    const root = rootSnapshot.data();
    if (
      root.id !== sheetId ||
      typeof root.name !== "string" ||
      typeof root.revisionId !== "string" ||
      !root.revisionId
    ) {
      throw new Error("Stored public workout sheet root is malformed.");
    }

    try {
      const circuits = await readPublicRevision(db, sheetId, root.revisionId);
      const projection: PublicWorkoutSheetView = {
        id: sheetId as PublicWorkoutSheetView["id"],
        name: root.name,
        circuits,
      };
      const errors = validatePublicWorkoutSheetView(projection);
      if (errors.length > 0) {
        throw new Error("Invalid public workout sheet: " + errors.join("; "));
      }
      return projection;
    } catch (error) {
      const latestRoot = await getDoc(rootReference);
      if (!latestRoot.exists()) return null;
      if (latestRoot.data().revisionId !== root.revisionId) continue;
      throw error;
    }
  }

  throw new Error("The public workout sheet changed repeatedly while it was being read.");
}

export async function listPublicWorkoutSheets(
  db: Firestore,
): Promise<PublicWorkoutSheetView[]> {
  const snapshot = await getDocs(collection(db, "workoutPlans"));
  const projections = await Promise.all(snapshot.docs.map((item) =>
    getPublicWorkoutSheet(db, item.id)
  ));
  return projections.filter((item): item is PublicWorkoutSheetView => item !== null);
}

async function deletePublicRevision(
  db: Firestore,
  sheetId: string,
  revisionId: string,
): Promise<void> {
  const revision = revisionPath(sheetId, revisionId);
  const [circuitsSnapshot, placementsSnapshot] = await Promise.all([
    getDocs(collection(db, revision + "/circuits")),
    getDocs(collection(db, revision + "/placements")),
  ]);

  const nestedReferences = await Promise.all(placementsSnapshot.docs.map(async (placement) => {
    const placementPath = revision + "/placements/" + placement.id;
    const [stepsSnapshot, prescriptionStepsSnapshot] = await Promise.all([
      getDocs(collection(db, placementPath + "/steps")),
      getDocs(collection(db, placementPath + "/prescriptionSteps")),
    ]);
    return [
      ...stepsSnapshot.docs.map((item) => item.ref),
      ...prescriptionStepsSnapshot.docs.map((item) => item.ref),
    ];
  }));

  const references: DocumentReference[] = [
    doc(db, revision),
    ...circuitsSnapshot.docs.map((item) => item.ref),
    ...placementsSnapshot.docs.map((item) => item.ref),
    ...nestedReferences.flat(),
  ];

  for (let offset = 0; offset < references.length; offset += MAX_BATCH_WRITES) {
    const batch = writeBatch(db);
    for (const reference of references.slice(offset, offset + MAX_BATCH_WRITES)) {
      batch.delete(reference);
    }
    await batch.commit();
  }
}

export async function deleteWorkoutSheet(
  db: Firestore,
  ownerId: OwnerId,
  sheetId: string,
): Promise<void> {
  assertFirestoreDocumentId(sheetId, "sheetId");
  const batch = writeBatch(db);
  batch.delete(doc(db, sheetsPath(ownerId) + "/" + sheetId));
  batch.delete(doc(db, publicPlanPath(sheetId)));
  await batch.commit();

  // Deleting the public root does not cascade to Firestore subcollections.
  // Remove every revision explicitly so deleted sheets do not remain publicly readable.
  const revisions = await getDocs(collection(db, publicPlanPath(sheetId) + "/revisions"));
  for (const revision of revisions.docs) {
    await deletePublicRevision(db, sheetId, revision.id);
  }
}
