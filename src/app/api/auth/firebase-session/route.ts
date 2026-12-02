import { NextResponse } from "next/server";
import { createSessionForProfile, destroySession } from "@/lib/auth";
import { apiError, readJson, sameOrigin } from "@/lib/api";

// JWKS público do Firebase Auth (securetoken) — mesmo conjunto de chaves que o
// Admin SDK usa internamente no verifyIdToken. Usamos `jose` (ESM externo) porque
// o caminho jwks-rsa/jose do firebase-admin quebra no bundle CJS da Vercel.
let jwks: ReturnType<typeof import("jose").createRemoteJWKSet> | null = null;

async function verifyFirebaseIdToken(
  idToken: string,
): Promise<{ uid: string; email: string; name: string } | null> {
  const projectId = process.env.FIREBASE_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) return null;
  const { jwtVerify, createRemoteJWKSet } = await import("jose");
  if (!jwks) {
    jwks = createRemoteJWKSet(
      new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
    );
  }
  const { payload } = await jwtVerify(idToken, jwks, {
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`,
  });
  if (!payload.sub) return null;
  const email = typeof payload.email === "string" ? payload.email : "";
  const name = typeof payload.name === "string" && payload.name ? payload.name : email ? email.split("@")[0] : "Caçador";
  return { uid: payload.sub, email, name };
}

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

  let decoded;
  try {
    decoded = await verifyFirebaseIdToken(idToken);
  } catch {
    decoded = null;
  }
  if (!decoded) return apiError("Token inválido ou expirado. Faça login novamente.", 401);

  await createSessionForProfile({ id: decoded.uid, email: decoded.email, name: decoded.name });

  return NextResponse.json({ ok: true, user: { id: decoded.uid, email: decoded.email, name: decoded.name } });
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  await destroySession();
  return NextResponse.json({ ok: true });
}
