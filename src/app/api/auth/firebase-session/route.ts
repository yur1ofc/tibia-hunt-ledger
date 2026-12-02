import { NextResponse } from "next/server";
import { getFirebaseApp } from "@/lib/firebase-admin";
import { createSessionForProfile, destroySession } from "@/lib/auth";
import { apiError, readJson, sameOrigin } from "@/lib/api";

/**
 * POST: recebe o idToken do Firebase Auth (client), valida com o Admin SDK
 * (verifyIdToken) e grava o cookie de sessão server-side do app — ponte entre
 * o login do Firebase e as rotas protegidas (ex.: /dashboard). Funciona na
 * Vercel sem DATABASE_URL (a sessão cai no Firestore via Admin SDK).
 *
 * DELETE: encerra a sessão server-side (cookie), complementar ao signOut do client.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);

  const body = (await readJson(request)) as { idToken?: unknown } | null;
  const idToken = typeof body?.idToken === "string" && body.idToken.length > 0 ? body.idToken : null;
  if (!idToken) return apiError("idToken ausente.", 422);

  const app = await getFirebaseApp();
  if (!app) return apiError("Firebase Admin não configurado neste ambiente.", 503);

  const { getAuth } = await import("firebase-admin/auth");
  let decoded;
  try {
    decoded = await getAuth(app).verifyIdToken(idToken);
  } catch {
    return apiError("Token inválido ou expirado. Faça login novamente.", 401);
  }

  const email = decoded.email ?? "";
  const name = decoded.name ?? (email ? email.split("@")[0] : "Caçador");
  await createSessionForProfile({ id: decoded.uid, email, name });

  return NextResponse.json({ ok: true, user: { id: decoded.uid, email, name } });
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  await destroySession();
  return NextResponse.json({ ok: true });
}
