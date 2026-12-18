import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, beforeEach, test } from "node:test";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import {
  deleteExercise,
  listExercises,
  saveExercise,
} from "../src/features/exercises/data/firestore-repository.ts";
import {
  deleteWorkoutSheet,
  getPublicWorkoutSheet,
  listPublicWorkoutSheets,
  saveWorkoutSheet,
} from "../src/features/workouts/data/firestore-repository.ts";
import { createWorkoutSnapshot } from "../src/features/workouts/domain/model.ts";
import {
  completeActiveWorkoutManually,
  getActiveOccurrence,
  listCompletedOccurrences,
  reconcileActiveWorkout,
  selectWorkoutOccurrence,
  setOccurrenceExerciseMarker,
} from "../src/features/occurrences/data/firestore-repository.ts";

const projectId = "demo-workoutplan-rules";
const ownerUid = "owner-test-uid";
const otherUid = "other-test-uid";
const rules = await readFile(new URL("../firestore.rules", import.meta.url), "utf8");

function getLocalEmulatorAddress() {
  const address = process.env.FIRESTORE_EMULATOR_HOST;
  if (!address) {
    throw new Error(
      "Testes de regras precisam do Firestore Emulator via npm run test:firestore.",
    );
  }

  const url = new URL("http://" + address);
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  if (!["127.0.0.1", "localhost", "::1"].includes(hostname)) {
    throw new Error("Testes de regras aceitam somente um emulador local.");
  }

  const port = Number(url.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Endereço local do Firestore Emulator inválido.");
  }

  return { host: hostname, port };
}

const { host, port } = getLocalEmulatorAddress();
const environment = await initializeTestEnvironment({
  projectId,
  firestore: { host, port, rules },
});

async function configureOwner() {
  await environment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "appConfig/owner"), { uid: ownerUid });
  });
}

function baseExercise() {
  return {
    id: "squat",
    name: "Agachamento",
    relationship: { kind: "base" },
    execution: { kind: "single" },
  };
}

function workoutSheet(id, placementId) {
  return {
    id,
    ownerId: ownerUid,
    name: id === "sheet-a" ? "Treino A" : "Treino B",
    circuits: [{
      id: "circuit-" + id,
      name: "Principal",
      placements: [{ id: placementId, exerciseId: "squat" }],
    }],
  };
}

beforeEach(async () => {
  assert.equal(projectId.startsWith("demo-"), true);
  await environment.clearFirestore();
  await configureOwner();
});

after(async () => {
  await environment.cleanup();
});

test("anonymous users can read public exercise catalog and public workout projections", async () => {
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "exerciseLibrary/squat"), baseExercise());
    await setDoc(doc(db, "workoutPlans/plan-a"), {
      id: "plan-a",
      name: "Plan A",
      circuits: [],
    });
  });

  const anonymousDb = environment.unauthenticatedContext().firestore();
  const otherAccountDb = environment.authenticatedContext(otherUid).firestore();
  await assertSucceeds(getDoc(doc(anonymousDb, "exerciseLibrary/squat")));
  await assertSucceeds(getDocs(collection(anonymousDb, "exerciseLibrary")));
  await assertSucceeds(getDoc(doc(anonymousDb, "workoutPlans/plan-a")));
  await assertSucceeds(getDocs(collection(anonymousDb, "workoutPlans")));
  await assertSucceeds(getDoc(doc(otherAccountDb, "exerciseLibrary/squat")));
  await assertSucceeds(getDoc(doc(otherAccountDb, "workoutPlans/plan-a")));
});

test("only the configured owner can write safe public workout projections", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const plan = doc(ownerDb, "workoutPlans/plan-a");

  await assertSucceeds(setDoc(plan, { id: "plan-a", name: "Plan A", circuits: [] }));
  await assertSucceeds(updateDoc(plan, { id: "plan-a", name: "Updated", circuits: [] }));
  await assertSucceeds(deleteDoc(plan));

  await assertFails(setDoc(doc(ownerDb, "workoutPlans/with-owner"), {
    id: "with-owner",
    name: "Private data",
    circuits: [],
    ownerId: ownerUid,
  }));
  await assertFails(setDoc(doc(ownerDb, "workoutPlans/wrong-id"), {
    id: "different-id",
    name: "Wrong identity",
    circuits: [],
  }));
  await assertFails(setDoc(doc(ownerDb, "exerciseLibrary/owner-write"), baseExercise()));
});

