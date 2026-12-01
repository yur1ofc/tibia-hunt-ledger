import { db } from "@/lib/db";
import boostedJson from "@/features/boosted/boosted.json";

interface BoostedFile {
  fetchedAt: string;
  creatureSlug: string | null;
  bossSlug: string | null;
}

export interface BoostedView {
  fetchedAt: string;
  creature: { slug: string; name: string; xp: number; isBoss: boolean } | null;
  boss: { slug: string; name: string; xp: number; isBoss: boolean } | null;
}

/**
 * Criatura/boss impulsionadas do dia, conforme raspado da TibiaWiki
 * (scripts/scrape-wiki-drops.ts → src/features/boosted/boosted.json).
 * Slugs que não existem no catálogo são descartados (null).
 */
export async function getBoosted(): Promise<BoostedView> {
  const file = boostedJson as BoostedFile;
  const slugs = [file.creatureSlug, file.bossSlug].filter((s): s is string => Boolean(s));
  if (slugs.length === 0) {
    return { fetchedAt: file.fetchedAt, creature: null, boss: null };
  }
  const creatures = await db.creature.findMany({
    where: { slug: { in: slugs } },
    select: { slug: true, name: true, xp: true, isBoss: true },
  });
  const bySlug = new Map(creatures.map((c) => [c.slug, c]));
  return {
    fetchedAt: file.fetchedAt,
    creature: (file.creatureSlug && bySlug.get(file.creatureSlug)) || null,
    boss: (file.bossSlug && bySlug.get(file.bossSlug)) || null,
  };
}
