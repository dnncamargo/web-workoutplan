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

function conjugatedExercise() {
  return {
    id: "complex",
    name: "Complexo de força",
    relationship: { kind: "base" },
    execution: {
      kind: "conjugated",
      steps: [
        { id: "step-a", name: "Flexão", instruction: "Manter o tronco firme." },
        { id: "step-b", name: "Remada" },
      ],
    },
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

test("anonymous users can read public catalog and safe public workout documents", async () => {
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "exerciseLibrary/squat"), baseExercise());
    await setDoc(doc(db, "workoutPlans/plan-a"), {
      id: "plan-a",
      name: "Plan A",
      revisionId: "revision-a",
    });
    await setDoc(doc(db, "workoutPlans/plan-a/revisions/revision-a"), {
      id: "revision-a",
      status: "published",
    });
    await setDoc(doc(db, "workoutPlans/plan-a/revisions/revision-a/circuits/circuit-a"), {
      id: "circuit-a",
      order: 0,
      name: "Principal",
    });
    await setDoc(doc(db, "workoutPlans/plan-a/revisions/revision-stale"), {
      id: "revision-stale",
      status: "published",
    });
    await setDoc(doc(db, "workoutPlans/plan-a/revisions/revision-stale/circuits/circuit-stale"), {
      id: "circuit-stale",
      order: 0,
      name: "Obsolete",
    });
    await setDoc(doc(db, "workoutPlans/plan-a/revisions/revision-pending"), {
      id: "revision-pending",
      status: "pending",
    });
    await setDoc(doc(db, "workoutPlans/plan-a/revisions/revision-pending/circuits/circuit-pending"), {
      id: "circuit-pending",
      order: 0,
      name: "Not yet published",
    });
  });

  const anonymousDb = environment.unauthenticatedContext().firestore();
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const otherAccountDb = environment.authenticatedContext(otherUid).firestore();
  await assertSucceeds(getDoc(doc(anonymousDb, "exerciseLibrary/squat")));
  await assertSucceeds(getDocs(collection(anonymousDb, "exerciseLibrary")));
  await assertSucceeds(getDoc(doc(anonymousDb, "workoutPlans/plan-a")));
  await assertSucceeds(getDoc(doc(
    anonymousDb,
    "workoutPlans/plan-a/revisions/revision-a/circuits/circuit-a",
  )));
  await assertSucceeds(getDoc(doc(
    anonymousDb,
    "workoutPlans/plan-a/revisions/revision-stale",
  )));
  await assertSucceeds(getDoc(doc(
    anonymousDb,
    "workoutPlans/plan-a/revisions/revision-stale/circuits/circuit-stale",
  )));
  await assertFails(getDoc(doc(
    anonymousDb,
    "workoutPlans/plan-a/revisions/revision-pending",
  )));
  await assertFails(getDoc(doc(
    anonymousDb,
    "workoutPlans/plan-a/revisions/revision-pending/circuits/circuit-pending",
  )));
  await assertSucceeds(getDoc(doc(
    ownerDb,
    "workoutPlans/plan-a/revisions/revision-pending",
  )));
  await assertSucceeds(getDoc(doc(
    ownerDb,
    "workoutPlans/plan-a/revisions/revision-pending/circuits/circuit-pending",
  )));
  await assertSucceeds(getDocs(collection(anonymousDb, "workoutPlans")));
  await assertSucceeds(getDoc(doc(otherAccountDb, "exerciseLibrary/squat")));
  await assertSucceeds(getDoc(doc(otherAccountDb, "workoutPlans/plan-a")));
});


test("public revision subcollections become unreadable after the root is deleted", async () => {
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "workoutPlans/deleted-plan"), {
      id: "deleted-plan",
      name: "Deleted plan",
      revisionId: "revision-left-behind",
    });
    await setDoc(doc(db, "workoutPlans/deleted-plan/revisions/revision-left-behind"), {
      id: "revision-left-behind",
      status: "published",
    });
    await setDoc(doc(
      db,
      "workoutPlans/deleted-plan/revisions/revision-left-behind/circuits/circuit-left-behind",
    ), {
      id: "circuit-left-behind",
      order: 0,
      name: "Orphan",
    });
  });

  const anonymousDb = environment.unauthenticatedContext().firestore();
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const orphanRevision = doc(
    anonymousDb,
    "workoutPlans/deleted-plan/revisions/revision-left-behind",
  );
  const orphanCircuit = doc(
    anonymousDb,
    "workoutPlans/deleted-plan/revisions/revision-left-behind/circuits/circuit-left-behind",
  );

  await assertSucceeds(getDoc(orphanRevision));
  await assertSucceeds(getDoc(orphanCircuit));
  await assertSucceeds(deleteDoc(doc(ownerDb, "workoutPlans/deleted-plan")));
  await assertFails(getDoc(orphanRevision));
  await assertFails(getDoc(orphanCircuit));
  await assertSucceeds(getDoc(doc(
    ownerDb,
    "workoutPlans/deleted-plan/revisions/revision-left-behind",
  )));
  await assertSucceeds(getDoc(doc(
    ownerDb,
    "workoutPlans/deleted-plan/revisions/revision-left-behind/circuits/circuit-left-behind",
  )));
});

