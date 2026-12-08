import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import {
  getFirebaseConfigErrors,
  normalizeEnvValue
} from "../utils/env.js";

const env = import.meta.env || {};

const firebaseConfig = {
  apiKey: normalizeEnvValue(env.VITE_FIREBASE_API_KEY, "VITE_FIREBASE_API_KEY"),
  authDomain: normalizeEnvValue(
    env.VITE_FIREBASE_AUTH_DOMAIN,
    "VITE_FIREBASE_AUTH_DOMAIN"
  ),
  projectId: normalizeEnvValue(
    env.VITE_FIREBASE_PROJECT_ID,
    "VITE_FIREBASE_PROJECT_ID"
  ),
  storageBucket: normalizeEnvValue(
    env.VITE_FIREBASE_STORAGE_BUCKET,
    "VITE_FIREBASE_STORAGE_BUCKET"
  ),
  messagingSenderId: normalizeEnvValue(
    env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    "VITE_FIREBASE_MESSAGING_SENDER_ID"
  ),
  appId: normalizeEnvValue(env.VITE_FIREBASE_APP_ID, "VITE_FIREBASE_APP_ID")
};

export { normalizeEnvValue };
export const firebaseConfigErrors = getFirebaseConfigErrors(firebaseConfig);
export const isFirebaseConfigured = firebaseConfigErrors.length === 0;

let app = null;
let auth = null;
let db = null;
let storage = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
}

export { app, auth, db, storage };
