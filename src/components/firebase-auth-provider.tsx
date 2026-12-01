"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getFirebaseAuth, isFirebaseClientConfigured } from "@/lib/firebase-client";

export interface FirebaseUserView {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

interface FirebaseAuthContextValue {
  user: FirebaseUserView | null;
  loading: boolean;
  /** false quando as env vars NEXT_PUBLIC_FIREBASE_* não estão presentes (fallback local ativo). */
  configured: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUserView | null>(null);
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(false);

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;
    let cancelled = false;
    void (async () => {
      const auth = await getFirebaseAuth();
      if (!auth) {
        if (!cancelled) {
          setConfigured(false);
          setLoading(false);
        }
        return;
      }
      if (cancelled) return;
      setConfigured(true);
      const { onAuthStateChanged } = await import("firebase/auth");
      unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        setUser(
          firebaseUser
            ? {
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName,
                photoURL: firebaseUser.photoURL,
              }
            : null,
        );
        setLoading(false);
      });
    })();
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const value = useMemo<FirebaseAuthContextValue>(
    () => ({
      user,
      loading,
      configured,
      signInWithGoogle: async () => {
        const auth = await getFirebaseAuth();
        if (!auth) throw new Error("Firebase não configurado (faltam variáveis NEXT_PUBLIC_FIREBASE_*).");
        const { signInWithPopup, GoogleAuthProvider } = await import("firebase/auth");
        await signInWithPopup(auth, new GoogleAuthProvider());
      },
      signInWithEmail: async (email, password) => {
        const auth = await getFirebaseAuth();
        if (!auth) throw new Error("Firebase não configurado (faltam variáveis NEXT_PUBLIC_FIREBASE_*).");
        const { signInWithEmailAndPassword } = await import("firebase/auth");
        await signInWithEmailAndPassword(auth, email, password);
      },
      signUpWithEmail: async (email, password, displayName) => {
        const auth = await getFirebaseAuth();
        if (!auth) throw new Error("Firebase não configurado (faltam variáveis NEXT_PUBLIC_FIREBASE_*).");
        const { createUserWithEmailAndPassword, updateProfile } = await import("firebase/auth");
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        if (displayName) await updateProfile(credential.user, { displayName });
      },
      logout: async () => {
        const auth = await getFirebaseAuth();
        if (!auth) return;
        const { signOut } = await import("firebase/auth");
        await signOut(auth);
      },
    }),
    [user, loading, configured],
  );

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>;
}

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const context = useContext(FirebaseAuthContext);
  if (!context) throw new Error("useFirebaseAuth deve ser usado dentro de <FirebaseAuthProvider>.");
  return context;
}

export { isFirebaseClientConfigured };