test("only the configured owner can write allowlisted public workout documents", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const plan = doc(ownerDb, "workoutPlans/plan-a");

  await assertSucceeds(setDoc(plan, {
    id: "plan-a",
    name: "Plan A",
    revisionId: "revision-a",
  }));
  await assertSucceeds(updateDoc(plan, {
    id: "plan-a",
    name: "Updated",
    revisionId: "revision-a",
  }));
  await assertSucceeds(deleteDoc(plan));

  await assertFails(setDoc(doc(ownerDb, "workoutPlans/with-owner"), {
    id: "with-owner",
    name: "Private data",
    revisionId: "revision-a",
    ownerId: ownerUid,
  }));
  await assertFails(setDoc(doc(ownerDb, "workoutPlans/wrong-id"), {
    id: "different-id",
    name: "Wrong identity",
    revisionId: "revision-a",
  }));
  await assertFails(setDoc(doc(ownerDb, "exerciseLibrary/owner-write"), baseExercise()));

  const revision = doc(ownerDb, "workoutPlans/plan-b/revisions/revision-b");
  await assertSucceeds(setDoc(revision, { id: "revision-b", status: "pending" }));
  await assertSucceeds(updateDoc(revision, { status: "published" }));
  await assertFails(updateDoc(revision, { status: "pending" }));
  await assertFails(setDoc(
    doc(ownerDb, "workoutPlans/plan-b/revisions/revision-published-direct"),
    { id: "revision-published-direct", status: "published" },
  ));
  await assertFails(setDoc(
    doc(ownerDb, "workoutPlans/plan-b/revisions/revision-b/circuits/circuit-b"),
    { id: "circuit-b", order: 0, ownerId: ownerUid },
  ));
  await assertFails(setDoc(
    doc(ownerDb, "workoutPlans/plan-b/revisions/revision-b/placements/placement-b"),
    {
      id: "placement-b",
      circuitId: "circuit-b",
      order: 0,
      exerciseId: "squat",
      exerciseName: "Agachamento",
      executionKind: "single",
      hasPrescription: false,
      ownerId: ownerUid,
    },
  ));
  await assertFails(setDoc(
    doc(ownerDb, "workoutPlans/plan-b/revisions/revision-b/placements/placement-b/steps/step-a"),
    { id: "step-a", order: 0, name: "Flexão", ownerId: ownerUid },
  ));
  await assertSucceeds(setDoc(
    doc(ownerDb, "workoutPlans/plan-b/revisions/revision-b/placements/conjugated"),
    {
      id: "conjugated",
      circuitId: "circuit-b",
      order: 1,
      exerciseId: "complex",
      exerciseName: "Complexo",
      executionKind: "conjugated",
      hasPrescription: true,
      prescriptionKind: "conjugated",
    },
  ));
  await assertFails(setDoc(
    doc(ownerDb, "workoutPlans/plan-b/revisions/revision-b/placements/conjugated/prescriptionSteps/step-a"),
    { stepId: "step-a", order: 0, sets: 3, ownerId: ownerUid },
  ));
});

