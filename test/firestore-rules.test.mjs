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
  writeBatch,
  Timestamp,
} from "firebase/firestore";
import {
  deleteExercise,
  listExercises,
  saveExercise,
} from "../src/features/exercises/data/firestore-repository.ts";
import {
  createHumanEditVersion,
  getExerciseEnrichment,
} from "../src/features/enrichment/data/firestore-repository.ts";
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
    primaryClassification: { kind: "muscle-group", name: "Quadríceps femoral" },
    execution: { kind: "single" },
  };
}

function conjugatedExercise() {
  return {
    id: "complex",
    name: "Complexo de força",
    primaryClassification: { kind: "muscle-group", name: "Peitoral maior" },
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
    { path: "users/" + ownerUid, data: { privateValue: true } },
    { path: "users/" + ownerUid + "/exercises/squat", data: baseExercise() },
    { path: "users/" + ownerUid + "/workoutSheets/sheet-a", data: { privateValue: true } },
    { path: "users/" + ownerUid + "/workoutOccurrences/occurrence-a", data: { privateValue: true } },
    { path: "users/" + ownerUid + "/activeWorkout/current", data: { privateValue: true } },
  ];

  for (const { path, data } of ownerPaths) {
    await assertSucceeds(setDoc(doc(ownerDb, path), data));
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

test("new private exercise writes require classification and reject legacy relationship fields", async () => {
  await configureOwner();
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const valid = baseExercise();
  await assertSucceeds(setDoc(doc(ownerDb, "users/" + ownerUid + "/exercises/" + valid.id), valid));

  const unclassified = { ...baseExercise(), id: "unclassified" };
  delete unclassified.primaryClassification;
  await assertFails(setDoc(doc(ownerDb, "users/" + ownerUid + "/exercises/unclassified"), unclassified));

  const legacyWrite = { ...baseExercise(), id: "legacy-write", relationship: { kind: "base" } };
  await assertFails(setDoc(doc(ownerDb, "users/" + ownerUid + "/exercises/legacy-write"), legacyWrite));
  await assert.rejects(saveExercise(ownerDb, ownerUid, unclassified), /primaryClassification is required/);
  await assert.rejects(saveExercise(ownerDb, ownerUid, legacyWrite), /relationship is legacy/);
});

test("legacy exercises remain readable but cannot be rewritten with the old relationship contract", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const legacyBase = {
    id: "squat",
    name: "Agachamento",
    relationship: { kind: "base" },
    execution: { kind: "single" },
  };
  const legacyVariation = {
    id: "goblet",
    name: "Agachamento goblet",
    relationship: { kind: "variation", baseExerciseId: "squat" },
    execution: { kind: "single" },
  };

  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "users/" + ownerUid + "/exercises/squat"), legacyBase);
    await setDoc(doc(db, "users/" + ownerUid + "/exercises/goblet"), legacyVariation);
  });

  const exercises = await listExercises(ownerDb, ownerUid);
  assert.deepEqual(exercises.map((item) => item.id).sort(), ["goblet", "squat"]);
  await assert.rejects(saveExercise(ownerDb, ownerUid, legacyVariation), /relationship is legacy/);
  assert.equal(await deleteExercise(ownerDb, ownerUid, "squat"), true);
  const otherDb = environment.authenticatedContext(otherUid).firestore();
  await assertFails(getDoc(doc(otherDb, "users/" + ownerUid + "/exercises/goblet")));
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
  const firstPlacement = publicPlacements.docs.find((item) => item.id === "placement-a");
  assert.ok(firstPlacement);
  assert.equal("baseExerciseId" in firstPlacement.data(), false);
  assert.equal("baseExerciseName" in firstPlacement.data(), false);
  await assertFails(setDoc(firstPlacement.ref, {
    ...firstPlacement.data(),
    baseExerciseId: "legacy-base",
    baseExerciseName: "Agrupamento legado",
  }));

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


test("unlisted user paths are denied while existing private paths remain owner-only", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const anonymousDb = environment.unauthenticatedContext().firestore();
  const otherDb = environment.authenticatedContext(otherUid).firestore();

  await assertFails(getDoc(doc(ownerDb, "users/" + ownerUid + "/unlisted/private")));
  await assertFails(setDoc(doc(ownerDb, "users/" + ownerUid + "/unlisted/private"), { value: true }));
  await assertFails(getDoc(doc(anonymousDb, "users/" + ownerUid + "/exercises/squat")));
  await assertFails(getDoc(doc(otherDb, "users/" + ownerUid + "/exercises/squat")));
});

