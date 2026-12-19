import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";

let adminAuthInstance: Auth | undefined;

export function getFirebaseAdminAuth(): Auth {
  if (adminAuthInstance) return adminAuthInstance;

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim();
  const rawPrivateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;

  if (!projectId || !clientEmail || !rawPrivateKey?.trim()) {
    throw new Error("Firebase Admin server credentials are not configured.");
  }

  const privateKey = rawPrivateKey.replace(/\\n/g, "\n").trim();
  const existingApp = getApps().find((app) => app.name === "workoutplan-server");
  const app = existingApp ?? initializeApp(
    {
      credential: cert({ projectId, clientEmail, privateKey }),
      projectId,
    },
    "workoutplan-server",
  );

  adminAuthInstance = getAuth(app);
  return adminAuthInstance;
}