test("anonymous and other accounts cannot write public documents", async () => {
  await environment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "workoutPlans/existing"), {
      id: "existing",
      name: "Existing plan",
      revisionId: "revision-existing",
    });
  });

  const anonymousDb = environment.unauthenticatedContext().firestore();
  const otherDb = environment.authenticatedContext(otherUid).firestore();

  await assertSucceeds(getDoc(doc(otherDb, "workoutPlans/existing")));
  await assertFails(setDoc(doc(anonymousDb, "workoutPlans/anonymous"), {
    id: "anonymous",
    name: "Anonymous",
    revisionId: "revision-anonymous",
  }));
  await assertFails(setDoc(doc(otherDb, "workoutPlans/other"), {
    id: "other",
    name: "Other",
    revisionId: "revision-other",
  }));
  await assertFails(updateDoc(doc(otherDb, "workoutPlans/existing"), {
    id: "existing",
    name: "Changed",
    revisionId: "revision-existing",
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
    revisionId: "revision-a",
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

test("saving sheets writes private source and flat public projection for simple and conjugated exercises", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  await saveExercise(ownerDb, ownerUid, baseExercise());
  await saveExercise(ownerDb, ownerUid, conjugatedExercise());

  const sheet = {
    id: "sheet-a",
    ownerId: ownerUid,
    name: "Treino A",
    circuits: [
      {
        id: "circuit-a",
        name: "Principal",
        placements: [
          { id: "placement-a", exerciseId: "squat", prescription: {
            kind: "single",
            sets: 3,
            load: { kind: "fixed", kg: 20.5 },
            target: { kind: "repetitions", count: 12 },
          } },
          { id: "placement-b", exerciseId: "complex", prescription: {
            kind: "conjugated",
            steps: [{
              stepId: "step-a",
              sets: 2,
              load: { kind: "drop-set", referenceKg: 10, techniqueMarker: "drop-set" },
              target: { kind: "failure" },
            }],
          } },
        ],
      },
    ],
  };

  const projection = await saveWorkoutSheet(ownerDb, ownerUid, sheet);
  assert.equal(projection.id, sheet.id);
  assert.equal("ownerId" in projection, false);
  assert.equal("ownerId" in projection.circuits[0].placements[0].exercise, false);

  const root = await getDoc(doc(ownerDb, "workoutPlans/sheet-a"));
  assert.deepEqual(Object.keys(root.data() ?? {}).sort(), ["id", "name", "revisionId"]);
  const revisionId = root.data()?.revisionId;
  assert.equal(typeof revisionId, "string");

  const publicSheet = await getPublicWorkoutSheet(ownerDb, sheet.id);
  assert.deepEqual(publicSheet, projection);
  assert.deepEqual((await listPublicWorkoutSheets(ownerDb)).map((item) => item.id), ["sheet-a"]);
  assert.equal(publicSheet?.circuits[0].placements[1].exercise.execution.kind, "conjugated");
  assert.equal(
    publicSheet?.circuits[0].placements[1].exercise.execution.kind === "conjugated"
      ? publicSheet.circuits[0].placements[1].exercise.execution.steps[0].instruction
      : undefined,
    "Manter o tronco firme.",
  );
  assert.deepEqual(
    publicSheet?.circuits[0].placements[1].prescription,
    sheet.circuits[0].placements[1].prescription,
  );

  const publicCircuit = await getDocs(collection(
    ownerDb,
    "workoutPlans/sheet-a/revisions/" + revisionId + "/circuits",
  ));
  assert.equal(publicCircuit.size, 1);
  assert.equal("ownerId" in (publicCircuit.docs[0].data()), false);

  const publicPlacements = await getDocs(collection(
    ownerDb,
    "workoutPlans/sheet-a/revisions/" + revisionId + "/placements",
  ));
  assert.equal(publicPlacements.size, 2);
  assert.equal(publicPlacements.docs.every((item) => !("ownerId" in item.data())), true);

  const anonymousDb = environment.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(anonymousDb, "workoutPlans/sheet-a")));
  await assertSucceeds(getDocs(collection(
    anonymousDb,
    "workoutPlans/sheet-a/revisions/" + revisionId + "/placements",
  )));
  const otherDb = environment.authenticatedContext(otherUid).firestore();
  await assertFails(getDoc(doc(otherDb, "users/" + ownerUid + "/workoutSheets/sheet-a")));

  await assert.rejects(deleteExercise(ownerDb, ownerUid, "squat"), /referenced by a workout sheet/);
  await deleteWorkoutSheet(ownerDb, ownerUid, sheet.id);
  assert.equal(await getPublicWorkoutSheet(ownerDb, sheet.id), null);
  assert.equal((await getDocs(collection(
    ownerDb,
    "workoutPlans/sheet-a/revisions",
  ))).size, 0);
});


test("concurrent saves preserve the revision selected by the public root", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  await saveExercise(ownerDb, ownerUid, baseExercise());

  const original = workoutSheet("sheet-concurrent", "placement-original");
  await saveWorkoutSheet(ownerDb, ownerUid, original);

  const nextA = { ...original, name: "Treino concorrente A" };
  const nextB = { ...original, name: "Treino concorrente B" };
  await Promise.all([
    saveWorkoutSheet(ownerDb, ownerUid, nextA),
    saveWorkoutSheet(ownerDb, ownerUid, nextB),
  ]);

  const root = await getDoc(doc(ownerDb, "workoutPlans/sheet-concurrent"));
  const revisionId = root.data()?.revisionId;
  assert.equal(typeof revisionId, "string");
  assert.equal(
    (await getDoc(doc(ownerDb, "workoutPlans/sheet-concurrent/revisions/" + revisionId))).exists(),
    true,
  );

  const publicSheet = await getPublicWorkoutSheet(ownerDb, "sheet-concurrent");
  assert.equal(publicSheet?.name, root.data()?.name);

  const revisions = await getDocs(collection(ownerDb, "workoutPlans/sheet-concurrent/revisions"));
  assert.deepEqual(revisions.docs.map((item) => item.id), [revisionId]);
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