test("research reservation and daily/monthly quotas require one atomic linked transition", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  await saveExercise(ownerDb, ownerUid, baseExercise());

  const exerciseId = "squat";
  const requestId = "a".repeat(64);
  const base = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;
  const rootRef = doc(ownerDb, base);
  const requestRef = doc(ownerDb, base + "/requests/" + requestId);
  const now = Timestamp.fromDate(new Date("2026-12-19T12:00:00.000Z"));
  const reservationLease = Timestamp.fromDate(new Date("2026-12-19T12:00:30.000Z"));

  const reserveBatch = writeBatch(ownerDb);
  reserveBatch.set(rootRef, {
    schemaVersion: 1,
    exerciseId,
    latestVersionId: null,
    latestVersionNumber: 0,
    activeRequestId: requestId,
    activeRequestLeaseExpiresAt: reservationLease,
    lastDecisionSequence: 0,
    lastDecisionId: null,
    reviewProjection: null,
    createdAt: now,
    updatedAt: now,
  });
  reserveBatch.set(requestRef, {
    schemaVersion: 1,
    operation: "research",
    exerciseId,
    status: "reserved",
    idempotencyKeyHash: "b".repeat(64),
    requestFingerprint: "c".repeat(64),
    exerciseSnapshotHash: "d".repeat(64),
    createdAt: now,
    updatedAt: now,
    reservedAt: now,
    startedAt: null,
    finishedAt: null,
    leaseExpiresAt: reservationLease,
    model: "deepseek/deepseek-v4.1-flash-1214",
    promptVersion: "exercise-research-v1",
    resultVersionId: null,
    usage: null,
    failure: null,
    usageDayId: null,
    usageMonthId: null,
  });
  await assertSucceeds(reserveBatch.commit());

  const dayId = "day-2026-12-19";
  const monthId = "month-2026-12";
  const startedAt = Timestamp.fromDate(new Date("2026-12-19T12:00:05.000Z"));
  const runningLease = Timestamp.fromDate(new Date("2026-12-19T12:03:05.000Z"));
  const dayRef = doc(ownerDb, "users/" + ownerUid + "/exerciseEnrichmentUsage/" + dayId);
  const monthRef = doc(ownerDb, "users/" + ownerUid + "/exerciseEnrichmentUsage/" + monthId);

  const startBatch = writeBatch(ownerDb);
  startBatch.update(requestRef, {
    status: "running",
    startedAt,
    updatedAt: startedAt,
    leaseExpiresAt: runningLease,
    usageDayId: dayId,
    usageMonthId: monthId,
  });
  startBatch.update(rootRef, {
    activeRequestLeaseExpiresAt: runningLease,
    updatedAt: startedAt,
  });
  startBatch.set(dayRef, {
    periodType: "day",
    periodKey: "2026-12-19",
    startedCount: 1,
    updatedAt: startedAt,
    lastRequestId: requestId,
    lastExerciseId: exerciseId,
    lastStartedAt: startedAt,
  });
  startBatch.set(monthRef, {
    periodType: "month",
    periodKey: "2026-12",
    startedCount: 1,
    updatedAt: startedAt,
    lastRequestId: requestId,
    lastExerciseId: exerciseId,
    lastStartedAt: startedAt,
  });
  await assertSucceeds(startBatch.commit());

  await assertFails(updateDoc(dayRef, { startedCount: 2 }));
  const otherDb = environment.authenticatedContext(otherUid).firestore();
  const anonymousDb = environment.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(otherDb, "users/" + ownerUid + "/exerciseEnrichmentUsage/" + dayId)));
  await assertFails(getDoc(doc(anonymousDb, "users/" + ownerUid + "/exerciseEnrichmentUsage/" + monthId)));
});

