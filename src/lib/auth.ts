import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db, isDatabaseConfigured } from "./db";
import { getFirestoreDb } from "./firebase-admin";

export const SESSION_COOKIE = "hl_session";
const SESSION_TTL_DAYS = 30;
/** Coleção Firestore usada para sessões quando o Prisma/SQLite não está disponível (ex.: Vercel sem DATABASE_URL). */
const AUTH_SESSIONS_COLLECTION = "authSessions";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  bio: string | null;
  createdAt: Date;
}

interface SessionProfile {
  id: string;
  email: string;
  name: string;
}

async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

async function persistSessionRecord(
  tokenHash: string,
  profile: SessionProfile,
  expiresAt: Date,
): Promise<void> {
  if (isDatabaseConfigured) {
    try {
      await db.authSession.create({
        data: { tokenHash, userId: profile.id, expiresAt },
      });
      return;
    } catch {
      // ex.: usuário do Firebase não existe na tabela local — cai no Firestore abaixo
    }
  }
  const firestore = await getFirestoreDb();
  if (!firestore) throw new Error("Nenhum armazenamento de sessão disponível (banco e Firebase ausentes).");
  await firestore.collection(AUTH_SESSIONS_COLLECTION).doc(tokenHash).set({
    userId: profile.id,
    email: profile.email,
    name: profile.name,
    createdAt: new Date(),
    expiresAt,
  });
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000);
  await db.authSession.create({
    data: { tokenHash: hashToken(token), userId, expiresAt },
  });
  await setSessionCookie(token, expiresAt);
}

/**
 * Cria a sessão server-side a partir de um perfil (ex.: usuário autenticado no
 * Firebase Auth, cujo uid vira o id da sessão). Funciona com Prisma/SQLite ou,
 * sem DATABASE_URL, gravando o registro de sessão no Firestore (Admin SDK).
 */
export async function createSessionForProfile(profile: SessionProfile): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000);
  await persistSessionRecord(hashToken(token), profile, expiresAt);
  await setSessionCookie(token, expiresAt);
}

async function readSessionProfile(token: string): Promise<SessionUser | null> {
  const tokenHash = hashToken(token);

  if (isDatabaseConfigured) {
    const record = await db.authSession
      .findUnique({
        where: { tokenHash },
        include: {
          user: { select: { id: true, email: true, name: true, bio: true, createdAt: true } },
        },
      })
      .catch(() => null);
    if (record) {
      if (record.expiresAt.getTime() < Date.now()) {
        await db.authSession.delete({ where: { id: record.id } }).catch(() => undefined);
        return null;
      }
      return record.user;
    }
  }

  // Fallback Firestore (Admin SDK): funciona na Vercel sem DATABASE_URL.
  const firestore = await getFirestoreDb();
  if (!firestore) return null;
  const snap = await firestore.collection(AUTH_SESSIONS_COLLECTION).doc(tokenHash).get().catch(() => null);
  if (!snap || !snap.exists) return null;
  const data = snap.data()!;
  const expiresAt = data.expiresAt as { toDate?: () => Date } | undefined;
  const expiresDate = expiresAt?.toDate ? expiresAt.toDate() : null;
  if (!expiresDate || expiresDate.getTime() < Date.now()) {
    await firestore.collection(AUTH_SESSIONS_COLLECTION).doc(tokenHash).delete().catch(() => undefined);
    return null;
  }
  const createdAt = data.createdAt as { toDate?: () => Date } | undefined;
  return {
    id: String(data.userId ?? ""),
    email: String(data.email ?? ""),
    name: String(data.name ?? "Caçador"),
    bio: null,
    createdAt: createdAt?.toDate ? createdAt.toDate() : new Date(),
  };
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const tokenHash = hashToken(token);
    if (isDatabaseConfigured) {
      await db.authSession.deleteMany({ where: { tokenHash } }).catch(() => undefined);
    }
    const firestore = await getFirestoreDb();
    if (firestore) {
      await firestore.collection(AUTH_SESSIONS_COLLECTION).doc(tokenHash).delete().catch(() => undefined);
    }
  }
  store.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return readSessionProfile(token);
});

export async function requireUser(nextPath = "/dashboard"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}