test("anonymous and other accounts cannot write public documents", async () => {
  await environment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "workoutPlans/existing"), {
      id: "existing",
      name: "Existing plan",
      circuits: [],
    });
  });

  const anonymousDb = environment.unauthenticatedContext().firestore();
  const otherDb = environment.authenticatedContext(otherUid).firestore();

  await assertSucceeds(getDoc(doc(otherDb, "workoutPlans/existing")));
  await assertFails(setDoc(doc(anonymousDb, "workoutPlans/anonymous"), {
    id: "anonymous",
    name: "Anonymous",
    circuits: [],
  }));
  await assertFails(setDoc(doc(otherDb, "workoutPlans/other"), {
    id: "other",
    name: "Other",
    circuits: [],
  }));
  await assertFails(updateDoc(doc(otherDb, "workoutPlans/existing"), {
    id: "existing",
    name: "Changed",
    circuits: [],
  }));
  await assertFails(deleteDoc(doc(otherDb, "workoutPlans/existing")));
  await assertFails(setDoc(doc(otherDb, "exerciseLibrary/not-allowed"), baseExercise()));
});

test("the owner can access private records only under the matching UID", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const ownerPaths = [
    "users/" + ownerUid,
    "users/" + ownerUid + "/exercises/squat",
    "users/" + ownerUid + "/workoutSheets/sheet-a",
    "users/" + ownerUid + "/workoutOccurrences/occurrence-a",
    "users/" + ownerUid + "/activeWorkout/current",
  ];

  for (const path of ownerPaths) {
    await assertSucceeds(setDoc(doc(ownerDb, path), { privateValue: true }));
    await assertSucceeds(getDoc(doc(ownerDb, path)));
  }

  const otherDb = environment.authenticatedContext(otherUid).firestore();
  await assertFails(getDoc(doc(otherDb, "users/" + ownerUid + "/exercises/squat")));
  await assertFails(setDoc(doc(otherDb, "users/" + otherUid + "/exercises/squat"), {
    privateValue: true,
  }));
  await assertFails(getDoc(doc(ownerDb, "users/" + otherUid + "/workoutSheets/sheet-a")));
});

test("anonymous users cannot access private data", async () => {
  await environment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "users/" + ownerUid + "/workoutOccurrences/occurrence-a"), {
      privateValue: true,
    });
  });

  const db = environment.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, "users/" + ownerUid + "/workoutOccurrences/occurrence-a")));
  await assertFails(setDoc(doc(db, "users/" + ownerUid + "/exercises/squat"), {
    privateValue: true,
  }));
});

test("missing owner configuration denies private access and administrative writes", async () => {
  await environment.clearFirestore();
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();

  await assertFails(setDoc(doc(ownerDb, "workoutPlans/plan-a"), {
    id: "plan-a",
    name: "Plan A",
    circuits: [],
  }));
  await assertFails(setDoc(doc(ownerDb, "users/" + ownerUid + "/exercises/squat"), baseExercise()));
  await assertFails(getDoc(doc(ownerDb, "users/" + ownerUid + "/workoutSheets/sheet-a")));
});

test("clients cannot access appConfig or paths without explicit rules", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const appConfig = doc(ownerDb, "appConfig/owner");

  await assertFails(getDoc(appConfig));
  await assertFails(getDocs(collection(ownerDb, "appConfig")));
  await assertFails(setDoc(doc(ownerDb, "appConfig/other"), { uid: otherUid }));
  await assertFails(updateDoc(appConfig, { uid: otherUid }));
  await assertFails(deleteDoc(appConfig));
  await assertFails(getDoc(doc(ownerDb, "admin/secrets")));
  await assertFails(setDoc(doc(ownerDb, "admin/secrets"), { value: "blocked" }));
});

