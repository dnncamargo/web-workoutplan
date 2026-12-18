import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  browserLocalPersistence,
  getAuth,
  setPersistence,
  type Auth,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  getFirestore,
  type Firestore,
} from "firebase/firestore";

let authInitialization: Promise<Auth> | undefined;
let firestoreInstance: Firestore | undefined;
let firestoreEmulatorConnected = false;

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

export function getFirebaseFirestore(): Firestore {
  firestoreInstance ??= getFirestore(getFirebaseApp());

  const emulatorAddress = process.env.NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST?.trim();
  if (emulatorAddress && typeof window !== "undefined" && !firestoreEmulatorConnected) {
    let emulatorUrl: URL;
    try {
      emulatorUrl = new URL("http://" + emulatorAddress);
    } catch {
      throw new Error("NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST deve usar host:porta.");
    }

    const host = emulatorUrl.hostname.replace(/^\[|\]$/g, "");
    const port = Number(emulatorUrl.port);
    if (
      !["127.0.0.1", "localhost", "::1"].includes(host) ||
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535 ||
      emulatorUrl.pathname !== "/" ||
      emulatorUrl.search ||
      emulatorUrl.hash
    ) {
      throw new Error("O Firestore Emulator da aplicação deve usar um endereço loopback válido.");
    }

    connectFirestoreEmulator(firestoreInstance, host, port);
    firestoreEmulatorConnected = true;
  }

  return firestoreInstance;
}