test("successful research publishes immutable version documents atomically", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  await saveExercise(ownerDb, ownerUid, baseExercise());

  const exerciseId = "squat";
  const requestId = "1".repeat(64);
  const versionId = "version-a";
  const base = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;
  const rootRef = doc(ownerDb, base);
  const requestRef = doc(ownerDb, base + "/requests/" + requestId);
  const versionRef = doc(ownerDb, base + "/versions/" + versionId);
  const claimRef = doc(ownerDb, base + "/versions/" + versionId + "/claims/claim-a");
  const sourceRef = doc(ownerDb, base + "/versions/" + versionId + "/sources/source-a");

  const reservedAt = Timestamp.fromDate(new Date("2026-12-19T12:00:00.000Z"));
  const reservedLease = Timestamp.fromDate(new Date("2026-12-19T12:00:30.000Z"));
  const startedAt = Timestamp.fromDate(new Date("2026-12-19T12:00:05.000Z"));
  const runningLease = Timestamp.fromDate(new Date("2026-12-19T12:03:05.000Z"));
  const finishedAt = Timestamp.fromDate(new Date("2026-12-19T12:00:20.000Z"));
  const dayId = "day-2026-12-19";
  const monthId = "month-2026-12";

  const reserveBatch = writeBatch(ownerDb);
  reserveBatch.set(rootRef, {
    schemaVersion: 1,
    exerciseId,
    latestVersionId: null,
    latestVersionNumber: 0,
    activeRequestId: requestId,
    activeRequestLeaseExpiresAt: reservedLease,
    lastDecisionSequence: 0,
    lastDecisionId: null,
    reviewProjection: null,
    createdAt: reservedAt,
    updatedAt: reservedAt,
  });
  reserveBatch.set(requestRef, {
    schemaVersion: 1,
    operation: "research",
    exerciseId,
    status: "reserved",
    idempotencyKeyHash: "2".repeat(64),
    requestFingerprint: "3".repeat(64),
    exerciseSnapshotHash: "4".repeat(64),
    createdAt: reservedAt,
    updatedAt: reservedAt,
    reservedAt,
    startedAt: null,
    finishedAt: null,
    leaseExpiresAt: reservedLease,
    model: "deepseek/deepseek-v4.1-flash-1214",
    promptVersion: "exercise-research-v1",
    resultVersionId: null,
    usage: null,
    failure: null,
    usageDayId: null,
    usageMonthId: null,
  });
  await assertSucceeds(reserveBatch.commit());

  const startBatch = writeBatch(ownerDb);
  startBatch.update(requestRef, {
    status: "running",
    startedAt,
    updatedAt: startedAt,
    leaseExpiresAt: runningLease,
    usageDayId: dayId,
    usageMonthId: monthId,
  });
  startBatch.update(rootRef, {
    activeRequestLeaseExpiresAt: runningLease,
    updatedAt: startedAt,
  });
  startBatch.set(doc(ownerDb, "users/" + ownerUid + "/exerciseEnrichmentUsage/" + dayId), {
    periodType: "day",
    periodKey: "2026-12-19",
    startedCount: 1,
    updatedAt: startedAt,
    lastRequestId: requestId,
    lastExerciseId: exerciseId,
    lastStartedAt: startedAt,
  });
  startBatch.set(doc(ownerDb, "users/" + ownerUid + "/exerciseEnrichmentUsage/" + monthId), {
    periodType: "month",
    periodKey: "2026-12",
    startedCount: 1,
    updatedAt: startedAt,
    lastRequestId: requestId,
    lastExerciseId: exerciseId,
    lastStartedAt: startedAt,
  });
  await assertSucceeds(startBatch.commit());

  const generation = {
    model: "deepseek/deepseek-v4.1-flash-1214",
    promptVersion: "exercise-research-v1",
    inputTokens: 100,
    outputTokens: 250,
    webSearchRequests: 2,
    requestId,
  };
  const publishBatch = writeBatch(ownerDb);
  publishBatch.set(versionRef, {
    schemaVersion: 1,
    versionId,
    exerciseId,
    versionNumber: 1,
    origin: "research",
    parentVersionId: null,
    exerciseNameAtGeneration: "Agachamento",
    exerciseSnapshotHash: "4".repeat(64),
    locale: "pt-BR",
    summary: "Resumo técnico.",
    limitations: [],
    generation,
    contentHash: "5".repeat(64),
    createdAt: finishedAt,
  });
  publishBatch.set(sourceRef, {
    id: "source-a",
    versionId,
    title: "Fonte acadêmica",
    url: "https://example.org/source",
    excerpt: "Trecho relevante.",
    accessedAt: finishedAt,
    licenseStatus: "not-assessed",
  });
  publishBatch.set(claimRef, {
    id: "claim-a",
    versionId,
    topic: "execution",
    statement: "Manter a coluna neutra.",
    evidenceSummary: "A fonte descreve a execução.",
    agentConfidence: "medium",
    sourceIds: ["source-a"],
    evidenceStatus: "linked",
  });
  publishBatch.update(requestRef, {
    status: "succeeded",
    updatedAt: finishedAt,
    finishedAt,
    leaseExpiresAt: null,
    resultVersionId: versionId,
    usage: generation,
    failure: null,
  });
  publishBatch.update(rootRef, {
    latestVersionId: versionId,
    latestVersionNumber: 1,
    activeRequestId: null,
    activeRequestLeaseExpiresAt: null,
    updatedAt: finishedAt,
    reviewProjection: {
      versionId,
      state: "not_started",
      itemCount: 1,
      pendingCount: 1,
      approvedCount: 0,
      rejectedCount: 0,
      flaggedCount: 0,
      itemStates: {},
      computedAt: finishedAt,
    },
  });
  await assertSucceeds(publishBatch.commit());

  await assertSucceeds(getDoc(versionRef));
  await assertSucceeds(getDoc(claimRef));
  await assertSucceeds(getDoc(sourceRef));
  await assertFails(updateDoc(versionRef, { summary: "Texto adulterado" }));
  await assertFails(deleteDoc(versionRef));
  await assertFails(updateDoc(claimRef, { statement: "Texto adulterado" }));
  await assertFails(deleteDoc(claimRef));
  await assertFails(updateDoc(sourceRef, { title: "Título adulterado" }));
  await assertFails(deleteDoc(sourceRef));

  const otherDb = environment.authenticatedContext(otherUid).firestore();
  const anonymousDb = environment.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(otherDb, base + "/versions/" + versionId)));
  await assertFails(getDoc(doc(anonymousDb, base + "/versions/" + versionId)));

  const decisionId = "decision-a";
  const decisionAt = Timestamp.fromDate(new Date("2026-12-19T12:01:00.000Z"));
  const decisionRef = doc(ownerDb, base + "/decisions/" + decisionId);
  const decisionBatch = writeBatch(ownerDb);
  decisionBatch.set(decisionRef, {
    sequence: 1,
    versionId,
    itemType: "claim",
    itemId: "claim-a",
    action: "approve",
    actorUid: ownerUid,
    createdAt: decisionAt,
  });
  decisionBatch.update(rootRef, {
    lastDecisionSequence: 1,
    lastDecisionId: decisionId,
    updatedAt: decisionAt,
    reviewProjection: {
      versionId,
      state: "completed",
      itemCount: 1,
      pendingCount: 0,
      approvedCount: 1,
      rejectedCount: 0,
      flaggedCount: 0,
      itemStates: { "claim:claim-a": "approved" },
      computedAt: decisionAt,
    },
  });
  await assertSucceeds(decisionBatch.commit());
  await assertSucceeds(getDoc(decisionRef));

  const secondDecisionAt = Timestamp.fromDate(new Date("2026-12-19T12:02:00.000Z"));
  const secondDecisionRef = doc(ownerDb, base + "/decisions/decision-b");
  const replaceDecisionBatch = writeBatch(ownerDb);
  replaceDecisionBatch.set(secondDecisionRef, {
    sequence: 2,
    versionId,
    itemType: "claim",
    itemId: "claim-a",
    action: "flag",
    flagCategory: "anatomy_biomechanics",
    actorUid: ownerUid,
    createdAt: secondDecisionAt,
  });
  replaceDecisionBatch.update(rootRef, {
    lastDecisionSequence: 2,
    lastDecisionId: "decision-b",
    updatedAt: secondDecisionAt,
    reviewProjection: {
      versionId,
      state: "completed",
      itemCount: 1,
      pendingCount: 0,
      approvedCount: 0,
      rejectedCount: 0,
      flaggedCount: 1,
      itemStates: { "claim:claim-a": "flagged" },
      computedAt: secondDecisionAt,
    },
  });
  await assertSucceeds(replaceDecisionBatch.commit());
  await assertFails(updateDoc(secondDecisionRef, { note: "Alteração indevida" }));
  await assertFails(deleteDoc(secondDecisionRef));

  const extraFieldDecisionAt = Timestamp.fromDate(new Date("2026-12-19T12:03:00.000Z"));
  const extraFieldDecisionRef = doc(ownerDb, base + "/decisions/decision-c");
  const extraFieldDecisionBatch = writeBatch(ownerDb);
  extraFieldDecisionBatch.set(extraFieldDecisionRef, {
    sequence: 3,
    versionId,
    itemType: "claim",
    itemId: "claim-a",
    action: "approve",
    actorUid: ownerUid,
    createdAt: extraFieldDecisionAt,
  });
  extraFieldDecisionBatch.update(rootRef, {
    lastDecisionSequence: 3,
    lastDecisionId: "decision-c",
    updatedAt: extraFieldDecisionAt,
    reviewProjection: {
      versionId,
      state: "completed",
      itemCount: 1,
      pendingCount: 0,
      approvedCount: 1,
      rejectedCount: 0,
      flaggedCount: 0,
      itemStates: { "claim:claim-a": "approved" },
      computedAt: extraFieldDecisionAt,
      unexpected: "field",
    },
  });
  await assertFails(extraFieldDecisionBatch.commit());

  const forgedProjectionBatch = writeBatch(ownerDb);
  forgedProjectionBatch.update(rootRef, {
    reviewProjection: {
      versionId,
      state: "completed",
      itemCount: 1,
      pendingCount: 0,
      approvedCount: 1,
      rejectedCount: 0,
      flaggedCount: 0,
      itemStates: { "claim:claim-a": "approved" },
      computedAt: secondDecisionAt,
    },
  });
  await assertFails(forgedProjectionBatch.commit());

  await assertFails(updateDoc(rootRef, { lastDecisionSequence: 3 }));

  const validationRunId = "f".repeat(64);
  const validationRunRef = doc(
    ownerDb,
    base + "/versions/" + versionId + "/validationRuns/" + validationRunId,
  );
  const validationRef = doc(
    ownerDb,
    base + "/versions/" + versionId + "/validations/" + validationRunId,
  );
  const validationStartedAt = Timestamp.fromMillis(Date.now() + 60_000);
  const validationLease = Timestamp.fromMillis(Date.now() + 10 * 60_000);
  const validationRunBatch = writeBatch(ownerDb);
  validationRunBatch.set(validationRunRef, {
    schemaVersion: 1,
    runId: validationRunId,
    validationId: validationRunId,
    versionId,
    contentHash: "5".repeat(64),
    status: "running",
    model: "qwen/qwen4-35b-a3b",
    promptVersion: "exercise-validation-v1",
    actorUid: ownerUid,
    createdAt: validationStartedAt,
    updatedAt: validationStartedAt,
    leaseExpiresAt: validationLease,
  });
  await assertSucceeds(validationRunBatch.commit());
  await assertSucceeds(getDoc(validationRunRef));

  const validationFinishedAt = Timestamp.fromMillis(Date.now() + 2 * 60_000);
  const validationFinishBatch = writeBatch(ownerDb);
  validationFinishBatch.set(validationRef, {
    runId: validationRunId,
    versionId,
    contentHash: "5".repeat(64),
    status: "completed",
    model: "qwen/qwen4-35b-a3b",
    promptVersion: "exercise-validation-v1",
    createdAt: validationFinishedAt,
    summary: "A afirmação tem suporte parcial.",
    limitations: ["A fonte não cobre todos os contextos."],
    claimAssessments: [{
      claimId: "claim-a",
      assessment: "partially_supported",
      summary: "A fonte sustenta apenas parte da afirmação.",
      sourceIds: ["source-a"],
    }],
    usage: {
      inputTokens: 300,
      outputTokens: 200,
      reportedCostUsd: 0.001,
    },
  });
  validationFinishBatch.update(validationRunRef, {
    status: "succeeded",
    updatedAt: validationFinishedAt,
    leaseExpiresAt: null,
  });
  await assertSucceeds(validationFinishBatch.commit());
  await assertSucceeds(getDoc(validationRef));
  await assertSucceeds(getDoc(validationRunRef));
  await assertFails(updateDoc(validationRef, { summary: "Parecer adulterado" }));
  await assertFails(deleteDoc(validationRef));
  await assertFails(updateDoc(validationRunRef, { status: "running" }));
  await assertFails(deleteDoc(validationRunRef));
  await assertFails(getDoc(doc(otherDb,
    base + "/versions/" + versionId + "/validations/" + validationRunId)));

  const indeterminateRunId = "c".repeat(64);
  const indeterminateRunRef = doc(
    ownerDb,
    base + "/versions/" + versionId + "/validationRuns/" + indeterminateRunId,
  );
  const indeterminateValidationRef = doc(
    ownerDb,
    base + "/versions/" + versionId + "/validations/" + indeterminateRunId,
  );
  const indeterminateStartedAt = Timestamp.fromMillis(Date.now() + 3 * 60_000);
  const indeterminateLease = Timestamp.fromMillis(Date.now() + 12 * 60_000);
  const indeterminateStart = writeBatch(ownerDb);
  indeterminateStart.set(indeterminateRunRef, {
    schemaVersion: 1,
    runId: indeterminateRunId,
    validationId: indeterminateRunId,
    versionId,
    contentHash: "5".repeat(64),
    status: "running",
    model: "qwen/qwen4-35b-a3b",
    promptVersion: "exercise-validation-v1",
    actorUid: ownerUid,
    createdAt: indeterminateStartedAt,
    updatedAt: indeterminateStartedAt,
    leaseExpiresAt: indeterminateLease,
  });
  await assertSucceeds(indeterminateStart.commit());

  const indeterminateFinishedAt = Timestamp.fromDate(new Date("2026-12-21T12:11:00.000Z"));
  const indeterminateFinish = writeBatch(ownerDb);
  indeterminateFinish.set(indeterminateValidationRef, {
    runId: indeterminateRunId,
    versionId,
    contentHash: "5".repeat(64),
    status: "failed",
    model: "qwen/qwen4-35b-a3b",
    promptVersion: "exercise-validation-v1",
    createdAt: indeterminateFinishedAt,
    summary: "Não foi possível confirmar a resposta do provedor.",
    limitations: ["validation_failed:provider_transport_indeterminate"],
    claimAssessments: [],
  });
  indeterminateFinish.update(indeterminateRunRef, {
    status: "indeterminate",
    updatedAt: indeterminateFinishedAt,
    leaseExpiresAt: null,
  });
  await assertSucceeds(indeterminateFinish.commit());
  await assertSucceeds(getDoc(indeterminateValidationRef));
  assert.equal((await getDoc(indeterminateRunRef)).data()?.status, "indeterminate");
  await assertFails(getDoc(doc(anonymousDb,
    base + "/versions/" + versionId + "/validationRuns/" + validationRunId)));

  const runWithoutResultId = "e".repeat(64);
  const runWithoutResultRef = doc(
    ownerDb,
    base + "/versions/" + versionId + "/validationRuns/" + runWithoutResultId,
  );
  const runWithoutResultBatch = writeBatch(ownerDb);
  runWithoutResultBatch.set(runWithoutResultRef, {
    schemaVersion: 1,
    runId: runWithoutResultId,
    validationId: runWithoutResultId,
    versionId,
    contentHash: "5".repeat(64),
    status: "running",
    model: "qwen/qwen4-35b-a3b",
    promptVersion: "exercise-validation-v1",
    actorUid: ownerUid,
    createdAt: validationStartedAt,
    updatedAt: validationStartedAt,
    leaseExpiresAt: validationLease,
  });
  await assertSucceeds(runWithoutResultBatch.commit());
  await assertFails(updateDoc(runWithoutResultRef, {
    status: "succeeded",
    updatedAt: validationFinishedAt,
    leaseExpiresAt: null,
  }));

  const validationWithoutRunId = "d".repeat(64);
  const orphanValidationRef = doc(
    ownerDb,
    base + "/versions/" + versionId + "/validations/" + validationWithoutRunId,
  );
  await assertFails(setDoc(orphanValidationRef, {
    runId: validationWithoutRunId,
    versionId,
    contentHash: "5".repeat(64),
    status: "failed",
    model: "qwen/qwen4-35b-a3b",
    promptVersion: "exercise-validation-v1",
    createdAt: validationFinishedAt,
    summary: "Falha.",
    limitations: ["validation_failed:provider_unavailable"],
    claimAssessments: [],
  }));
});

