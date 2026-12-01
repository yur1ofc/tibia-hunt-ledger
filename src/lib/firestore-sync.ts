import { getFirebaseFirestore } from "@/lib/firebase-client";

/**
 * Sincronização de hunts/sessões compartilhadas com o Firestore.
 *
 * Fallback seguro: se o Firebase não estiver configurado (sem
 * NEXT_PUBLIC_FIREBASE_*), a escrita cai no fluxo local existente e a
 * listagem usa GET /api/sessions?visibility=PUBLIC — nada quebra.
 */

export interface SharedHuntSessionInput {
  title: string | null;
  huntName: string;
  huntSlug: string | null;
  xpGained: number;
  lootTotal: number;
  balance: number;
  durationMinutes: number;
  visibility: "PUBLIC" | "PRIVATE";
  /** uid do Firebase Auth de quem criou — identifica o dono do registro. */
  ownerId: string;
  ownerName: string;
}

export interface SharedHuntSessionView {
  id: string;
  title: string | null;
  huntName: string;
  xpGained: number;
  lootTotal: number;
  balance: number;
  durationMinutes: number;
  visibility: string;
  ownerName: string;
  startedAt: string | null;
}

/**
 * Publica uma sessão compartilhada. Com Firebase configurado, grava na
 * coleção `sharedHuntSessions` (ownerId = uid do usuário logado). Sem Firebase,
 * retorna source "local" e deixa o fluxo local (formulário do dashboard) cuidar
 * da persistência — nunca lança erro por falta de configuração.
 */
export async function pushSharedHuntSession(
  input: SharedHuntSessionInput,
): Promise<{ source: "firestore" | "local"; id: string | null }> {
  const firestore = await getFirebaseFirestore();
  if (firestore) {
    const { addDoc, collection, serverTimestamp } = await import("firebase/firestore");
    const ref = await addDoc(collection(firestore, "sharedHuntSessions"), {
      ...input,
      createdAt: serverTimestamp(),
    });
    return { source: "firestore", id: ref.id };
  }
  return { source: "local", id: null };
}

/** Lista as sessões públicas compartilhadas (Firestore primeiro, fallback local). */
export async function listSharedHuntSessions(limitCount = 20): Promise<SharedHuntSessionView[]> {
  const firestore = await getFirebaseFirestore();
  if (firestore) {
    const { collection, getDocs, limit, orderBy, query, where } = await import("firebase/firestore");
    const q = query(
      collection(firestore, "sharedHuntSessions"),
      where("visibility", "==", "PUBLIC"),
      orderBy("createdAt", "desc"),
      limit(limitCount),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => {
      const data = doc.data() as Record<string, unknown>;
      const createdAt = data.createdAt as { toDate?: () => Date } | undefined;
      return {
        id: doc.id,
        title: (data.title as string | null) ?? null,
        huntName: String(data.huntName ?? ""),
        xpGained: Number(data.xpGained ?? 0),
        lootTotal: Number(data.lootTotal ?? 0),
        balance: Number(data.balance ?? 0),
        durationMinutes: Number(data.durationMinutes ?? 0),
        visibility: String(data.visibility ?? "PUBLIC"),
        ownerName: String(data.ownerName ?? "anon"),
        startedAt: createdAt?.toDate ? createdAt.toDate().toISOString() : null,
      };
    });
  }
  // Fallback local: endpoint público somente-leitura.
  try {
    const response = await fetch(`/api/sessions?visibility=PUBLIC&limit=${limitCount}`);
    if (!response.ok) return [];
    const json = (await response.json()) as { sessions?: Array<Record<string, unknown>> };
    return (json.sessions ?? []).map((session) => ({
      id: String(session.id),
      title: (session.title as string | null) ?? null,
      huntName: String(session.huntName ?? ""),
      xpGained: Number(session.xpGained ?? 0),
      lootTotal: Number(session.lootTotal ?? 0),
      balance: Number(session.balance ?? 0),
      durationMinutes: Number(session.durationMinutes ?? 0),
      visibility: String(session.visibility ?? "PUBLIC"),
      ownerName: String(session.ownerName ?? "anon"),
      startedAt: session.startedAt ? String(session.startedAt) : null,
    }));
  } catch {
    return [];
  }
}