test("exercise persistence is private, validates variations, and protects referenced bases", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const variation = {
    id: "goblet",
    name: "Agachamento goblet",
    relationship: { kind: "variation", baseExerciseId: "squat" },
    execution: { kind: "single" },
  };

  await saveExercise(ownerDb, ownerUid, baseExercise());
  await saveExercise(ownerDb, ownerUid, variation);
  const exercises = await listExercises(ownerDb, ownerUid);
  assert.deepEqual(exercises.map((item) => item.id).sort(), ["goblet", "squat"]);
  await assert.rejects(deleteExercise(ownerDb, ownerUid, "squat"), /Invalid exercise collection/);

  const otherDb = environment.authenticatedContext(otherUid).firestore();
  await assertFails(getDoc(doc(otherDb, "users/" + ownerUid + "/exercises/squat")));
});

test("saving a workout sheet atomically stores its private source and safe public projection", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  await saveExercise(ownerDb, ownerUid, baseExercise());

  const sheet = workoutSheet("sheet-a", "placement-a");
  const projection = await saveWorkoutSheet(ownerDb, ownerUid, sheet);
  assert.equal(projection.id, sheet.id);
  assert.equal("ownerId" in projection, false);
  assert.equal("ownerId" in projection.circuits[0].placements[0].exercise, false);

  const publicSheet = await getPublicWorkoutSheet(ownerDb, sheet.id);
  assert.equal(publicSheet?.name, sheet.name);
  assert.deepEqual((await listPublicWorkoutSheets(ownerDb)).map((item) => item.id), ["sheet-a"]);

  const anonymousDb = environment.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(anonymousDb, "workoutPlans/sheet-a")));
  const otherDb = environment.authenticatedContext(otherUid).firestore();
  await assertFails(getDoc(doc(otherDb, "users/" + ownerUid + "/workoutSheets/sheet-a")));

  await assert.rejects(deleteExercise(ownerDb, ownerUid, "squat"), /referenced by a workout sheet/);
  await deleteWorkoutSheet(ownerDb, ownerUid, sheet.id);
  assert.equal(await getPublicWorkoutSheet(ownerDb, sheet.id), null);
});

