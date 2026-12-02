import { db, isDatabaseConfigured } from "@/lib/db";
import { getFirestoreDb } from "@/lib/firebase-admin";
import { getCharactersWithStats } from "@/lib/characters-store";
import { average, percentDelta, round, sum } from "@/lib/metrics";
import { sessionInclude, toSessionView, type SessionView } from "./dto";

export interface DashboardStats {
  totalSessions: number;
  publicSessions: number;
  totalXp: number;
  totalBalance: number;
  totalHours: number;
  xpPerHour: number;
  balancePerHour: number;
  avgSuppliesPerHour: number;
  recentXpDelta: number | null;
  recentBalanceDelta: number | null;
}

interface UserCharacterRow {
  id: string;
  name: string;
  vocation: string;
  level: number;
  accountType: string;
  sessionCount: number;
}

export interface UserDashboardData {
  stats: DashboardStats;
  sessions: SessionView[];
  recentSessions: SessionView[];
  huntBreakdown: Array<{ slug: string; name: string; accent: string; count: number; xpPerHour: number; balancePerHour: number }>;
  characters: Array<{ id: string; name: string; vocation: string; level: number; accountType: string; sessionCount: number }>;
}

async function listFirestoreUserSessions(userId: string): Promise<SessionView[]> {
  const firestore = await getFirestoreDb();
  if (!firestore) return [];
  const snapshot = await firestore.collection("huntSessions").where("ownerId", "==", userId).get().catch(() => null);
  if (!snapshot) return [];
  const views: SessionView[] = [];
  for (const doc of snapshot.docs) {
    const data = doc.data() as Record<string, unknown> | undefined;
    const raw = data?.view;
    if (typeof raw !== "string") continue;
    try {
      const parsed = JSON.parse(raw) as SessionView;
      views.push({ ...parsed, id: doc.id });
    } catch {
      // ignora documentos com payload inválido
    }
  }
  return views.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

function buildDashboardData(viewsAsc: SessionView[], characters: UserCharacterRow[]): UserDashboardData {
  const views = viewsAsc;
  const totalHours = views.reduce((total, view) => total + view.durationMinutes, 0) / 60;
  const totalXp = views.reduce((total, view) => total + view.xpGained, 0);
  const totalBalance = views.reduce((total, view) => total + view.balance, 0);
  const totalSupplies = views.reduce((total, view) => total + view.suppliesTotal, 0);

  const lastSeven = views.slice(-7);
  const previousSeven = views.slice(-14, -7);
  const recentXpDelta =
    lastSeven.length >= 2 && previousSeven.length >= 2
      ? percentDelta(average(previousSeven.map((view) => view.xpPerHour)), average(lastSeven.map((view) => view.xpPerHour)))
      : null;
  const recentBalanceDelta =
    lastSeven.length >= 2 && previousSeven.length >= 2
      ? percentDelta(
          average(previousSeven.map((view) => view.balancePerHour)),
          average(lastSeven.map((view) => view.balancePerHour)),
        )
      : null;

  const huntMap = new Map<string, { slug: string; name: string; accent: string; sessions: SessionView[] }>();
  for (const view of views) {
    const existing = huntMap.get(view.hunt.slug);
    if (existing) existing.sessions.push(view);
    else huntMap.set(view.hunt.slug, { slug: view.hunt.slug, name: view.hunt.name, accent: view.hunt.accent, sessions: [view] });
  }

  const huntBreakdown = [...huntMap.values()]
    .map((entry) => ({
      slug: entry.slug,
      name: entry.name,
      accent: entry.accent,
      count: entry.sessions.length,
      xpPerHour: average(entry.sessions.map((view) => view.xpPerHour)),
      balancePerHour: average(entry.sessions.map((view) => view.balancePerHour)),
    }))
    .sort((a, b) => b.xpPerHour - a.xpPerHour)
    .slice(0, 5);

  return {
    stats: {
      totalSessions: views.length,
      publicSessions: views.filter((view) => view.visibility === "PUBLIC").length,
      totalXp: round(totalXp, 0),
      totalBalance: round(totalBalance, 0),
      totalHours: round(totalHours, 1),
      xpPerHour: totalHours > 0 ? round(totalXp / totalHours, 0) : 0,
      balancePerHour: totalHours > 0 ? round(totalBalance / totalHours, 0) : 0,
      avgSuppliesPerHour: totalHours > 0 ? round(totalSupplies / totalHours, 0) : 0,
      recentXpDelta,
      recentBalanceDelta,
    },
    sessions: views,
    recentSessions: [...views].reverse().slice(0, 6),
    huntBreakdown,
    characters: characters.map((character) => ({
      id: character.id,
      name: character.name,
      vocation: character.vocation,
      level: character.level,
      accountType: character.accountType,
      sessionCount: character.sessionCount,
    })),
  };
}

export async function getUserDashboard(userId: string): Promise<UserDashboardData> {
  if (!isDatabaseConfigured) {
    const [viewsDesc, characterRows] = await Promise.all([
      listFirestoreUserSessions(userId),
      getCharactersWithStats(userId),
    ]);
    const viewsAsc = [...viewsDesc].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
    const characters: UserCharacterRow[] = characterRows.map((character) => ({
      id: character.id,
      name: character.name,
      vocation: character.vocation,
      level: character.level,
      accountType: character.accountType,
      sessionCount: character.sessionCount,
    }));
    const data = buildDashboardData(viewsAsc, characters);
    // recentSessions é "últimas 6" — precisa estar na ordem desc para slice(0,6) bater com a versão Prisma.
    data.recentSessions = [...viewsDesc].slice(0, 6);
    return data;
  }

  const [records, aggregate, characters] = await Promise.all([
    db.huntSession.findMany({
      where: { userId },
      include: sessionInclude,
      orderBy: { startedAt: "asc" },
    }),
    db.huntSession.aggregate({
      where: { userId },
      _count: true,
      _sum: { xpGained: true, balance: true, suppliesTotal: true, durationMinutes: true },
    }),
    db.character.findMany({
      where: { userId },
      orderBy: { level: "desc" },
      include: { _count: { select: { huntSessions: true } } },
    }),
  ]);

  const views = records.map(toSessionView);
  const totalHours = (aggregate._sum.durationMinutes ?? 0) / 60;
  const totalXp = aggregate._sum.xpGained ?? 0;
  const totalBalance = aggregate._sum.balance ?? 0;

  const lastSeven = views.slice(-7);
  const previousSeven = views.slice(-14, -7);
  const recentXpDelta =
    lastSeven.length >= 2 && previousSeven.length >= 2
      ? percentDelta(average(previousSeven.map((view) => view.xpPerHour)), average(lastSeven.map((view) => view.xpPerHour)))
      : null;
  const recentBalanceDelta =
    lastSeven.length >= 2 && previousSeven.length >= 2
      ? percentDelta(
          average(previousSeven.map((view) => view.balancePerHour)),
          average(lastSeven.map((view) => view.balancePerHour)),
        )
      : null;

  const huntMap = new Map<string, { slug: string; name: string; accent: string; sessions: SessionView[] }>();
  for (const view of views) {
    const existing = huntMap.get(view.hunt.slug);
    if (existing) existing.sessions.push(view);
    else huntMap.set(view.hunt.slug, { slug: view.hunt.slug, name: view.hunt.name, accent: view.hunt.accent, sessions: [view] });
  }

  const huntBreakdown = [...huntMap.values()]
    .map((entry) => ({
      slug: entry.slug,
      name: entry.name,
      accent: entry.accent,
      count: entry.sessions.length,
      xpPerHour: average(entry.sessions.map((view) => view.xpPerHour)),
      balancePerHour: average(entry.sessions.map((view) => view.balancePerHour)),
    }))
    .sort((a, b) => b.xpPerHour - a.xpPerHour)
    .slice(0, 5);

  return {
    stats: {
      totalSessions: aggregate._count,
      publicSessions: views.filter((view) => view.visibility === "PUBLIC").length,
      totalXp: round(totalXp, 0),
      totalBalance: round(totalBalance, 0),
      totalHours: round(totalHours, 1),
      xpPerHour: totalHours > 0 ? round(totalXp / totalHours, 0) : 0,
      balancePerHour: totalHours > 0 ? round(totalBalance / totalHours, 0) : 0,
      avgSuppliesPerHour:
        totalHours > 0 ? round((aggregate._sum.suppliesTotal ?? 0) / totalHours, 0) : 0,
      recentXpDelta,
      recentBalanceDelta,
    },
    sessions: views,
    recentSessions: [...views].reverse().slice(0, 6),
    huntBreakdown,
    characters: characters.map((character) => ({
      id: character.id,
      name: character.name,
      vocation: character.vocation,
      level: character.level,
      accountType: character.accountType,
      sessionCount: character._count.huntSessions,
    })),
  };
}

function filterViews(views: SessionView[], filters: SessionFilters): SessionView[] {
  const query = filters.q?.trim().toLowerCase();
  return views.filter((view) => {
    if (filters.visibility && (filters.visibility === "PUBLIC" || filters.visibility === "PRIVATE") && view.visibility !== filters.visibility) {
      return false;
    }
    if (filters.vocation && view.vocation !== filters.vocation) return false;
    if (filters.hunt && view.hunt.slug !== filters.hunt) return false;
    if (filters.event === "events" && !view.isEvent) return false;
    if (filters.event === "normal" && view.isEvent) return false;
    if (filters.character && view.characterName !== filters.character) return false;
    if (query) {
      const haystack = [view.hunt.name, view.hunt.city, view.characterName, view.title ?? ""].join(" ").toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export interface SessionFilters {
  q?: string;
  visibility?: string;
  hunt?: string;
  vocation?: string;
  event?: string;
  character?: string;
}

export async function getUserSessions(userId: string, filters: SessionFilters = {}): Promise<SessionView[]> {
  if (!isDatabaseConfigured) {
    const views = await listFirestoreUserSessions(userId);
    return filterViews(views, filters);
  }

  const where: Record<string, unknown> = { userId };
  if (filters.visibility === "PUBLIC" || filters.visibility === "PRIVATE") where.visibility = filters.visibility;
  if (filters.vocation) where.vocation = filters.vocation;
  if (filters.hunt) where.huntLocation = { slug: filters.hunt };
  if (filters.event === "events") where.isEvent = true;
  if (filters.event === "normal") where.isEvent = false;

  const records = await db.huntSession.findMany({
    where,
    include: sessionInclude,
    orderBy: { startedAt: "desc" },
  });

  const views = records.map(toSessionView);
  return filterViews(views, filters);
}

export async function getSessionForUser(sessionId: string, userId: string): Promise<SessionView | null> {
  if (!isDatabaseConfigured) {
    const firestore = await getFirestoreDb();
    if (!firestore) return null;
    const snap = await firestore.collection("huntSessions").doc(sessionId).get().catch(() => null);
    if (!snap || !snap.exists) return null;
    const data = snap.data() as Record<string, unknown> | undefined;
    if (String(data?.ownerId ?? "") !== userId) return null;
    const raw = data?.view;
    if (typeof raw !== "string") return null;
    try {
      const parsed = JSON.parse(raw) as SessionView;
      return { ...parsed, id: sessionId };
    } catch {
      return null;
    }
  }
  const record = await db.huntSession.findFirst({
    where: { id: sessionId, userId },
    include: sessionInclude,
  });
  return record ? toSessionView(record) : null;
}

export async function getPublicSession(sessionId: string): Promise<SessionView | null> {
  if (!isDatabaseConfigured) {
    const firestore = await getFirestoreDb();
    if (!firestore) return null;
    const snap = await firestore.collection("huntSessions").doc(sessionId).get().catch(() => null);
    if (!snap || !snap.exists) return null;
    const data = snap.data() as Record<string, unknown> | undefined;
    if (String(data?.visibility ?? "") !== "PUBLIC") return null;
    const raw = data?.view;
    if (typeof raw !== "string") return null;
    try {
      const parsed = JSON.parse(raw) as SessionView;
      return { ...parsed, id: sessionId };
    } catch {
      return null;
    }
  }
  const record = await db.huntSession.findFirst({
    where: { id: sessionId, visibility: "PUBLIC" },
    include: sessionInclude,
  });
  return record ? toSessionView(record) : null;
}

export async function getUserHuntOptions(userId: string): Promise<Array<{ slug: string; name: string; city: string }>> {
  if (!isDatabaseConfigured) {
    const views = await listFirestoreUserSessions(userId);
    const map = new Map<string, { slug: string; name: string; city: string }>();
    for (const view of views) {
      if (!map.has(view.hunt.slug)) map.set(view.hunt.slug, { slug: view.hunt.slug, name: view.hunt.name, city: view.hunt.city });
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }
  const records = await db.huntSession.findMany({
    where: { userId },
    select: { huntLocation: { select: { slug: true, name: true, city: true } } },
  });
  const map = new Map<string, { slug: string; name: string; city: string }>();
  for (const record of records) map.set(record.huntLocation.slug, record.huntLocation);
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export function totalsByHunt(sessions: SessionView[]): Array<{ slug: string; name: string; xpPerHour: number; balancePerHour: number }> {
  const map = new Map<string, SessionView[]>();
  for (const session of sessions) {
    const list = map.get(session.hunt.slug) ?? [];
    list.push(session);
    map.set(session.hunt.slug, list);
  }
  return [...map.entries()].map(([slug, list]) => ({
    slug,
    name: list[0].hunt.name,
    xpPerHour: average(list.map((session) => session.xpPerHour)),
    balancePerHour: average(list.map((session) => session.balancePerHour)),
  }));
}

export function sumKillQuantity(session: SessionView): number {
  return sum(session.kills.map((kill) => kill.quantity));
}
