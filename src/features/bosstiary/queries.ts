import { db } from "@/lib/db";

export interface BosstiaryEntry {
  slug: string;
  name: string;
  hp: number;
  xp: number;
  bestiaryClass: string | null;
  dropCount: number;
  hunts: Array<{ slug: string; name: string }>;
}

export interface BosstiaryGroup {
  className: string;
  entries: BosstiaryEntry[];
}

/**
 * Bosses do catálogo (Creature.isBoss = true), agrupados por bestiaryClass,
 * com os hunts vinculados a cada boss e a contagem de drops cadastrados.
 *
 * NOTA / CURADORIA: hoje nenhum Creature está marcado como boss no banco —
 * a página /bosstiary mostra EmptyState até a curadoria marcar os bosses.
 * Marcar isBoss é curadoria local; a lista oficial de bosses do Tibia vem da
 * TibiaWiki (ver scripts/scrape-fiendish.ts para o padrão de scraping externo).
 */
export async function getBosstiary(query = ""): Promise<BosstiaryGroup[]> {
  const bosses = await db.creature.findMany({
    where: { isBoss: true },
    select: {
      slug: true,
      name: true,
      hp: true,
      xp: true,
      bestiaryClass: true,
      _count: { select: { drops: true } },
      locations: { select: { huntLocation: { select: { slug: true, name: true } } } },
    },
    orderBy: { name: "asc" },
  });
  const term = query.trim().toLowerCase();
  const groups = new Map<string, BosstiaryEntry[]>();
  for (const boss of bosses) {
    if (term && !boss.name.toLowerCase().includes(term)) continue;
    const key = boss.bestiaryClass ?? "Sem classe";
    const list = groups.get(key) ?? [];
    list.push({
      slug: boss.slug,
      name: boss.name,
      hp: boss.hp,
      xp: boss.xp,
      bestiaryClass: boss.bestiaryClass,
      dropCount: boss._count.drops,
      hunts: boss.locations.map((link) => ({
        slug: link.huntLocation.slug,
        name: link.huntLocation.name,
      })),
    });
    groups.set(key, list);
  }
  return [...groups.entries()]
    .map(([className, entries]) => ({ className, entries }))
    .sort((a, b) => a.className.localeCompare(b.className, "pt-BR"));
}