test("occurrence transactions serialize the active workout and preserve completion history", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  await saveExercise(ownerDb, ownerUid, baseExercise());
  const sheetA = workoutSheet("sheet-a", "placement-a");
  const sheetB = workoutSheet("sheet-b", "placement-b");
  await saveWorkoutSheet(ownerDb, ownerUid, sheetA);
  await saveWorkoutSheet(ownerDb, ownerUid, sheetB);
  const snapshotA = createWorkoutSnapshot(sheetA, [baseExercise()]);
  const snapshotB = createWorkoutSnapshot(sheetB, [baseExercise()]);

  const first = await selectWorkoutOccurrence(ownerDb, {
    ownerId: ownerUid,
    workoutSheetId: sheetA.id,
    occurrenceId: "occurrence-a",
    selectedOn: "2026-12-18",
    selectedAt: "2026-12-18T11:00:00Z",
    snapshot: snapshotA,
  });
  assert.equal(first.kind, "created");

  const resumed = await selectWorkoutOccurrence(ownerDb, {
    ownerId: ownerUid,
    workoutSheetId: sheetA.id,
    occurrenceId: "unused-id",
    selectedOn: "2026-12-18",
    selectedAt: "2026-12-18T12:00:00Z",
    snapshot: snapshotA,
  });
  assert.equal(resumed.kind, "reused");
  assert.equal(resumed.active.id, "occurrence-a");

  const confirmation = await selectWorkoutOccurrence(ownerDb, {
    ownerId: ownerUid,
    workoutSheetId: sheetB.id,
    occurrenceId: "occurrence-b",
    selectedOn: "2026-12-18",
    selectedAt: "2026-12-18T12:10:00Z",
    snapshot: snapshotB,
  });
  assert.equal(confirmation.kind, "confirmation-required");

  const replacement = await selectWorkoutOccurrence(ownerDb, {
    ownerId: ownerUid,
    workoutSheetId: sheetB.id,
    occurrenceId: "occurrence-b",
    selectedOn: "2026-12-18",
    selectedAt: "2026-12-18T12:10:00Z",
    snapshot: snapshotB,
    confirmReplacement: true,
  });
  assert.equal(replacement.kind, "replaced");
  assert.equal(replacement.active.id, "occurrence-b");
  assert.equal(replacement.previous?.state, "replaced");

  const oldOccurrence = await getDoc(doc(ownerDb, "users/" + ownerUid + "/workoutOccurrences/occurrence-a"));
  assert.equal(oldOccurrence.data()?.state, "replaced");
  assert.equal((await getActiveOccurrence(ownerDb, ownerUid))?.id, "occurrence-b");

  await setOccurrenceExerciseMarker(ownerDb, ownerUid, "occurrence-b", "placement-b", "completed");
  const completed = await completeActiveWorkoutManually(ownerDb, ownerUid, "2026-12-18");
  assert.equal(completed?.state, "completed");
  assert.equal(completed?.completionSource, "manual");
  assert.equal(await getActiveOccurrence(ownerDb, ownerUid), null);

  const corrected = await setOccurrenceExerciseMarker(
    ownerDb,
    ownerUid,
    "occurrence-b",
    "placement-b",
    "partial",
  );
  assert.equal(corrected.state, "completed");
  assert.equal(corrected.exerciseMarkers["placement-b"], "partial");

  const automatic = await selectWorkoutOccurrence(ownerDb, {
    ownerId: ownerUid,
    workoutSheetId: sheetA.id,
    occurrenceId: "occurrence-auto",
    selectedOn: "2026-12-17",
    selectedAt: "2026-12-17T11:00:00Z",
    snapshot: snapshotA,
  });
  assert.equal(automatic.kind, "created");
  const reconciled = await reconcileActiveWorkout(ownerDb, ownerUid, "2026-12-18");
  assert.equal(reconciled?.state, "completed");
  assert.equal(reconciled?.completionSource, "automatic");
  assert.equal(reconciled?.completedOn, "2026-12-18");
  assert.equal(await reconcileActiveWorkout(ownerDb, ownerUid, "2026-12-19"), null);

  const history = await listCompletedOccurrences(ownerDb, ownerUid);
  assert.equal(history.length, 2);
  assert.equal(history.some((item) => item.id === "occurrence-b"), true);
  assert.equal(history.some((item) => item.id === "occurrence-auto"), true);
});

test("concurrent workout selections leave exactly one active occurrence", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  await saveExercise(ownerDb, ownerUid, baseExercise());
  const sheetA = workoutSheet("sheet-a", "placement-a");
  const sheetB = workoutSheet("sheet-b", "placement-b");
  await saveWorkoutSheet(ownerDb, ownerUid, sheetA);
  await saveWorkoutSheet(ownerDb, ownerUid, sheetB);
  const snapshotA = createWorkoutSnapshot(sheetA, [baseExercise()]);
  const snapshotB = createWorkoutSnapshot(sheetB, [baseExercise()]);

  await Promise.all([
    selectWorkoutOccurrence(ownerDb, {
      ownerId: ownerUid,
      workoutSheetId: sheetA.id,
      occurrenceId: "parallel-a",
      selectedOn: "2026-12-18",
      selectedAt: "2026-12-18T10:00:00Z",
      snapshot: snapshotA,
      confirmReplacement: true,
    }),
    selectWorkoutOccurrence(ownerDb, {
      ownerId: ownerUid,
      workoutSheetId: sheetB.id,
      occurrenceId: "parallel-b",
      selectedOn: "2026-12-18",
      selectedAt: "2026-12-18T10:00:01Z",
      snapshot: snapshotB,
      confirmReplacement: true,
    }),
  ]);

  const occurrences = await getDocs(collection(ownerDb, "users/" + ownerUid + "/workoutOccurrences"));
  const active = occurrences.docs.filter((item) => item.data().state === "active");
  assert.equal(active.length, 1);
  const pointer = await getDoc(doc(ownerDb, "users/" + ownerUid + "/activeWorkout/current"));
  assert.equal(pointer.data()?.occurrenceId, active[0].id);
});
