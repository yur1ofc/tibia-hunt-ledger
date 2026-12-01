/**
 * Importa spawns REAIS de criaturas do endpoint público do TibiaRoute
 * (https://tibiaroute.com/br/api/delivery-task-spots — 904 monstros com spots
 * centerX/centerY/floors e spawns {x,y,z} nas MESMAS coordenadas de jogo do nosso
 * mapa, CRS.Simple 256) e gera src/features/map/tibiaroute-spawns.json keyed pelo
 * slug do NOSSO catálogo (Creature.slug), casando por slug ou nome normalizado.
 *
 * Uso: node scripts/import-tibiaroute-spawns.mjs
 */
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient();

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src", "features", "map", "tibiaroute-spawns.json");
const ENDPOINT =
  "https://tibiaroute.com/br/api/delivery-task-spots?spotUpdateDate=2026-11-28T06:05:11.892Z";

const MAX_AREAS_PER_CREATURE = 48; // áreas (centro do spot por andar), pelas maiores
const MAX_POINTS_PER_CREATURE = 250; // pontos individuais de spawn

// Recorte coberto pelos nossos tiles (igual ao tiles.json do TibiaRoute):
// marcadores fora daqui ficam inalcançáveis (maxBounds) — são descartados.
const BBOX = { xMin: 31744, xMax: 34048, yMin: 30976, yMax: 32768 };
const inBbox = (x, y) => x >= BBOX.xMin && x <= BBOX.xMax && y >= BBOX.yMin && y <= BBOX.yMax;

const norm = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "");

const res = await fetch(ENDPOINT, {
  headers: {
    "User-Agent": "huntledger-dev/1.0 (research)",
    Accept: "application/json",
  },
});
if (!res.ok) throw new Error(`endpoint retornou ${res.status}`);
const monsters = await res.json();

// índice do TibiaRoute por slug e por nome normalizados
const bySlug = new Map();
const byName = new Map();
for (const m of monsters) {
  bySlug.set(norm(m.monster.slug), m);
  byName.set(norm(m.monster.name), m);
}

const creatures = await db.creature.findMany({ select: { slug: true, name: true }, orderBy: { name: "asc" } });

const out = {};
let matched = 0;
let droppedOutOfBbox = 0;
const perFloor = {};
for (const c of creatures) {
  const m = bySlug.get(norm(c.slug)) ?? byName.get(norm(c.name));
  if (!m || !m.spots?.length) continue;
  matched++;
  const spots = [...m.spots].sort((a, b) => (b.totalSpawns ?? 0) - (a.totalSpawns ?? 0));
  const areas = [];
  const points = [];
  for (const spot of spots) {
    if (!inBbox(spot.centerX, spot.centerY)) continue;
    const floors = spot.floors?.length ? spot.floors : [7];
    for (const z of floors) {
      if (areas.length < MAX_AREAS_PER_CREATURE) {
        areas.push({ x: spot.centerX, y: spot.centerY, z, label: spot.locationName, count: spot.totalSpawns ?? spot.spawns?.length ?? 0 });
        perFloor[z] = (perFloor[z] ?? 0) + 1;
      }
    }
    for (const p of spot.spawns ?? []) {
      if (points.length >= MAX_POINTS_PER_CREATURE) break;
      if (!inBbox(p.x, p.y)) { droppedOutOfBbox++; continue; }
      points.push({ x: p.x, y: p.y, z: p.z });
    }
  }
  if (!areas.length && !points.length) continue;
  out[c.slug] = { name: c.name, areas, points };
}

await mkdir(path.dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(out));
const { stat } = await import("node:fs/promises");
const size = (await stat(OUT)).size;
console.log(`monstros TibiaRoute: ${monsters.length}`);
console.log(`nossas criaturas casadas: ${matched}/${creatures.length}`);
console.log(`arquivo: ${path.relative(ROOT, OUT)} (${(size / 1024).toFixed(0)} KB, ${Object.keys(out).length} criaturas)`);
console.log(`áreas por andar (z): ${JSON.stringify(perFloor)}`);
console.log(`pontos descartados fora do bbox dos tiles: ${droppedOutOfBbox}`);
await db.$disconnect();
