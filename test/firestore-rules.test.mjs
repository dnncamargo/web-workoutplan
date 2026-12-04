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

const projectId = "demo-workoutplan-rules";
const ownerUid = "owner-test-uid";
const otherUid = "other-test-uid";

function getLocalEmulatorAddress() {
  const address = process.env.FIRESTORE_EMULATOR_HOST;
  if (!address) {
    throw new Error(
      "Testes de regras precisam do Firestore Emulator via npm run test:firestore.",
    );
  }

  const url = new URL(`http://${address}`);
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
const rules = await readFile(new URL("../firestore.rules", import.meta.url), "utf8");
const environment = await initializeTestEnvironment({
  projectId,
  firestore: { host, port, rules },
});

async function configureOwner() {
  await environment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "appConfig/owner"), { uid: ownerUid });
  });
}

beforeEach(async () => {
  assert.equal(projectId.startsWith("demo-"), true);
  await environment.clearFirestore();
  await configureOwner();
});

after(async () => {
  await environment.cleanup();
});

test("anonymous users can read public exercise and workout documents", async () => {
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "exerciseLibrary/squat"), { name: "Squat" });
    await setDoc(doc(db, "workoutPlans/plan-a"), { name: "Plan A" });
  });

  const db = environment.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(db, "exerciseLibrary/squat")));
  await assertSucceeds(getDocs(collection(db, "exerciseLibrary")));
  await assertSucceeds(getDoc(doc(db, "workoutPlans/plan-a")));
  await assertSucceeds(getDocs(collection(db, "workoutPlans")));

  const otherAccountDb = environment.authenticatedContext(otherUid).firestore();
  await assertSucceeds(getDoc(doc(otherAccountDb, "exerciseLibrary/squat")));
  await assertSucceeds(getDoc(doc(otherAccountDb, "workoutPlans/plan-a")));
});

test("only the configured owner can write public exercise and workout documents", async () => {
  const db = environment.authenticatedContext(ownerUid).firestore();
  const exercise = doc(db, "exerciseLibrary/squat");
  const plan = doc(db, "workoutPlans/plan-a");

  await assertSucceeds(setDoc(exercise, { name: "Squat" }));
  await assertSucceeds(updateDoc(exercise, { name: "Back squat" }));
  await assertSucceeds(deleteDoc(exercise));
  await assertSucceeds(setDoc(plan, { name: "Plan A" }));
  await assertSucceeds(updateDoc(plan, { name: "Plan B" }));
  await assertSucceeds(deleteDoc(plan));
});

test("anonymous and other accounts cannot write public documents", async () => {
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "exerciseLibrary/existing"), { name: "Existing" });
    await setDoc(doc(db, "workoutPlans/existing"), { name: "Existing plan" });
  });

  const anonymousDb = environment.unauthenticatedContext().firestore();
  const otherDb = environment.authenticatedContext(otherUid).firestore();

  await assertSucceeds(getDoc(doc(otherDb, "exerciseLibrary/existing")));
  await assertSucceeds(getDoc(doc(otherDb, "workoutPlans/existing")));
  await assertFails(setDoc(doc(anonymousDb, "exerciseLibrary/press"), { name: "Press" }));
  await assertFails(setDoc(doc(anonymousDb, "workoutPlans/plan-b"), { name: "Plan B" }));
  await assertFails(setDoc(doc(otherDb, "exerciseLibrary/press"), { name: "Press" }));
  await assertFails(setDoc(doc(otherDb, "workoutPlans/plan-b"), { name: "Plan B" }));
  await assertFails(updateDoc(doc(otherDb, "exerciseLibrary/existing"), { name: "Changed" }));
  await assertFails(deleteDoc(doc(otherDb, "workoutPlans/existing")));
});

test("the owner can access only private documents under the matching UID", async () => {
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();
  const ownerDocument = doc(ownerDb, `users/${ownerUid}`);
  const ownerSession = doc(ownerDb, `users/${ownerUid}/workoutSessions/session-1`);

  await assertSucceeds(setDoc(ownerDocument, { uid: ownerUid }));
  await assertSucceeds(setDoc(ownerSession, { planId: "plan-a" }));
  await assertSucceeds(getDoc(ownerDocument));
  await assertSucceeds(getDoc(ownerSession));
  await assertFails(getDoc(doc(ownerDb, `users/${otherUid}/workoutSessions/session-1`)));
  await assertFails(setDoc(doc(ownerDb, `users/${otherUid}/workoutSessions/session-1`), { uid: ownerUid }));

  const otherDb = environment.authenticatedContext(otherUid).firestore();
  await assertFails(getDoc(doc(otherDb, `users/${ownerUid}/workoutSessions/session-1`)));
  await assertFails(setDoc(doc(otherDb, `users/${otherUid}/workoutSessions/session-1`), { uid: otherUid }));
});

test("anonymous users cannot access private data", async () => {
  await environment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), `users/${ownerUid}/workoutSessions/session-1`), { uid: ownerUid });
  });

  const db = environment.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, `users/${ownerUid}/workoutSessions/session-1`)));
  await assertFails(setDoc(doc(db, `users/${ownerUid}/workoutSessions/session-1`), { uid: ownerUid }));
});

test("missing owner configuration denies private access and administrative writes", async () => {
  await environment.clearFirestore();
  await environment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "exerciseLibrary/existing"), { name: "Existing" });
  });
  const ownerDb = environment.authenticatedContext(ownerUid).firestore();

  await assertSucceeds(getDocs(collection(ownerDb, "exerciseLibrary")));
  await assertFails(setDoc(doc(ownerDb, "exerciseLibrary/squat"), { name: "Squat" }));
  await assertFails(updateDoc(doc(ownerDb, "exerciseLibrary/existing"), { name: "Changed" }));
  await assertFails(deleteDoc(doc(ownerDb, "exerciseLibrary/existing")));
  await assertFails(setDoc(doc(ownerDb, `users/${ownerUid}/workoutSessions/session-1`), { uid: ownerUid }));
  await assertFails(getDoc(doc(ownerDb, `users/${ownerUid}/workoutSessions/session-1`)));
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