test("repository creates a human-edited version atomically and resets review without inheriting decisions", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const otherDb = environment.authenticatedContext(otherUid).firestore();
  const exerciseId = "squat";
  await saveExercise(ownerDb, ownerUid, baseExercise());

  const base = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;
  const versionId = "version-parent";
  const now = Timestamp.now();
  const generation = {
    model: "deepseek/deepseek-v4.1-flash-1214",
    promptVersion: "exercise-research-v1",
    inputTokens: 100,
    outputTokens: 250,
    webSearchRequests: 2,
    requestId: "a".repeat(64),
  };

  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const seed = writeBatch(db);
    seed.set(doc(db, base), {
      schemaVersion: 1,
      exerciseId,
      latestVersionId: versionId,
      latestVersionNumber: 1,
      activeRequestId: null,
      activeRequestLeaseExpiresAt: null,
      lastDecisionSequence: 1,
      lastDecisionId: "decision-before-edit",
      reviewProjection: {
        versionId,
        state: "in_progress",
        itemCount: 2,
        pendingCount: 1,
        approvedCount: 1,
        rejectedCount: 0,
        flaggedCount: 0,
        itemStates: { "claim:claim-a": "approved" },
        computedAt: now,
      },
      createdAt: now,
      updatedAt: now,
    });
    seed.set(doc(db, base + "/versions/" + versionId), {
      schemaVersion: 1,
      versionId,
      exerciseId,
      versionNumber: 1,
      origin: "research",
      parentVersionId: null,
      exerciseNameAtGeneration: "Agachamento",
      exerciseSnapshotHash: "b".repeat(64),
      locale: "pt-BR",
      summary: "Resumo original.",
      limitations: ["Limitação original."],
      generation,
      contentHash: "c".repeat(64),
      createdAt: now,
    });
    seed.set(doc(db, base + "/versions/" + versionId + "/claims/claim-a"), {
      id: "claim-a",
      versionId,
      topic: "execution",
      statement: "Manter a coluna neutra.",
      evidenceSummary: "A fonte descreve a execução.",
      agentConfidence: "medium",
      sourceIds: ["source-a"],
      evidenceStatus: "linked",
    });
    seed.set(doc(db, base + "/versions/" + versionId + "/sources/source-a"), {
      id: "source-a",
      versionId,
      title: "Fonte acadêmica",
      url: "https://example.org/source",
      excerpt: "Trecho relevante.",
      accessedAt: now,
      licenseStatus: "not-assessed",
    });
    seed.set(doc(db, base + "/versions/" + versionId + "/mediaCandidates/media-a"), {
      id: "media-a",
      versionId,
      kind: "video",
      title: "Demonstração",
      url: "https://example.org/video",
      sourceId: "source-a",
      reviewStatus: "pending-human-review",
      licenseStatus: "not-assessed",
    });
    seed.set(doc(db, base + "/decisions/decision-before-edit"), {
      sequence: 1,
      versionId,
      itemType: "claim",
      itemId: "claim-a",
      action: "approve",
      actorUid: ownerUid,
      createdAt: now,
    });
    await seed.commit();
  });

  const result = await createHumanEditVersion(ownerDb, {
    ownerUid,
    exerciseId,
    expectedVersionId: versionId,
    claimId: "claim-a",
    statement: "Manter o tronco alinhado durante toda a descida.",
    evidenceSummary: "A evidência descreve o alinhamento do tronco durante o movimento.",
  });

  assert.equal(result.versionNumber, 2);
  const view = await getExerciseEnrichment(ownerDb, ownerUid, exerciseId);
  assert.equal(view?.latestVersionId, result.versionId);
  assert.equal(view?.version?.origin, "human-edit");
  assert.equal(view?.version?.parentVersionId, versionId);
  assert.equal(view?.version?.createdByUid, ownerUid);
  assert.equal(view?.version?.editedClaimId, "claim-a");
  assert.equal(view?.reviewProjection?.state, "not_started");
  assert.equal(view?.reviewProjection?.pendingCount, 2);
  assert.equal(view?.reviewProjection?.approvedCount, 0);
  assert.equal(view?.reviewProjection?.itemStates && Object.keys(view.reviewProjection.itemStates).length, 0);

  assert.equal(view?.claims.length, 1);
  assert.notEqual(view?.claims[0]?.id, "claim-a");
  assert.equal(view?.claims[0]?.parentClaimId, "claim-a");
  assert.equal(view?.claims[0]?.statement, "Manter o tronco alinhado durante toda a descida.");
  assert.equal(view?.claims[0]?.evidenceSummary, "A evidência descreve o alinhamento do tronco durante o movimento.");

  assert.equal(view?.sources.length, 1);
  assert.equal(view?.sources[0]?.id, "source-a");
  assert.equal(view?.sources[0]?.url, "https://example.org/source");
  assert.equal(view?.mediaCandidates.length, 1);
  assert.notEqual(view?.mediaCandidates[0]?.id, "media-a");
  assert.equal(view?.mediaCandidates[0]?.parentMediaId, "media-a");
  assert.equal(view?.mediaCandidates[0]?.reviewStatus, "pending-human-review");

  const root = (await getDoc(doc(ownerDb, base))).data();
  assert.equal(root?.lastDecisionSequence, 1);
  assert.equal(root?.lastDecisionId, "decision-before-edit");
  assert.equal((await getDoc(doc(ownerDb, base + "/versions/" + versionId + "/claims/claim-a"))).data()?.statement, "Manter a coluna neutra.");
  await assertSucceeds(getDoc(doc(ownerDb, base + "/decisions/decision-before-edit")));
  await assertFails(getDoc(doc(otherDb, base + "/versions/" + result.versionId)));
});

