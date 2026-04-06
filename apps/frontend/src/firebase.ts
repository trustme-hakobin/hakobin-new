import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export function isFirebaseEnabled() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId,
  );
}

let firebaseAuth: ReturnType<typeof getAuth> | null = null;

export function getFirebaseAuthInstance() {
  if (!isFirebaseEnabled()) {
    return null;
  }

  if (!firebaseAuth) {
    const app = initializeApp(firebaseConfig);
    firebaseAuth = getAuth(app);
  }

  return firebaseAuth;
}

