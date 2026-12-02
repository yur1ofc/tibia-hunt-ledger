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
  /** Valida o token atual do Firebase no servidor (Admin SDK) e grava a sessão server-side. */
  syncServerSession: () => Promise<boolean>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

async function postFirebaseIdToken(idToken: string): Promise<boolean> {
  try {
    const response = await fetch("/api/auth/firebase-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function deleteFirebaseServerSession(): Promise<void> {
  try {
    await fetch("/api/auth/firebase-session", { method: "DELETE" });
  } catch {
    // noop — signOut local também acontece
  }
}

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
      const { onAuthStateChanged, getRedirectResult } = await import("firebase/auth");
      // Completa o fluxo de redirect (mobile: signInWithRedirect) após retorno.
      try {
        await getRedirectResult(auth);
      } catch {
        // popup/redirect flow ainda em andamento ou erro benigno
      }
      unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (cancelled) return;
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
        // Sincroniza a sessão server-side (cookie) a cada usuário autenticado.
        if (firebaseUser) {
          void (async () => {
            const idToken = await firebaseUser.getIdToken().catch(() => null);
            if (idToken) await postFirebaseIdToken(idToken);
          })();
        }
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
        const { signInWithPopup, signInWithRedirect, GoogleAuthProvider } = await import("firebase/auth");
        const provider = new GoogleAuthProvider();
        try {
          await signInWithPopup(auth, provider);
        } catch (err) {
          const code = (err as { code?: string })?.code ?? "";
          const fallback = ["popup-blocked", "operation-not-supported-in-this-environment", "cancelled-popup-request"].some((key) =>
            code.includes(key),
          );
          if (fallback) {
            // Mobile/in-app browsers costumam bloquear popup — usa redirect flow.
            await signInWithRedirect(auth, provider);
          } else {
            throw err;
          }
        }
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
        await deleteFirebaseServerSession();
        const auth = await getFirebaseAuth();
        if (!auth) return;
        const { signOut } = await import("firebase/auth");
        await signOut(auth);
      },
      syncServerSession: async () => {
        const auth = await getFirebaseAuth();
        const current = auth?.currentUser ?? null;
        if (!auth || !current) return false;
        const idToken = await current.getIdToken().catch(() => null);
        if (!idToken) return false;
        return postFirebaseIdToken(idToken);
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