test("concurrent human edits from the same parent cannot both publish", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const exerciseId = "squat";
  await saveExercise(ownerDb, ownerUid, baseExercise());

  const base = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;
  const versionId = "version-concurrent-parent";
  const now = Timestamp.now();
  const generation = {
    model: "deepseek/deepseek-v4.1-flash-1214",
    promptVersion: "exercise-research-v1",
    inputTokens: 10,
    outputTokens: 20,
    webSearchRequests: 1,
    requestId: "f".repeat(64),
  };
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const seed = writeBatch(db);
    seed.set(doc(db, base), {
      schemaVersion: 1,
      exerciseId,
      latestVersionId: versionId,
      latestVersionNumber: 1,
      activeRequestId: null,
      activeRequestLeaseExpiresAt: null,
      lastDecisionSequence: 0,
      lastDecisionId: null,
      reviewProjection: {
        versionId,
        state: "not_started",
        itemCount: 1,
        pendingCount: 1,
        approvedCount: 0,
        rejectedCount: 0,
        flaggedCount: 0,
        itemStates: {},
        computedAt: now,
      },
      createdAt: now,
      updatedAt: now,
    });
    seed.set(doc(db, base + "/versions/" + versionId), {
      schemaVersion: 1,
      versionId,
      exerciseId,
      versionNumber: 1,
      origin: "research",
      parentVersionId: null,
      exerciseNameAtGeneration: "Agachamento",
      exerciseSnapshotHash: "e".repeat(64),
      locale: "pt-BR",
      summary: "Resumo.",
      limitations: [],
      generation,
      contentHash: "d".repeat(64),
      createdAt: now,
    });
    seed.set(doc(db, base + "/versions/" + versionId + "/claims/claim-a"), {
      id: "claim-a",
      versionId,
      topic: "execution",
      statement: "Versão inicial.",
      evidenceSummary: "Evidência inicial.",
      agentConfidence: "medium",
      sourceIds: [],
      evidenceStatus: "insufficient",
    });
    await seed.commit();
  });

  const outcomes = await Promise.allSettled([
    createHumanEditVersion(ownerDb, {
      ownerUid, exerciseId, expectedVersionId: versionId, claimId: "claim-a",
      statement: "Edição concorrente A.", evidenceSummary: "Evidência A.",
    }),
    createHumanEditVersion(ownerDb, {
      ownerUid, exerciseId, expectedVersionId: versionId, claimId: "claim-a",
      statement: "Edição concorrente B.", evidenceSummary: "Evidência B.",
    }),
  ]);
  assert.equal(outcomes.filter((outcome) => outcome.status === "fulfilled").length, 1);
  assert.equal(outcomes.filter((outcome) => outcome.status === "rejected").length, 1);
  const root = (await getDoc(doc(ownerDb, base))).data();
  assert.equal(root?.latestVersionNumber, 2);
});

