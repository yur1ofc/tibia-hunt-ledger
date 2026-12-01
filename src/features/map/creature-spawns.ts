/**
 * Base de spawns REAIS de criaturas, keyed por slug do catálogo (Creature.slug).
 *
 * Cada entrada traz pontos reais (x, y, z) no sistema de coordenadas do jogo —
 * a mesma base dos tiles de public/map-tiles (1 tile = 256 coordenadas, CRS.Simple
 * com latlng = [-y, x]). Para cobrir mais criaturas do catálogo, basta adicionar
 * entradas aqui (ou plugar um scraper que escreva neste formato); o seletor do
 * /map e a camada de marcadores consomem este módulo via getMapData().
 *
 * Fontes das coordenadas abaixo: waypoints/rotas reais cadastrados no seed
 * (prisma/seed.ts + scripts/fix-map-coords.ts) — Arena & Zoo Quarter de Yalahar
 * (z=7), Hero Fortress (z=12) e Falcon Bastion (z=14) em Edron.
 */

export interface CreatureSpawnPoint {
  x: number;
  y: number;
  z: number;
  label: string;
}

export interface StaticCreatureSpawn {
  slug: string;
  name: string;
  points: CreatureSpawnPoint[];
}

export const STATIC_CREATURE_SPAWNS: StaticCreatureSpawn[] = [
  {
    slug: "mutated-tiger",
    name: "Mutated Tiger",
    points: [
      { x: 32803, y: 31234, z: 7, label: "Arena — entrada (Yalahar)" },
      { x: 32818, y: 31222, z: 7, label: "Arena — corredor norte (Yalahar)" },
      { x: 32837, y: 31248, z: 7, label: "Zoo — sala dos tigers (Yalahar)" },
    ],
  },
  {
    slug: "mutated-rat",
    name: "Mutated Rat",
    points: [
      { x: 32818, y: 31222, z: 7, label: "Arena — corredor norte (Yalahar)" },
      { x: 32837, y: 31248, z: 7, label: "Zoo — sala dos tigers (Yalahar)" },
    ],
  },
  {
    slug: "hero",
    name: "Hero",
    points: [{ x: 33212, y: 31630, z: 12, label: "Hero Fortress — entrada (Edron)" }],
  },
  {
    slug: "valkyrie",
    name: "Valkyrie",
    points: [{ x: 33212, y: 31630, z: 12, label: "Hero Fortress — entrada (Edron)" }],
  },
  {
    slug: "falcon-knight",
    name: "Falcon Knight",
    points: [{ x: 33341, y: 31266, z: 14, label: "Falcon Bastion — entrada (Edron)" }],
  },
  {
    slug: "falcon-commander",
    name: "Falcon Commander",
    points: [{ x: 33341, y: 31266, z: 14, label: "Falcon Bastion — entrada (Edron)" }],
  },
];
