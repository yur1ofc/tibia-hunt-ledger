import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/lib/db";
import { getFirestoreDb } from "@/lib/firebase-admin";
import { apiError, apiUser, apiValidationError, readJson, sameOrigin } from "@/lib/api";
import { huntSessionSchema } from "@/lib/validation";
import { computeSessionMetrics } from "@/lib/metrics";

/**
 * Listagem pública (somente leitura, sem autenticação) usada como fallback do
 * firestore-sync quando o Firebase não está configurado. Só expõe sessões
 * PUBLIC com campos resumidos.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  if (searchParams.get("visibility") !== "PUBLIC") {
    return apiError("Apenas listagem pública é permitida.", 403);
  }
  const limitParam = Number(searchParams.get("limit") ?? 20);
  const take = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 20;

  // Fallback Firestore (Admin SDK) quando o banco relacional não está
  // configurado (ex.: produção na Vercel) — lê sharedHuntSessions públicas.
  if (!isDatabaseConfigured) {
    try {
      const firestore = await getFirestoreDb();
      if (!firestore) return NextResponse.json({ ok: true, sessions: [] });
      const snapshot = await firestore
        .collection("sharedHuntSessions")
        .where("visibility", "==", "PUBLIC")
        .orderBy("createdAt", "desc")
        .limit(take)
        .get();
      return NextResponse.json({
      ok: true,
      sessions: snapshot.docs.map((doc) => {
        const data = doc.data();
        const createdAt = data.createdAt as { toDate?: () => Date } | undefined;
        return {
          id: doc.id,
          title: (data.title as string | null) ?? null,
          startedAt: createdAt?.toDate ? createdAt.toDate().toISOString() : null,
          durationMinutes: Number(data.durationMinutes ?? 0),
          xpGained: Number(data.xpGained ?? 0),
          lootTotal: Number(data.lootTotal ?? 0),
          balance: Number(data.balance ?? 0),
          visibility: String(data.visibility ?? "PUBLIC"),
          huntName: String(data.huntName ?? ""),
          ownerName: String(data.ownerName ?? "anon"),
        };
      }),
      });
    } catch (error) {
      console.error("[/api/sessions] fallback Firestore falhou:", error);
      return NextResponse.json({ ok: true, sessions: [] });
    }
  }

  const sessions = await db.huntSession.findMany({
    where: { visibility: "PUBLIC" },
    orderBy: { startedAt: "desc" },
    take,
    select: {
      id: true,
      title: true,
      startedAt: true,
      durationMinutes: true,
      xpGained: true,
      lootTotal: true,
      balance: true,
      visibility: true,
      huntLocation: { select: { name: true, slug: true } },
      user: { select: { name: true } },
    },
  });
  return NextResponse.json({
    ok: true,
    sessions: sessions.map((session) => ({
      id: session.id,
      title: session.title,
      startedAt: session.startedAt.toISOString(),
      durationMinutes: session.durationMinutes,
      xpGained: session.xpGained,
      lootTotal: session.lootTotal,
      balance: session.balance,
      visibility: session.visibility,
      huntName: session.huntLocation.name,
      ownerName: session.user.name,
    })),
  });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  const user = await apiUser();
  if (!user) return apiError("Faça login para registrar uma sessão.", 401);

  const body = await readJson(request);
  const parsed = huntSessionSchema.safeParse(body);
  if (!parsed.success) return apiValidationError(parsed.error);

  const input = parsed.data;

  const [character, hunt] = await Promise.all([
    db.character.findFirst({ where: { id: input.characterId, userId: user.id } }),
    db.huntLocation.findUnique({ where: { id: input.huntLocationId } }),
  ]);
  if (!character) return apiError("Personagem não encontrado.", 404);
  if (!hunt) return apiError("Local da hunt não encontrado.", 404);

  const startedAt = new Date(input.startedAt);
  if (Number.isNaN(startedAt.getTime())) {
    return apiError("Data da sessão inválida.", 422, { errors: { startedAt: "Data inválida." } });
  }

  const eventIds = [...new Set(input.eventIds)].slice(0, 10);
  const events = eventIds.length
    ? await db.gameEvent.findMany({ where: { id: { in: eventIds } }, select: { id: true } })
    : [];

  const totalKills = input.kills.reduce((total, kill) => total + kill.quantity, 0);
  const metrics = computeSessionMetrics({
    durationMinutes: input.durationMinutes,
    xpGained: input.xpGained,
    lootTotal: input.lootTotal,
    suppliesTotal: input.suppliesTotal,
    totalKills,
  });

  const session = await db.huntSession.create({
    data: {
      userId: user.id,
      characterId: character.id,
      huntLocationId: hunt.id,
      title: input.title?.trim() || null,
      startedAt,
      durationMinutes: input.durationMinutes,
      source: input.source,
      visibility: input.visibility,
      xpGained: input.xpGained,
      lootTotal: input.lootTotal,
      suppliesTotal: input.suppliesTotal,
      balance: metrics.balance,
      xpPerHour: metrics.xpPerHour,
      lootPerHour: metrics.lootPerHour,
      suppliesPerHour: metrics.suppliesPerHour,
      balancePerHour: metrics.balancePerHour,
      killsPerHour: metrics.killsPerHour ?? null,
      characterLevel: character.level,
      vocation: character.vocation,
      promoted: character.promoted,
      accountType: character.accountType,
      world: character.world,
      staminaPercent: input.staminaPercent,
      area: input.area?.trim() || hunt.name,
      lootRule: input.lootRule,
      pullsStrategy: input.pullsStrategy?.trim() || null,
      rotationJson: JSON.stringify(input.rotation),
      equipmentJson: JSON.stringify(input.equipment),
      imbuementsJson: JSON.stringify(input.imbuements),
      consumablesJson: JSON.stringify(input.consumables),
      hasImbuements: input.imbuements.length > 0,
      notes: input.notes?.trim() || null,
      strategyNotes: input.strategyNotes?.trim() || null,
      isEvent: events.length > 0,
      events: events.length ? { create: events.map((event) => ({ eventId: event.id })) } : undefined,
      kills: input.kills.length
        ? {
            create: input.kills.map((kill) => ({
              creatureId: kill.creatureId || null,
              name: kill.name,
              quantity: kill.quantity,
              xpEach: kill.xpEach ?? null,
            })),
          }
        : undefined,
      drops: input.items.length
        ? {
            create: input.items.map((item) => ({
              itemId: item.itemId || null,
              name: item.name,
              quantity: item.quantity,
              unitValue: item.unitValue,
              totalValue: Math.round(item.totalValue ?? item.unitValue * item.quantity),
              valueType: item.valueType,
            })),
          }
        : undefined,
      suppliesUsed: input.suppliesUsed.length
        ? {
            create: input.suppliesUsed.map((supply) => ({
              itemId: supply.itemId || null,
              name: supply.name,
              quantity: supply.quantity,
              totalCost: Math.round(supply.totalCost),
            })),
          }
        : undefined,
    },
    select: { id: true },
  });

  return NextResponse.json({ ok: true, id: session.id });
}
