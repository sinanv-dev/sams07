import { auth } from './config';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  sendPasswordResetEmail,
  User as FirebaseUser
} from 'firebase/auth';
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { firebaseConfig } from './config';
import { createUserProfile, getUser } from './db';
import { UserProfile } from '../types';

const mapFirebaseError = (error: any): string => {
  const code = error?.code;
  if (!code) return error?.message || "An unknown authentication error occurred.";
  
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return "Invalid email or password.";
    case 'auth/email-already-in-use':
      return "Email already exists.";
    case 'auth/network-request-failed':
      return "Network error. Please check your internet connection.";
    case 'auth/api-key-not-valid':
      return "Invalid Firebase API configuration key.";
    case 'auth/invalid-email':
      return "The email address is badly formatted.";
    case 'auth/weak-password':
      return "The password is too weak. Please use at least 6 characters.";
    default:
      return error.message || "An unknown authentication error occurred.";
  }
};

export const loginWithEmailPassword = async (email: string, password: string): Promise<UserProfile> => {
  if (!auth) {
    throw new Error("Firebase Authentication is not initialized.");
  }
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    const profile = await getUser(firebaseUser.uid);
    if (!profile) {
      throw new Error("User profile not found in SAMS database.");
    }
    if (profile.status === 'suspended') {
      await signOut(auth);
      throw new Error("This account is currently suspended. Please contact SAMS Admin.");
    }
    return profile;
  } catch (error: any) {
    throw new Error(mapFirebaseError(error));
  }
};

export const registerCustomer = async (
  email: string, 
  password: string, 
  displayName: string, 
  phoneNumber: string
): Promise<UserProfile> => {
  if (!auth) {
    throw new Error("Firebase Authentication is not initialized.");
  }
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    return await createUserProfile(firebaseUser.uid, {
      email,
      displayName,
      role: 'customer',
      phoneNumber,
    });
  } catch (error: any) {
    throw new Error(mapFirebaseError(error));
  }
};

/**
 * Creates a real Firebase Authentication account for an Owner by an Admin
 * without signing out the currently logged-in Admin session.
 */
export const createOwnerAccountByAdmin = async (
  email: string,
  displayName: string,
  phoneNumber: string
): Promise<UserProfile> => {
  // Use a secondary Firebase app instance to avoid disrupting the active Admin's current Auth session
  const appName = `SamsAdminOwnerGen_${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, appName);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const defaultPassword = "password123"; // Standard default password for new owners
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email, defaultPassword);
    const uid = cred.user.uid;
    
    // Explicitly sign out from the secondary app instance
    await signOut(secondaryAuth);

    const profile = await createUserProfile(uid, {
      email,
      displayName,
      role: 'owner',
      phoneNumber,
    });

    // Optionally send password reset email so they can set their own secure password immediately
    try {
      if (auth) {
        await sendPasswordResetEmail(auth, email);
      }
    } catch (resetErr) {
      console.warn("Could not send password reset email:", resetErr);
    }

    return profile;
  } catch (error: any) {
    throw new Error(mapFirebaseError(error));
  }
};

export const resetUserPassword = async (email: string): Promise<void> => {
  if (!auth) {
    throw new Error("Firebase Authentication is not initialized.");
  }
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error: any) {
    throw new Error(mapFirebaseError(error));
  }
};

export const logoutUser = async (): Promise<void> => {
  if (auth) {
    await signOut(auth);
  }
};

export const subscribeToAuthChanges = (callback: (user: UserProfile | null) => void): (() => void) => {
  if (auth) {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        try {
          const profile = await getUser(firebaseUser.uid);
          if (profile && profile.status !== 'suspended') {
            callback(profile);
          } else {
            if (profile?.status === 'suspended') {
              await signOut(auth);
            }
            callback(null);
          }
        } catch {
          callback(null);
        }
      } else {
        callback(null);
      }
    });
    return unsubscribe;
  } else {
    callback(null);
    return () => {};
  }
};
