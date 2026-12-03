import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  browserLocalPersistence,
  getAuth,
  setPersistence,
  type Auth,
} from "firebase/auth";

let authInitialization: Promise<Auth> | undefined;

function getFirebaseApp(): FirebaseApp {
  const defaultApp = getApps().find((app) => app.name === "[DEFAULT]");
  if (defaultApp) return getApp();

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

  if (!apiKey || !authDomain || !projectId || !appId) {
    throw new Error("A configuração do Firebase está incompleta.");
  }

  return initializeApp({ apiKey, authDomain, projectId, appId });
}

export function getFirebaseAuth(): Promise<Auth> {
  authInitialization ??= Promise.resolve().then(async () => {
    const auth = getAuth(getFirebaseApp());
    await setPersistence(auth, browserLocalPersistence);
    return auth;
  });

  return authInitialization;
}
