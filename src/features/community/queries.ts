import { db, isDatabaseConfigured } from "@/lib/db";
import { getStaticHuntCards, STATIC_CREATURES, STATIC_ITEMS } from "@/lib/catalog";

const STATIC_CREATURE_COUNT = STATIC_CREATURES.length;
const STATIC_ITEM_COUNT = STATIC_ITEMS.length;
import boostedJson from "@/features/boosted/boosted.json";
import type { GameEvent, HuntLocation } from "@prisma/client";
import { average, round } from "@/lib/metrics";
import { LEVEL_BANDS, levelBandFor, worldMeta, type Difficulty, type Goal, type Vocation, VOCATION_META } from "@/lib/domain";
import { sessionInclude, toSessionView, type SessionView } from "@/features/sessions/dto";
import type { CommunityFilters } from "./filters";

interface PublicSessionScalar {
  id: string;
  huntLocationId: string;
  vocation: string;
  characterLevel: number;
  accountType: string;
  hasImbuements: boolean;
  xpPerHour: number;
  lootPerHour: number;
  suppliesPerHour: number;
  balancePerHour: number;
  durationMinutes: number;
  isEvent: boolean;
  world: string | null;
  huntLocation: { slug: string; name: string; city: string; accent: string };
}

export interface CommunityHuntCard {
  slug: string;
  name: string;
  city: string;
  region: string | null;
  description: string;
  minLevel: number;
  maxLevel: number;
  difficulty: Difficulty;
  tags: string[];
  accent: string;
  sessionCount: number;
  eventCount: number;
  avgXpPerHour: number;
  avgBalancePerHour: number;
  avgSuppliesPerHour: number;
  avgLootPerHour: number;
  avgDurationMinutes: number;
  observedMinLevel: number;
  observedMaxLevel: number;
  vocations: Vocation[];
  /** Primeiras criaturas vinculadas à hunt (para sprites no card). */
  creatures: Array<{ slug: string; name: string }>;
  score: number;
}

