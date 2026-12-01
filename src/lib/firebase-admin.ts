/**
 * Cliente Firebase Admin (Firestore) — inicialização PREGUIÇOSA e opcional.
 *
 * Só inicializa quando as variáveis de ambiente do Firebase estão presentes
 * (FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY).
 * Sem elas, retorna null e a app continua usando Prisma/SQLite — ver
 * FIREBASE_SETUP.md para o passo a passo de produção.
 *
 * NUNCA commitar a chave privada: use variável de ambiente (Vercel env),
 * nunca um arquivo .json no repositório (bloqueado no .gitignore).
 */
import type { App } from "firebase-admin/app";
import type { Firestore } from "firebase-admin/firestore";

const hasFirebaseEnv =
  Boolean(process.env.FIREBASE_PROJECT_ID) &&
  Boolean(process.env.FIREBASE_CLIENT_EMAIL) &&
  Boolean(process.env.FIREBASE_PRIVATE_KEY);

let appPromise: Promise<App | null> | null = null;

/** true quando as credenciais do Firebase estão configuradas via env. */
export function isFirebaseConfigured(): boolean {
  return hasFirebaseEnv;
}

/**
 * Retorna o App Firebase inicializado, ou null se as env vars não existem.
 * O import do SDK é dinâmico para não pesar no bundle enquanto não usado.
 */
export async function getFirebaseApp(): Promise<App | null> {
  if (!hasFirebaseEnv) return null;
  if (!appPromise) {
    appPromise = (async () => {
      const { getApps, initializeApp, cert } = await import("firebase-admin/app");
      const existing = getApps()[0];
      if (existing) return existing;
      return initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          // a chave privada chega com "\n" literais na env var — converte para quebras reais
          privateKey: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
        }),
      });
    })();
  }
  return appPromise;
}

/** Firestore pronto para uso, ou null se o Firebase não está configurado. */
export async function getFirestoreDb(): Promise<Firestore | null> {
  const app = await getFirebaseApp();
  if (!app) return null;
  const { getFirestore } = await import("firebase-admin/firestore");
  return getFirestore(app);
}
