import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

let adminAppInstance: App | undefined;
let adminAuthInstance: Auth | undefined;
let adminFirestoreInstance: Firestore | undefined;

function getFirebaseAdminApp(): App {
  if (adminAppInstance) return adminAppInstance;
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim();
  const rawPrivateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  if (!projectId || !clientEmail || !rawPrivateKey?.trim()) {
    throw new Error("Firebase Admin server credentials are not configured.");
  }
  const privateKey = rawPrivateKey.replace(/\\n/g, "\n").trim();
  const existingApp = getApps().find((app) => app.name === "workoutplan-server");
  if (existingApp?.options.projectId && existingApp.options.projectId !== projectId) {
    throw new Error("Firebase Admin project configuration does not match.");
  }
  adminAppInstance = existingApp ?? initializeApp(
    { credential: cert({ projectId, clientEmail, privateKey }), projectId },
    "workoutplan-server",
  );
  return adminAppInstance;
}

export function getFirebaseAdminAuth(): Auth {
  if (!adminAuthInstance) adminAuthInstance = getAuth(getFirebaseAdminApp());
  return adminAuthInstance;
}

export function getFirebaseAdminFirestore(): Firestore {
  if (!adminFirestoreInstance) adminFirestoreInstance = getFirestore(getFirebaseAdminApp());
  return adminFirestoreInstance;
}
