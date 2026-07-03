import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Check if all essential keys are provided
export const isFirebaseConfigured = !!(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.authDomain
);

let app;
let auth: any = null;
let db: any = null;
let storage: any = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
    console.log("Firebase initialized successfully using environment variables.");
  } catch (error) {
    console.error("Error initializing real Firebase: ", error);
  }
} else {
  console.log("SAMS: Firebase configuration is missing in environment variables.");
}

if (import.meta.env.DEV) {
  console.log("Loaded Firebase Config:", {
    apiKey: firebaseConfig.apiKey ? `${firebaseConfig.apiKey.slice(0, 5)}... [MASKED]` : 'undefined',
    authDomain: firebaseConfig.authDomain || 'undefined',
    projectId: firebaseConfig.projectId || 'undefined',
    storageBucket: firebaseConfig.storageBucket || 'undefined',
    messagingSenderId: firebaseConfig.messagingSenderId || 'undefined',
    appId: firebaseConfig.appId || 'undefined',
  });
}

export { auth, db, storage };