test("owner publishes human-edited versions atomically while preserving immutable provenance", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const otherDb = environment.authenticatedContext(otherUid).firestore();
  const exerciseId = "squat";
  await saveExercise(ownerDb, ownerUid, baseExercise());

  const base = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;
  const parentVersionId = "version-a";
  const newVersionId = "version-b";
  const now = Timestamp.now();
  const generation = {
    model: "deepseek/deepseek-v4.1-flash-1214",
    promptVersion: "exercise-research-v1",
    inputTokens: 100,
    outputTokens: 250,
    webSearchRequests: 2,
    requestId: "a".repeat(64),
  };

  await environment.withSecurityRulesDisabled(async (context) => {
    const adminDb = context.firestore();
    const seed = writeBatch(adminDb);
    seed.set(doc(adminDb, base), {
      schemaVersion: 1,
      exerciseId,
      latestVersionId: parentVersionId,
      latestVersionNumber: 1,
      activeRequestId: null,
      activeRequestLeaseExpiresAt: null,
      lastDecisionSequence: 0,
      lastDecisionId: null,
      reviewProjection: {
        versionId: parentVersionId,
        state: "not_started",
        itemCount: 2,
        pendingCount: 2,
        approvedCount: 0,
        rejectedCount: 0,
        flaggedCount: 0,
        itemStates: {},
        computedAt: now,
      },
      createdAt: now,
      updatedAt: now,
    });
    seed.set(doc(adminDb, base + "/versions/" + parentVersionId), {
      schemaVersion: 1,
      versionId: parentVersionId,
      exerciseId,
      versionNumber: 1,
      origin: "research",
      parentVersionId: null,
      exerciseNameAtGeneration: "Agachamento",
      exerciseSnapshotHash: "b".repeat(64),
      locale: "pt-BR",
      summary: "Resumo original.",
      limitations: ["Limitação original."],
      generation,
      contentHash: "c".repeat(64),
      createdAt: now,
    });
    seed.set(doc(adminDb, base + "/versions/" + parentVersionId + "/claims/claim-a"), {
      id: "claim-a",
      versionId: parentVersionId,
      topic: "execution",
      statement: "Manter a coluna neutra.",
      evidenceSummary: "A fonte descreve a execução.",
      agentConfidence: "medium",
      sourceIds: ["source-a"],
      evidenceStatus: "linked",
    });
    seed.set(doc(adminDb, base + "/versions/" + parentVersionId + "/sources/source-a"), {
      id: "source-a",
      versionId: parentVersionId,
      title: "Fonte acadêmica",
      url: "https://example.org/source",
      excerpt: "Trecho relevante.",
      accessedAt: now,
      licenseStatus: "not-assessed",
    });
    seed.set(doc(adminDb, base + "/versions/" + parentVersionId + "/mediaCandidates/media-a"), {
      id: "media-a",
      versionId: parentVersionId,
      kind: "video",
      title: "Demonstração",
      url: "https://example.org/video",
      sourceId: "source-a",
      reviewStatus: "pending-human-review",
      licenseStatus: "not-assessed",
    });
    await seed.commit();
  });

  const newVersion = {
    schemaVersion: 1,
    versionId: newVersionId,
    exerciseId,
    versionNumber: 2,
    origin: "human-edit",
    parentVersionId,
    createdByUid: ownerUid,
    editedClaimId: "claim-a",
    claimCount: 1,
    mediaCount: 1,
    claimLineage: { "claim-new": "claim-a" },
    mediaLineage: { "media-new": "media-a" },
    sourceIds: ["source-a"],
    exerciseNameAtGeneration: "Agachamento",
    exerciseSnapshotHash: "b".repeat(64),
    locale: "pt-BR",
    summary: "Resumo original.",
    limitations: ["Limitação original."],
    generation,
    contentHash: "d".repeat(64),
    createdAt: Timestamp.now(),
  };

  const publish = writeBatch(ownerDb);
  publish.set(doc(ownerDb, base + "/versions/" + newVersionId), newVersion);
  publish.set(doc(ownerDb, base + "/versions/" + newVersionId + "/claims/claim-new"), {
    id: "claim-new",
    parentClaimId: "claim-a",
    versionId: newVersionId,
    topic: "execution",
    statement: "Manter a coluna alinhada durante a descida.",
    evidenceSummary: "A fonte descreve o alinhamento do tronco durante a execução.",
    agentConfidence: "medium",
    sourceIds: ["source-a"],
    evidenceStatus: "linked",
  });
  publish.set(doc(ownerDb, base + "/versions/" + newVersionId + "/sources/source-a"), {
    id: "source-a",
    versionId: newVersionId,
    title: "Fonte acadêmica",
    url: "https://example.org/source",
    excerpt: "Trecho relevante.",
    accessedAt: now,
    licenseStatus: "not-assessed",
  });
  publish.set(doc(ownerDb, base + "/versions/" + newVersionId + "/mediaCandidates/media-new"), {
    id: "media-new",
    parentMediaId: "media-a",
    versionId: newVersionId,
    kind: "video",
    title: "Demonstração",
    url: "https://example.org/video",
    sourceId: "source-a",
    reviewStatus: "pending-human-review",
    licenseStatus: "not-assessed",
  });
  publish.update(doc(ownerDb, base), {
    latestVersionId: newVersionId,
    latestVersionNumber: 2,
    updatedAt: Timestamp.now(),
    reviewProjection: {
      versionId: newVersionId,
      state: "not_started",
      itemCount: 2,
      pendingCount: 2,
      approvedCount: 0,
      rejectedCount: 0,
      flaggedCount: 0,
      itemStates: {},
      computedAt: Timestamp.now(),
    },
  });
  await assertSucceeds(publish.commit());

  const newVersionRef = doc(ownerDb, base + "/versions/" + newVersionId);
  const newClaimRef = doc(ownerDb, base + "/versions/" + newVersionId + "/claims/claim-new");
  const newSourceRef = doc(ownerDb, base + "/versions/" + newVersionId + "/sources/source-a");
  const newMediaRef = doc(ownerDb, base + "/versions/" + newVersionId + "/mediaCandidates/media-new");
  const oldClaimRef = doc(ownerDb, base + "/versions/" + parentVersionId + "/claims/claim-a");

  await assertSucceeds(getDoc(newVersionRef));
  await assertSucceeds(getDoc(newClaimRef));
  await assertSucceeds(getDoc(newSourceRef));
  await assertSucceeds(getDoc(newMediaRef));
  await assertSucceeds(getDoc(oldClaimRef));
  assert.equal((await getDoc(doc(ownerDb, base))).data()?.lastDecisionSequence, 0);
  assert.equal((await getDoc(doc(ownerDb, base))).data()?.reviewProjection?.pendingCount, 2);
  assert.equal((await getDoc(oldClaimRef)).data()?.statement, "Manter a coluna neutra.");

  await assertFails(updateDoc(newVersionRef, { summary: "Versão adulterada." }));
  await assertFails(deleteDoc(newVersionRef));
  await assertFails(updateDoc(newClaimRef, { statement: "Afirmação adulterada." }));
  await assertFails(deleteDoc(newClaimRef));
  await assertFails(updateDoc(newSourceRef, { title: "Fonte adulterada." }));
  await assertFails(deleteDoc(newSourceRef));
  await assertFails(updateDoc(newMediaRef, { title: "Mídia adulterada." }));
  await assertFails(deleteDoc(newMediaRef));
  await assertFails(getDoc(doc(otherDb, base + "/versions/" + newVersionId)));

  const mismatchedLineageBatch = writeBatch(ownerDb);
  const mismatchedVersionId = "version-lineage-mismatch";
  mismatchedLineageBatch.set(doc(ownerDb, base + "/versions/" + mismatchedVersionId), {
    ...newVersion,
    versionId: mismatchedVersionId,
    versionNumber: 3,
    parentVersionId: newVersionId,
    editedClaimId: "claim-new",
    claimCount: 1,
    mediaCount: 0,
    claimLineage: { "claim-bad": "not-the-parent-claim" },
    mediaLineage: {},
    sourceIds: [],
    contentHash: "e".repeat(64),
    createdAt: Timestamp.now(),
  });
  mismatchedLineageBatch.set(doc(ownerDb, base + "/versions/" + mismatchedVersionId + "/claims/claim-bad"), {
    id: "claim-bad",
    parentClaimId: "claim-new",
    versionId: mismatchedVersionId,
    topic: "execution",
    statement: "Afirmação com linhagem forjada.",
    evidenceSummary: "Síntese.",
    agentConfidence: "medium",
    sourceIds: [],
    evidenceStatus: "insufficient",
  });
  mismatchedLineageBatch.update(doc(ownerDb, base), {
    latestVersionId: mismatchedVersionId,
    latestVersionNumber: 3,
    updatedAt: Timestamp.now(),
    reviewProjection: {
      versionId: mismatchedVersionId,
      state: "not_started",
      itemCount: 1,
      pendingCount: 1,
      approvedCount: 0,
      rejectedCount: 0,
      flaggedCount: 0,
      itemStates: {},
      computedAt: Timestamp.now(),
    },
  });
  await assertFails(mismatchedLineageBatch.commit());

  const staleVersionBatch = writeBatch(ownerDb);
  staleVersionBatch.set(doc(ownerDb, base + "/versions/version-stale"), {
    ...newVersion,
    versionId: "version-stale",
    versionNumber: 3,
    parentVersionId,
    editedClaimId: "claim-a",
    contentHash: "e".repeat(64),
    createdAt: Timestamp.now(),
  });
  staleVersionBatch.update(doc(ownerDb, base), {
    latestVersionId: "version-stale",
    latestVersionNumber: 3,
    updatedAt: Timestamp.now(),
    reviewProjection: {
      versionId: "version-stale",
      state: "not_started",
      itemCount: 2,
      pendingCount: 2,
      approvedCount: 0,
      rejectedCount: 0,
      flaggedCount: 0,
      itemStates: {},
      computedAt: Timestamp.now(),
    },
  });
  await assertFails(staleVersionBatch.commit());
});

