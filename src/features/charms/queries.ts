import { db } from "@/lib/db";

export interface CharmView {
  slug: string;
  name: string;
  description: string | null;
  /** Custo em charm points — null até curadoria externa (TibiaWiki). */
  pointsCost: number | null;
  icon: string | null;
}

/**
 * Charms cadastrados (tabela Charm).
 *
 * DEPENDÊNCIA EXTERNA: pointsCost (custo em charm points de cada charm) vem da
 * TibiaWiki e fica null até a curadoria externa — não inventamos valores.
 * Os nomes são públicos e entram via scripts/seed-charms.ts.
 */
export async function getCharms(): Promise<CharmView[]> {
  const charms = await db.charm.findMany({ orderBy: { name: "asc" } });
  return charms.map((charm) => ({
    slug: charm.slug,
    name: charm.name,
    description: charm.description,
    pointsCost: charm.pointsCost,
    icon: charm.icon,
  }));
}
