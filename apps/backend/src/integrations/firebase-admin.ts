import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { env, isFirebaseAdminConfigured } from "../config/env";

let initialized = false;

export function getFirebaseAdminAuth() {
  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  if (!initialized && getApps().length === 0) {
    initializeApp({
      credential: cert({
        projectId: env.firebaseProjectId,
        clientEmail: env.firebaseClientEmail,
        privateKey: env.firebasePrivateKey,
      }),
      projectId: env.firebaseProjectId,
    });
    initialized = true;
  }

  return getAuth();
}