test("enrichment requests cannot skip lifecycle states or be deleted", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  await saveExercise(ownerDb, ownerUid, baseExercise());
  const exerciseId = "squat";
  const requestId = "f".repeat(64);
  const base = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;
  const reservedAt = Timestamp.fromDate(new Date("2026-12-19T12:00:00.000Z"));
  const lease = Timestamp.fromDate(new Date("2026-12-19T12:00:30.000Z"));

  const batch = writeBatch(ownerDb);
  batch.set(doc(ownerDb, base), {
    schemaVersion: 1,
    exerciseId,
    latestVersionId: null,
    latestVersionNumber: 0,
    activeRequestId: requestId,
    activeRequestLeaseExpiresAt: lease,
    lastDecisionSequence: 0,
    lastDecisionId: null,
    reviewProjection: null,
    createdAt: reservedAt,
    updatedAt: reservedAt,
  });
  batch.set(doc(ownerDb, base + "/requests/" + requestId), {
    schemaVersion: 1,
    operation: "research",
    exerciseId,
    status: "reserved",
    idempotencyKeyHash: "a".repeat(64),
    requestFingerprint: "b".repeat(64),
    exerciseSnapshotHash: "c".repeat(64),
    createdAt: reservedAt,
    updatedAt: reservedAt,
    reservedAt,
    startedAt: null,
    finishedAt: null,
    leaseExpiresAt: lease,
    model: "deepseek/deepseek-v4.1-flash-1214",
    promptVersion: "exercise-research-v1",
    resultVersionId: null,
    usage: null,
    failure: null,
    usageDayId: null,
    usageMonthId: null,
  });
  await assertSucceeds(batch.commit());

  const requestRef = doc(ownerDb, base + "/requests/" + requestId);
  await assertFails(updateDoc(requestRef, {
    status: "succeeded",
    resultVersionId: "version-a",
  }));
  await assertFails(deleteDoc(requestRef));
  await assertFails(updateDoc(doc(ownerDb, base), { latestVersionId: "nonexistent" }));
});


