import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/lib/db";
import { getFirestoreDb } from "@/lib/firebase-admin";
import { apiError, apiUser, apiValidationError, readJson, sameOrigin } from "@/lib/api";
import { huntSessionSchema } from "@/lib/validation";
import { computeSessionMetrics, xpPerHourAt100Stamina } from "@/lib/metrics";
import type { SessionView } from "@/features/sessions/dto";

/**
 * Listagem pública (somente leitura, sem autenticação) usada como fallback do
 * Firestore (Admin SDK) quando o Firebase está configurado. Só expõe sessões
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
  // configurado (ex.: produção na Vercel) — lê huntSessions com visibility PUBLIC
  // (mesma coleção que o POST grava nesse modo).
  if (!isDatabaseConfigured) {
    try {
      const firestore = await getFirestoreDb();
      if (!firestore) return NextResponse.json({ ok: true, sessions: [] });
      const snapshot = await firestore
        .collection("huntSessions")
        .where("visibility", "==", "PUBLIC")
        .orderBy("createdAt", "desc")
        .limit(take)
        .get();
      const toIso = (value: unknown): string | null => {
        if (!value) return null;
        if (typeof value === "string") return value;
        if (typeof value === "object" && "toDate" in value && typeof (value as { toDate: () => Date }).toDate === "function") {
          return (value as { toDate: () => Date }).toDate().toISOString();
        }
        return null;
      };
      return NextResponse.json({
      ok: true,
      sessions: snapshot.docs.map((doc) => {
        const data = doc.data();
        let view: Record<string, any> | null = null;
        if (typeof data.view === "string") {
          try {
            view = JSON.parse(data.view) as Record<string, any>;
          } catch {
            view = null;
          }
        }
        const huntName =
          (data.huntName as string | undefined) ??
          (view?.hunt?.name as string | undefined) ??
          (view?.area as string | undefined) ??
          "";
        return {
          id: doc.id,
          title: (data.title as string | null) ?? null,
          startedAt: toIso(data.startedAt) ?? toIso(view?.startedAt) ?? toIso(data.createdAt),
          durationMinutes: Number(data.durationMinutes ?? view?.durationMinutes ?? 0),
          xpGained: Number(data.xpGained ?? view?.xpGained ?? 0),
          lootTotal: Number(data.lootTotal ?? view?.lootTotal ?? 0),
          balance: Number(data.balance ?? view?.balance ?? 0),
          visibility: String(data.visibility ?? "PUBLIC"),
          huntName: String(huntName),
          ownerName: String(data.ownerName ?? view?.authorName ?? "anon"),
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

  // Sem banco relacional (ex.: Vercel sem DATABASE_URL): persiste no Firestore
  // (Admin SDK) na coleção `huntSessions`, guardando a SessionView pré-calculada.
  if (!isDatabaseConfigured) {
    const firestore = await getFirestoreDb();
    if (!firestore) return apiError("Persistência indisponível neste ambiente.", 503);

    const startedAt = new Date(input.startedAt);
    if (Number.isNaN(startedAt.getTime())) {
      return apiError("Data da sessão inválida.", 422, { errors: { startedAt: "Data inválida." } });
    }

    const totalKills = input.kills.reduce((total, kill) => total + kill.quantity, 0);
    const metrics = computeSessionMetrics({
      durationMinutes: input.durationMinutes,
      xpGained: input.xpGained,
      lootTotal: input.lootTotal,
      suppliesTotal: input.suppliesTotal,
      totalKills,
    });

    const huntName = input.area?.trim() || input.huntLocationId;
    const characterName = input.characterId || "Personagem";
    const itemValueSum = input.items.reduce(
      (total, item) => total + Math.round(item.totalValue ?? item.unitValue * item.quantity),
      0,
    );
    const supplyCostSum = input.suppliesUsed.reduce((total, supply) => total + Math.round(supply.totalCost), 0);

    const view: SessionView = {
      id: "",
      title: input.title?.trim() || null,
      startedAt: startedAt.toISOString(),
      durationMinutes: input.durationMinutes,
      visibility: input.visibility,
      source: input.source,
      xpGained: input.xpGained,
      lootTotal: input.lootTotal,
      suppliesTotal: input.suppliesTotal,
      balance: metrics.balance,
      xpPerHour: metrics.xpPerHour,
      lootPerHour: metrics.lootPerHour,
      suppliesPerHour: metrics.suppliesPerHour,
      balancePerHour: metrics.balancePerHour,
      killsPerHour: metrics.killsPerHour ?? null,
      xpAt100Stamina: xpPerHourAt100Stamina(metrics.xpPerHour, input.staminaPercent),
      characterLevel: 0,
      vocation: "KNIGHT",
      promoted: false,
      accountType: "FREE",
      world: null,
      staminaPercent: input.staminaPercent,
      area: input.area?.trim() || null,
      lootRule: input.lootRule,
      pullsStrategy: input.pullsStrategy?.trim() || null,
      rotation: input.rotation,
      equipment: input.equipment as SessionView["equipment"],
      imbuements: input.imbuements as SessionView["imbuements"],
      consumables: input.consumables as SessionView["consumables"],
      hasImbuements: input.imbuements.length > 0,
      notes: input.notes?.trim() || null,
      strategyNotes: input.strategyNotes?.trim() || null,
      isEvent: false,
      createdAt: new Date().toISOString(),
      characterName,
      authorName: user.name,
      authorId: user.id,
      authorIsDemo: false,
      hunt: {
        id: input.huntLocationId,
        slug: input.huntLocationId,
        name: huntName,
        city: "",
        region: null,
        accent: "#ffd166",
        difficulty: "",
        minLevel: 0,
        maxLevel: 0,
      },
      events: [],
      kills: input.kills.map((kill, index) => ({
        id: `k${index}`,
        name: kill.name,
        quantity: kill.quantity,
        xpEach: kill.xpEach ?? null,
      })),
      drops: input.items.map((item, index) => ({
        id: `d${index}`,
        name: item.name,
        quantity: item.quantity,
        unitValue: item.unitValue,
        totalValue: Math.round(item.totalValue ?? item.unitValue * item.quantity),
        valueType: item.valueType,
      })),
      suppliesUsed: input.suppliesUsed.map((supply, index) => ({
        id: `s${index}`,
        name: supply.name,
        quantity: supply.quantity,
        totalCost: Math.round(supply.totalCost),
      })),
      totalKills,
      itemValueSum,
      supplyCostSum,
      lootUnaccounted: Math.max(0, Math.round(input.lootTotal - itemValueSum)),
      suppliesUnaccounted: Math.max(0, Math.round(input.suppliesTotal - supplyCostSum)),
      imbuementLabels: [],
    };

    const ref = await firestore.collection("huntSessions").add({
      ownerId: user.id,
      ownerName: user.name,
      visibility: input.visibility,
      source: input.source,
      title: input.title?.trim() || null,
      startedAt,
      createdAt: new Date(),
      durationMinutes: input.durationMinutes,
      xpGained: input.xpGained,
      lootTotal: input.lootTotal,
      suppliesTotal: input.suppliesTotal,
      balance: metrics.balance,
      xpPerHour: metrics.xpPerHour,
      lootPerHour: metrics.lootPerHour,
      suppliesPerHour: metrics.suppliesPerHour,
      balancePerHour: metrics.balancePerHour,
      killsPerHour: metrics.killsPerHour ?? null,
      view: JSON.stringify(view),
    });
    return NextResponse.json({ ok: true, id: ref.id });
  }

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
