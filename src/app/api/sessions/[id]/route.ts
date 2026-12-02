import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/lib/db";
import { getFirestoreDb } from "@/lib/firebase-admin";
import { apiError, apiUser, readJson, sameOrigin } from "@/lib/api";
import { sessionVisibilitySchema } from "@/lib/validation";
import type { SessionView } from "@/features/sessions/dto";

/**
 * Sem banco relacional (ex.: Vercel sem DATABASE_URL): a sessão vive no
 * Firestore (coleção `huntSessions`, Admin SDK) com o SessionView
 * serializado no campo `view`.
 */
async function getFirestoreSessionForUser(userId: string, id: string) {
  const firestore = await getFirestoreDb();
  if (!firestore) return { firestore: null, snap: null };
  const snap = await firestore.collection("huntSessions").doc(id).get().catch(() => null);
  if (!snap || !snap.exists || String(snap.data()?.ownerId ?? "") !== userId) {
    return { firestore, snap: null };
  }
  return { firestore, snap };
}

function parseStoredView(data: Record<string, unknown> | undefined): SessionView | null {
  const raw = data?.view;
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as SessionView;
  } catch {
    return null;
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  const user = await apiUser();
  if (!user) return apiError("Faça login.", 401);

  const { id } = await context.params;
  const body = await readJson(request);
  const parsed = sessionVisibilitySchema.safeParse(body);
  if (!parsed.success) return apiError("Visibilidade inválida.", 422);

  if (!isDatabaseConfigured) {
    const { firestore, snap } = await getFirestoreSessionForUser(user.id, id);
    if (!firestore) return apiError("Persistência indisponível neste ambiente.", 503);
    if (!snap) return apiError("Sessão não encontrada.", 404);

    const view = parseStoredView(snap.data() as Record<string, unknown> | undefined);
    await snap.ref.update({
      visibility: parsed.data.visibility,
      ...(view ? { view: JSON.stringify({ ...view, visibility: parsed.data.visibility }) } : {}),
    });
    return NextResponse.json({ ok: true, visibility: parsed.data.visibility });
  }

  const existing = await db.huntSession.findFirst({ where: { id, userId: user.id } });
  if (!existing) return apiError("Sessão não encontrada.", 404);

  await db.huntSession.update({
    where: { id },
    data: { visibility: parsed.data.visibility },
  });

  return NextResponse.json({ ok: true, visibility: parsed.data.visibility });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  const user = await apiUser();
  if (!user) return apiError("Faça login.", 401);

  const { id } = await context.params;

  if (!isDatabaseConfigured) {
    const { firestore, snap } = await getFirestoreSessionForUser(user.id, id);
    if (!firestore) return apiError("Persistência indisponível neste ambiente.", 503);
    if (!snap) return apiError("Sessão não encontrada.", 404);
    await snap.ref.delete();
    return NextResponse.json({ ok: true });
  }

  const existing = await db.huntSession.findFirst({ where: { id, userId: user.id } });
  if (!existing) return apiError("Sessão não encontrada.", 404);

  await db.huntSession.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
