import { db } from "@/lib/db";

export interface FiendishSpotView {
  id: string;
  slug: string;
  name: string;
  creatureSlug: string | null;
  x: number;
  y: number;
  z: number;
  notes: string | null;
  source: string;
  lastSeenAt: Date | null;
}

/**
 * Spots de criaturas Fiendish cadastrados.
 *
 * DEPENDÊNCIA EXTERNA: os dados são de atualização DIÁRIA (TibiaWiki — a
 * criatura fiendish do dia e seus locais mudam todo dia). A tabela começa
 * vazia; para popular, rode scripts/scrape-fiendish.ts (raspa a TibiaWiki)
 * ou cadastre manualmente. O /map mostra esses spots numa camada própria,
 * separada dos spawns reais (TibiaRoute/estático) e das hunts/rotas salvas.
 */
export async function getFiendishSpots(): Promise<FiendishSpotView[]> {
  const spots = await db.fiendishSpot.findMany({ orderBy: [{ z: "asc" }, { name: "asc" }] });
  return spots.map((spot) => ({
    id: spot.id,
    slug: spot.slug,
    name: spot.name,
    creatureSlug: spot.creatureSlug,
    x: spot.x,
    y: spot.y,
    z: spot.z,
    notes: spot.notes,
    source: spot.source,
    lastSeenAt: spot.lastSeenAt,
  }));
}