test("daily and monthly usage ceilings cannot be bypassed by direct atomic writes", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  await saveExercise(ownerDb, ownerUid, baseExercise());

  const exerciseId = "squat";
  const requestId = "c".repeat(64);
  const base = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;
  const dayId = "day-2026-12-19";
  const monthId = "month-2026-12";
  const now = Timestamp.fromDate(new Date("2026-12-19T12:00:00.000Z"));
  const dayPath = "users/" + ownerUid + "/exerciseEnrichmentUsage/" + dayId;
  const monthPath = "users/" + ownerUid + "/exerciseEnrichmentUsage/" + monthId;

  await environment.withSecurityRulesDisabled(async (context) => {
    const adminDb = context.firestore();
    await setDoc(doc(adminDb, dayPath), {
      periodType: "day",
      periodKey: "2026-12-19",
      startedCount: 3,
      updatedAt: now,
      lastRequestId: "e".repeat(64),
      lastExerciseId: exerciseId,
      lastStartedAt: now,
    });
    await setDoc(doc(adminDb, monthPath), {
      periodType: "month",
      periodKey: "2026-12",
      startedCount: 30,
      updatedAt: now,
      lastRequestId: "e".repeat(64),
      lastExerciseId: exerciseId,
      lastStartedAt: now,
    });
  });

  const rootRef = doc(ownerDb, base);
  const requestRef = doc(ownerDb, base + "/requests/" + requestId);
  const reservedLease = Timestamp.fromDate(new Date("2026-12-19T12:00:30.000Z"));
  const reserveBatch = writeBatch(ownerDb);
  reserveBatch.set(rootRef, {
    schemaVersion: 1,
    exerciseId,
    latestVersionId: null,
    latestVersionNumber: 0,
    activeRequestId: requestId,
    activeRequestLeaseExpiresAt: reservedLease,
    lastDecisionSequence: 0,
    lastDecisionId: null,
    reviewProjection: null,
    createdAt: now,
    updatedAt: now,
  });
  reserveBatch.set(requestRef, {
    schemaVersion: 1,
    operation: "research",
    exerciseId,
    status: "reserved",
    idempotencyKeyHash: "a".repeat(64),
    requestFingerprint: "b".repeat(64),
    exerciseSnapshotHash: "d".repeat(64),
    createdAt: now,
    updatedAt: now,
    reservedAt: now,
    startedAt: null,
    finishedAt: null,
    leaseExpiresAt: reservedLease,
    model: "deepseek/deepseek-v4.1-flash-1214",
    promptVersion: "exercise-research-v1",
    resultVersionId: null,
    usage: null,
    failure: null,
    usageDayId: null,
    usageMonthId: null,
  });
  await assertSucceeds(reserveBatch.commit());

  const startedAt = Timestamp.fromDate(new Date("2026-12-19T12:00:05.000Z"));
  const runningLease = Timestamp.fromDate(new Date("2026-12-19T12:03:05.000Z"));
  const startBatch = writeBatch(ownerDb);
  startBatch.update(requestRef, {
    status: "running",
    startedAt,
    updatedAt: startedAt,
    leaseExpiresAt: runningLease,
    usageDayId: dayId,
    usageMonthId: monthId,
  });
  startBatch.update(rootRef, {
    activeRequestLeaseExpiresAt: runningLease,
    updatedAt: startedAt,
  });
  startBatch.update(doc(ownerDb, dayPath), {
    startedCount: 4,
    updatedAt: startedAt,
    lastRequestId: requestId,
    lastExerciseId: exerciseId,
    lastStartedAt: startedAt,
  });
  startBatch.update(doc(ownerDb, monthPath), {
    startedCount: 31,
    updatedAt: startedAt,
    lastRequestId: requestId,
    lastExerciseId: exerciseId,
    lastStartedAt: startedAt,
  });

  await assertFails(startBatch.commit());
  assert.equal((await getDoc(requestRef)).data()?.status, "reserved");
  assert.equal((await getDoc(doc(ownerDb, dayPath))).data()?.startedCount, 3);
  assert.equal((await getDoc(doc(ownerDb, monthPath))).data()?.startedCount, 30);
});
