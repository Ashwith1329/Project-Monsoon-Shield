import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrors';
import type { UserProfile } from '../types';

interface FirebaseContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logOut: () => Promise<void>;
  updateLocality: (locality: string) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

const BOOTSTRAPPED_ADMIN_EMAIL = 'parlapalleashwith@gmail.com';

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setProfile(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', currentUser.uid);
        const snap = await getDoc(userRef);

        if (!snap.exists() && currentUser.emailVerified) {
          const initialProfile = {
            uid: currentUser.uid,
            displayName: (currentUser.displayName || 'Narmada Steward').slice(0, 100),
            locality: 'Jabalpur Basin',
            role: 'citizen' as const,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initialProfile);

          if (currentUser.email) {
            const privateRef = doc(db, 'users', currentUser.uid, 'private', 'contact');
            await setDoc(privateRef, {
              uid: currentUser.uid,
              email: currentUser.email.slice(0, 160),
              updatedAt: serverTimestamp(),
            });
          }
          setProfile({
            uid: currentUser.uid,
            displayName: initialProfile.displayName,
            locality: initialProfile.locality,
            role: 'citizen',
          });
        } else if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }

        let adminFlag =
          Boolean(currentUser.emailVerified) &&
          currentUser.email === BOOTSTRAPPED_ADMIN_EMAIL;
        if (!adminFlag) {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
            adminFlag = adminSnap.exists();
          } catch {
            adminFlag = false;
          }
        }
        setIsAdmin(adminFlag);
      } catch (err) {
        console.error('Auth profile sync warning:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  async function signInWithGoogle() {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  }

  async function logOut() {
    setAuthError(null);
    await signOut(auth);
  }

  async function updateLocality(locality: string) {
    if (!user || !profile) return;
    const trimmed = locality.trim().slice(0, 120);
    if (!trimmed) return;
    const path = `users/${user.uid}`;
    try {
      await setDoc(
        doc(db, 'users', user.uid),
        {
          uid: user.uid,
          displayName: profile.displayName,
          locality: trimmed,
          role: profile.role,
          createdAt: profile.createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setProfile((prev) => (prev ? { ...prev, locality: trimmed } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  return (
    <FirebaseContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        signingIn,
        authError,
        signInWithGoogle,
        logOut,
        updateLocality,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  return ctx;
}