function applySessionFilters(
  sessions: PublicSessionScalar[],
  filters: CommunityFilters,
): PublicSessionScalar[] {
  const query = filters.q.toLowerCase();
  return sessions.filter((session) => {
    if (filters.vocation && session.vocation !== filters.vocation) return false;
    if (filters.levelMin && session.characterLevel < filters.levelMin) return false;
    if (filters.levelMax && session.characterLevel > filters.levelMax) return false;
    if (filters.account && session.accountType !== filters.account) return false;
    if (filters.imbuements === "yes" && !session.hasImbuements) return false;
    if (filters.imbuements === "no" && session.hasImbuements) return false;
    if (filters.goal === "ZERO_WASTE" && session.balancePerHour < 0) return false;
    if (filters.world && (session.world ?? "").toLowerCase() !== filters.world.toLowerCase()) return false;
    if (filters.region) {
      const worldRegion = session.world ? worldMeta(session.world)?.region : undefined;
      if (worldRegion !== filters.region) return false;
    }
    if (query) {
      const haystack = `${session.huntLocation.name} ${session.huntLocation.city}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export async function getCommunityCatalog(filters: CommunityFilters): Promise<{
  hunts: CommunityHuntCard[];
  totalSessions: number;
  matchingSessions: number;
  eventCount: number;
  totalHunts: number;
  updatedAt: Date;
}> {
  // Sem banco relacional (ex.: Vercel sem DATABASE_URL): catálogo estático de
  // fallback (src/lib/catalog.ts) — hunts reais do seed, métricas zeradas.
  if (!isDatabaseConfigured) {
    const staticCards = getStaticHuntCards().map((card) => ({
      ...card,
      vocations: [] as Vocation[],
      difficulty: card.difficulty as Difficulty,
    }));
    const query = filters.q.toLowerCase();
    const filteredCards = query
      ? staticCards.filter(
          (card) =>
            `${card.name} ${card.city}`.toLowerCase().includes(query) ||
            card.creatures.some((c) => c.name.toLowerCase().includes(query)),
        )
      : staticCards;
    return {
      hunts: filteredCards,
      totalSessions: 0,
      matchingSessions: 0,
      eventCount: 0,
      totalHunts: staticCards.length,
      updatedAt: new Date(),
    };
  }

  const [hunts, sessions, eventCount, totalSessions, huntCreatures] = await Promise.all([
    db.huntLocation.findMany({ orderBy: { name: "asc" } }),
    db.huntSession.findMany({
      where: { visibility: "PUBLIC", isEvent: false },
      select: {
        id: true,
        huntLocationId: true,
        vocation: true,
        characterLevel: true,
        accountType: true,
        hasImbuements: true,
        xpPerHour: true,
        lootPerHour: true,
        suppliesPerHour: true,
        balancePerHour: true,
        durationMinutes: true,
        isEvent: true,
        world: true,
        huntLocation: { select: { slug: true, name: true, city: true, accent: true } },
      },
    }),
    db.huntSession.count({ where: { visibility: "PUBLIC", isEvent: true } }),
    db.huntSession.count({ where: { visibility: "PUBLIC", isEvent: false } }),
    db.huntLocationCreature.findMany({
      include: { creature: { select: { slug: true, name: true } } },
    }),
  ]);

  const creaturesByHunt = new Map<string, Array<{ slug: string; name: string }>>();
  for (const link of huntCreatures) {
    const list = creaturesByHunt.get(link.huntLocationId) ?? [];
    list.push({ slug: link.creature.slug, name: link.creature.name });
    creaturesByHunt.set(link.huntLocationId, list);
  }

  const filtered = applySessionFilters(sessions as PublicSessionScalar[], filters);
  const byHunt = new Map<string, PublicSessionScalar[]>();
  for (const session of filtered) {
    const list = byHunt.get(session.huntLocationId) ?? [];
    list.push(session);
    byHunt.set(session.huntLocationId, list);
  }

  const boostedCreatureSlug = (boostedJson as { creatureSlug?: string | null }).creatureSlug ?? null;

  const cards: CommunityHuntCard[] = [];
  for (const hunt of hunts) {
    const huntSessions = byHunt.get(hunt.id) ?? [];
    if (huntSessions.length === 0) continue;
    const huntTags = safeTags(hunt.tagsJson);
    const huntCreatureSlugs = (creaturesByHunt.get(hunt.id) ?? []).map((c) => c.slug);
    // Filtros no nível do card (não da sessão): formato de equipe e criatura boosted.
    if (filters.team === "SOLO" && !huntTags.includes("solo")) continue;
    if (filters.team === "DUO" && !huntTags.includes("duo")) continue;
    if (filters.boosted && (!boostedCreatureSlug || !huntCreatureSlugs.includes(boostedCreatureSlug))) continue;
    const avgXp = average(huntSessions.map((session) => session.xpPerHour));
    const avgBalance = average(huntSessions.map((session) => session.balancePerHour));
    const avgSupplies = average(huntSessions.map((session) => session.suppliesPerHour));
    const avgLoot = average(huntSessions.map((session) => session.lootPerHour));
    const score =
      filters.goal === "PROFIT" ? avgBalance : filters.goal === "ZERO_WASTE" ? -avgSupplies : avgXp;
    const vocations = [...new Set(huntSessions.map((session) => session.vocation as Vocation))].sort(
      (a, b) => VOCATIONS_ORDER.indexOf(a) - VOCATIONS_ORDER.indexOf(b),
    );
    if (filters.team === "QUAD" && vocations.length < 4) continue;

    cards.push({
      slug: hunt.slug,
      name: hunt.name,
      city: hunt.city,
      region: hunt.region,
      description: hunt.description,
      minLevel: hunt.minLevel,
      maxLevel: hunt.maxLevel,
      difficulty: hunt.difficulty as Difficulty,
      tags: huntTags,
      accent: hunt.accent,
      sessionCount: huntSessions.length,
      eventCount: eventCount,
      avgXpPerHour: avgXp,
      avgBalancePerHour: avgBalance,
      avgSuppliesPerHour: avgSupplies,
      avgLootPerHour: avgLoot,
      avgDurationMinutes: average(huntSessions.map((session) => session.durationMinutes)),
      observedMinLevel: Math.min(...huntSessions.map((session) => session.characterLevel)),
      observedMaxLevel: Math.max(...huntSessions.map((session) => session.characterLevel)),
      vocations,
      creatures: (creaturesByHunt.get(hunt.id) ?? []).slice(0, 4),
      score,
    });
  }

  cards.sort((a, b) => b.score - a.score);

  return {
    hunts: cards,
    totalSessions,
    matchingSessions: filtered.length,
    eventCount,
    totalHunts: hunts.length,
    updatedAt: new Date(),
  };
}

const VOCATIONS_ORDER: Vocation[] = ["KNIGHT", "PALADIN", "SORCERER", "DRUID"];

function safeTags(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((tag): tag is string => typeof tag === "string") : [];
  } catch {
    return [];
  }
}

export interface HuntSegment {
  key: string;
  label: string;
  count: number;
  avgXpPerHour: number;
  avgBalancePerHour: number;
  avgSuppliesPerHour: number;
  minLevel: number;
  maxLevel: number;
}

export interface HuntDetail {
  hunt: HuntLocation & {
    creatures: Array<{
      note: string | null;
      creature: {
        id: string;
        slug: string;
        name: string;
        hp: number;
        xp: number;
        weaknessesJson: string;
        drops: Array<{ item: { slug: string; name: string; npcValue: number; marketValue: number | null } }>;
      };
    }>;
    routes: Array<{ id: string; name: string; description: string | null; waypointsJson: string }>;
  };
  tags: string[];
  normalSessions: SessionView[];
  eventSessions: SessionView[];
  averageXp: number;
  averageBalance: number;
  averageSupplies: number;
  averageLoot: number;
  averageDuration: number;
  bestXpSession: SessionView | null;
  segmentsByBand: HuntSegment[];
  segmentsByVocation: HuntSegment[];
  events: GameEvent[];
  allPublicCount: number;
}

export async function getHuntDetail(slug: string): Promise<HuntDetail | null> {
  const hunt = await db.huntLocation.findUnique({
    where: { slug },
    include: {
      creatures: {
        include: {
          creature: {
            include: {
              drops: { include: { item: { select: { slug: true, name: true, npcValue: true, marketValue: true } } } },
            },
          },
        },
      },
      routes: true,
    },
  });
  if (!hunt) return null;

  const records = await db.huntSession.findMany({
    where: { huntLocationId: hunt.id, visibility: "PUBLIC" },
    include: sessionInclude,
    orderBy: { startedAt: "desc" },
  });
  const views = records.map(toSessionView);
  const normal = views.filter((view) => !view.isEvent);
  const events = views.filter((view) => view.isEvent);

  const segment = (key: string, label: string, sessions: SessionView[]): HuntSegment => ({
    key,
    label,
    count: sessions.length,
    avgXpPerHour: average(sessions.map((session) => session.xpPerHour)),
    avgBalancePerHour: average(sessions.map((session) => session.balancePerHour)),
    avgSuppliesPerHour: average(sessions.map((session) => session.suppliesPerHour)),
    minLevel: sessions.length ? Math.min(...sessions.map((session) => session.characterLevel)) : hunt.minLevel,
    maxLevel: sessions.length ? Math.max(...sessions.map((session) => session.characterLevel)) : hunt.maxLevel,
  });

  const segmentsByBand = LEVEL_BANDS.map((band) =>
    segment(
      band.id,
      band.label,
      normal.filter((session) => levelBandFor(session.characterLevel).id === band.id),
    ),
  ).filter((entry) => entry.count > 0);

  const segmentsByVocation = VOCATIONS_ORDER.map((vocation) =>
    segment(vocation, VOCATION_META[vocation].label, normal.filter((session) => session.vocation === vocation)),
  ).filter((entry) => entry.count > 0);

  const sortedByXp = [...normal].sort((a, b) => b.xpPerHour - a.xpPerHour);

  const eventRecords = await db.gameEvent.findMany({
    where: { sessions: { some: { session: { huntLocationId: hunt.id, visibility: "PUBLIC" } } } },
    orderBy: { name: "asc" },
  });

  return {
    hunt: hunt as HuntDetail["hunt"],
    tags: safeTags(hunt.tagsJson),
    normalSessions: sortedByXp,
    eventSessions: events.sort((a, b) => b.xpPerHour - a.xpPerHour),
    averageXp: average(normal.map((session) => session.xpPerHour)),
    averageBalance: average(normal.map((session) => session.balancePerHour)),
    averageSupplies: average(normal.map((session) => session.suppliesPerHour)),
    averageLoot: average(normal.map((session) => session.lootPerHour)),
    averageDuration: average(normal.map((session) => session.durationMinutes)),
    bestXpSession: sortedByXp[0] ?? null,
    segmentsByBand,
    segmentsByVocation,
    events: eventRecords,
    allPublicCount: views.length,
  };
}

export async function getCommunityHighlights(limit = 3): Promise<CommunityHuntCard[]> {
  const catalog = await getCommunityCatalog({
    q: "",
    vocation: "",
    levelMin: null,
    levelMax: null,
    goal: "XP" as Goal,
    account: "",
    imbuements: "",
    world: "",
    region: "",
    team: "",
    boosted: false,
  });
  return catalog.hunts.slice(0, limit);
}

export async function getPlatformStats(): Promise<{
  sessions: number;
  publicSessions: number;
  hunts: number;
  creatures: number;
  items: number;
  characters: number;
  avgXpPerHour: number;
  avgProfitPerHour: number;
}> {
  // Sem banco relacional: contagens do catálogo estático, métricas zeradas.
  if (!isDatabaseConfigured) {
    const staticCards = getStaticHuntCards();
    return {
      sessions: 0,
      publicSessions: 0,
      hunts: staticCards.length,
      creatures: STATIC_CREATURE_COUNT,
      items: STATIC_ITEM_COUNT,
      characters: 0,
      avgXpPerHour: 0,
      avgProfitPerHour: 0,
    };
  }
  const [sessions, publicSessions, hunts, creatures, items, characters, aggregate] = await Promise.all([
    db.huntSession.count(),
    db.huntSession.count({ where: { visibility: "PUBLIC" } }),
    db.huntLocation.count(),
    db.creature.count(),
    db.item.count(),
    db.character.count(),
    db.huntSession.aggregate({
      where: { visibility: "PUBLIC", isEvent: false },
      _avg: { xpPerHour: true, balancePerHour: true },
    }),
  ]);
  return {
    sessions,
    publicSessions,
    hunts,
    creatures,
    items,
    characters,
    avgXpPerHour: round(aggregate._avg.xpPerHour ?? 0, 0),
    avgProfitPerHour: round(aggregate._avg.balancePerHour ?? 0, 0),
  };
}
