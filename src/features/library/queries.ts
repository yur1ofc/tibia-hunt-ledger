import { db } from "@/lib/db";
import { worldMeta, type ItemCategory, type WorldRegion } from "@/lib/domain";

export async function getCreatureDirectory(query = ""): Promise<
  Array<{
    id: string;
    slug: string;
    name: string;
    hp: number;
    xp: number;
    weaknesses: string[];
    isBoss: boolean;
    locationNames: string[];
    dropCount: number;
  }>
> {
  const creatures = await db.creature.findMany({
    include: {
      locations: { include: { huntLocation: { select: { name: true, slug: true } } } },
      _count: { select: { drops: true, kills: true } },
    },
    orderBy: { name: "asc" },
  });
  const term = query.trim().toLowerCase();
  return creatures
    .filter((creature) => !term || creature.name.toLowerCase().includes(term))
    .map((creature) => ({
      id: creature.id,
      slug: creature.slug,
      name: creature.name,
      hp: creature.hp,
      xp: creature.xp,
      weaknesses: safeArray(creature.weaknessesJson),
      isBoss: creature.isBoss,
      locationNames: creature.locations.map((entry) => entry.huntLocation.name),
      dropCount: creature._count.drops,
    }));
}

export async function getCreatureDetail(slug: string) {
  const creature = await db.creature.findUnique({
    where: { slug },
    include: {
      locations: { include: { huntLocation: { select: { slug: true, name: true, city: true } } } },
      drops: { include: { item: true } },
      kills: { select: { quantity: true, session: { select: { xpPerHour: true } } } },
    },
  });
  if (!creature) return null;
  const totalKills = creature.kills.reduce((total, kill) => total + kill.quantity, 0);
  const sessions = creature.kills.length;
  const avgXp = sessions
    ? creature.kills.reduce((total, kill) => total + kill.session.xpPerHour, 0) / sessions
    : 0;
  return {
    ...creature,
    weaknesses: safeArray(creature.weaknessesJson),
    immunities: safeArray(creature.immunitiesJson),
    totalKills,
    avgXpPerHour: Math.round(avgXp),
    drops: creature.drops.sort((a, b) => (b.item.marketValue ?? b.item.npcValue) - (a.item.marketValue ?? a.item.npcValue)),
  };
}

export async function getItemDirectory(
  query = "",
  category?: string,
  world?: string,
  region?: WorldRegion | "",
): Promise<
  Array<{
    id: string;
    slug: string;
    name: string;
    category: string;
    npcValue: number;
    marketValue: number | null;
    imbuementTags: string;
    isConsumable: boolean;
    dropCount: number;
  }>
> {
  // Quando um mundo/região é informado, restringe aos itens que aparecem em
  // sessões públicas daquele recorte (loot ou supplies) — a economia varia por mundo.
  let worldItemIds: Set<string> | null = null;
  if (world || region) {
    const sessionWhere: Record<string, unknown> = { visibility: "PUBLIC" };
    if (world) sessionWhere.world = { equals: world, mode: "insensitive" };
    else if (region) {
      const names = (await db.huntSession.findMany({ where: sessionWhere, select: { world: true }, distinct: ["world"] }))
        .map((row) => row.world)
        .filter((name): name is string => typeof name === "string" && worldMeta(name)?.region === region);
      sessionWhere.world = { in: names };
    }
    const [drops, supplies] = await Promise.all([
      db.sessionItem.findMany({ where: { session: sessionWhere }, select: { itemId: true }, distinct: ["itemId"] }),
      db.sessionSupply.findMany({ where: { session: sessionWhere }, select: { itemId: true }, distinct: ["itemId"] }),
    ]);
    worldItemIds = new Set([...drops, ...supplies].map((row) => row.itemId).filter((id): id is string => Boolean(id)));
  }

  const items = await db.item.findMany({
    include: { _count: { select: { drops: true } } },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  const term = query.trim().toLowerCase();
  return items
    .filter((item) => {
      if (term && !item.name.toLowerCase().includes(term)) return false;
      if (category && category !== "ALL" && item.category !== (category as ItemCategory)) return false;
      if (worldItemIds && !worldItemIds.has(item.id)) return false;
      return true;
    })
    .map((item) => ({
      id: item.id,
      slug: item.slug,
      name: item.name,
      category: item.category,
      npcValue: item.npcValue,
      marketValue: item.marketValue,
      imbuementTags: item.imbuementTags,
      isConsumable: item.isConsumable,
      dropCount: item._count.drops,
    }));
}

export async function getItemDetail(slug: string) {
  const item = await db.item.findUnique({
    where: { slug },
    include: {
      drops: {
        include: {
          creature: { select: { slug: true, name: true, xp: true, hp: true } },
        },
      },
    },
  });
  if (!item) return null;
  return {
    ...item,
    imbuementTags: item.imbuementTags ? item.imbuementTags.split(",").filter(Boolean) : [],
    drops: item.drops.sort((a, b) => b.creature.xp - a.creature.xp),
  };
}

export async function getLibraryCounts(): Promise<{ creatures: number; items: number }> {
  const [creatures, items] = await Promise.all([db.creature.count(), db.item.count()]);
  return { creatures, items };
}

export interface BestiaryEntry {
  slug: string;
  name: string;
  hp: number;
  xp: number;
  isBoss: boolean;
  dropCount: number;
}

export interface BestiaryClassGroup {
  className: string;
  entries: BestiaryEntry[];
}

/** Criaturas agrupadas por bestiaryClass (null vai para "Sem classe"). */
export async function getBestiary(query = ""): Promise<BestiaryClassGroup[]> {
  const creatures = await db.creature.findMany({
    select: { slug: true, name: true, hp: true, xp: true, isBoss: true, bestiaryClass: true, _count: { select: { drops: true } } },
    orderBy: { name: "asc" },
  });
  const term = query.trim().toLowerCase();
  const groups = new Map<string, BestiaryEntry[]>();
  for (const creature of creatures) {
    if (term && !creature.name.toLowerCase().includes(term)) continue;
    const key = creature.bestiaryClass ?? "Sem classe";
    const list = groups.get(key) ?? [];
    list.push({
      slug: creature.slug,
      name: creature.name,
      hp: creature.hp,
      xp: creature.xp,
      isBoss: creature.isBoss,
      dropCount: creature._count.drops,
    });
    groups.set(key, list);
  }
  return [...groups.entries()]
    .map(([className, entries]) => ({ className, entries }))
    .sort((a, b) => a.className.localeCompare(b.className, "pt-BR"));
}

function safeArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === "string") : [];
  } catch {
    return [];
  }
}
