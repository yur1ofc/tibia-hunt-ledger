import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import type { Auth } from "firebase/auth";
import type { Firestore } from "firebase/firestore";

/**
 * Cliente Firebase (browser) — inicialização segura para Next.js:
 * - nunca inicializa durante o SSR (checagem de `window`);
 * - retorna null quando as env vars NEXT_PUBLIC_FIREBASE_* não existem,
 *   assim o app segue no fluxo local (Prisma/SQLite) sem quebrar;
 * - auth/firestore/analytics são carregados dinamicamente só no browser.
 */

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

/** true quando as variáveis públicas do app web estão presentes. */
export const isFirebaseClientConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
);

let app: FirebaseApp | null = null;

export function getFirebaseClientApp(): FirebaseApp | null {
  if (typeof window === "undefined") return null; // SSR: não inicializa
  if (!isFirebaseClientConfigured) return null;
  if (!app) app = getApps()[0] ?? initializeApp(firebaseConfig);
  return app;
}

export async function getFirebaseAuth(): Promise<Auth | null> {
  const clientApp = getFirebaseClientApp();
  if (!clientApp) return null;
  const { getAuth } = await import("firebase/auth");
  return getAuth(clientApp);
}

export async function getFirebaseFirestore(): Promise<Firestore | null> {
  const clientApp = getFirebaseClientApp();
  if (!clientApp) return null;
  const { getFirestore } = await import("firebase/firestore");
  return getFirestore(clientApp);
}

/** Analytics só no browser e só quando suportado (evita erro em SSR/navegação privada). */
export async function getFirebaseAnalyticsClient() {
  if (typeof window === "undefined") return null;
  const clientApp = getFirebaseClientApp();
  if (!clientApp || !firebaseConfig.measurementId) return null;
  try {
    const { getAnalytics, isSupported } = await import("firebase/analytics");
    return (await isSupported()) ? getAnalytics(clientApp) : null;
  } catch {
    return null;
  }
}
