import { db } from "@/lib/db";
import { STATIC_CREATURE_SPAWNS } from "@/features/map/creature-spawns";
import tibiaRouteSpawnsJson from "@/features/map/tibiaroute-spawns.json";
import { DELIVERY_TASK_ITEM_SLUGS } from "@/features/map/delivery-task";
import { getFiendishSpots, type FiendishSpotView } from "@/features/fiendish/queries";

/**
 * Spawns reais importados do TibiaRoute (scripts/import-tibiaroute-spawns.mjs):
 * por slug do nosso catálogo, `areas` = centros de spot por andar (com nome da
 * área e contagem de spawns) e `points` = pontos individuais de spawn {x,y,z},
 * nas mesmas coordenadas de jogo do mapa (CRS.Simple 256).
 */
interface TibiaRouteSpawnFile {
  [slug: string]: {
    name: string;
    areas: Array<{ x: number; y: number; z: number; label: string; count: number }>;
    points: Array<{ x: number; y: number; z: number }>;
  };
}
const TIBIA_ROUTE_SPAWNS = tibiaRouteSpawnsJson as TibiaRouteSpawnFile;

export interface MapWaypointView {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  kind: string;
  notes: string | null;
  region: { slug: string; name: string } | null;
  hunt: { slug: string; name: string; city: string; accent: string } | null;
  creature: { slug: string; name: string } | null;
}

export interface CreatureSpawnPointView {
  x: number;
  y: number;
  z: number;
  label: string;
  waypointId: string | null;
  huntSlug: string | null;
  huntName: string | null;
}

export interface CreatureSpawnView {
  slug: string;
  name: string;
  points: CreatureSpawnPointView[];
  /** Áreas de spawn (centro do spot por andar) — resumo quando "todas" as criaturas estão ligadas. */
  areas: CreatureSpawnPointView[];
}

export interface MapRouteView {
  id: string;
  name: string;
  description: string | null;
  huntSlug: string;
  huntName: string;
  points: Array<{ x: number; y: number; z: number; label: string }>;
}

export interface MapData {
  waypoints: MapWaypointView[];
  routes: MapRouteView[];
  floors: number[];
  regions: Array<{ slug: string; name: string; city: string | null }>;
  creatureSpawns: CreatureSpawnView[];
  /** Catálogo completo de criaturas (para o seletor/busca do mapa). */
  creatures: Array<{ slug: string; name: string; isBoss: boolean }>;
  /** Itens que aparecem em drops cadastrados (CreatureDrop) — seletor de destaque por item. */
  droppableItems: Array<{ slug: string; name: string; category: string }>;
  /** itemSlug → slugs das criaturas que dropam aquele item (para destacar spawns no mapa). */
  itemCreatures: Record<string, string[]>;
  /** Slugs de itens de delivery task (fonte externa, ver delivery-task.ts). */
  deliveryTaskItems: string[];
  /** Spots de criaturas Fiendish (camada separada; dados diários externos). */
  fiendishSpots: FiendishSpotView[];
}

function safePoints(raw: string): Array<{ x: number; y: number; z: number; label: string }> {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (point): point is { x: number; y: number; z: number; label?: string } =>
          typeof point === "object" && point !== null && "x" in point && "y" in point,
      )
      .map((point) => ({
        x: Number(point.x),
        y: Number(point.y),
        z: Number(point.z ?? 7),
        label: String(point.label ?? ""),
      }));
  } catch {
    return [];
  }
}

export async function getMapData(): Promise<MapData> {
  const [waypoints, routes, regions] = await Promise.all([
    db.waypoint.findMany({
      include: {
        mapRegion: { select: { slug: true, name: true } },
        huntLocation: { select: { slug: true, name: true, city: true, accent: true } },
      },
      orderBy: [{ z: "asc" }, { y: "asc" }, { x: "asc" }],
    }),
    db.huntRoute.findMany({
      include: { huntLocation: { select: { slug: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.mapRegion.findMany({ select: { slug: true, name: true, city: true }, orderBy: { name: "asc" } }),
  ]);

  // Criatura principal de cada hunt com waypoint (maior XP primeiro) — usada para
  // o sprite real no marcador de spawn do mapa.
  const huntIds = [...new Set(waypoints.map((w) => w.huntLocationId).filter((id): id is string => Boolean(id)))];
  const huntCreatures = await db.huntLocationCreature.findMany({
    where: { huntLocationId: { in: huntIds } },
    include: { creature: { select: { slug: true, name: true, xp: true } } },
    orderBy: [{ creature: { xp: "desc" } }],
  });
  const creatureByHunt = new Map<string, { slug: string; name: string }>();
  for (const link of huntCreatures) {
    if (!creatureByHunt.has(link.huntLocationId)) {
      creatureByHunt.set(link.huntLocationId, { slug: link.creature.slug, name: link.creature.name });
    }
  }

  // Spawns por criatura: merge entre a base estática de spawns reais
  // (creature-spawns.ts — cobre o catálogo de forma escalável) e os waypoints
  // reais vinculados a hunts no banco. Dedup por (slug, x, y, z).
  const spawnLinks = await db.huntLocationCreature.findMany({
    where: { huntLocation: { waypoints: { some: {} } } },
    include: {
      creature: { select: { slug: true, name: true } },
      huntLocation: {
        select: {
          slug: true,
          name: true,
          waypoints: { select: { id: true, x: true, y: true, z: true } },
        },
      },
    },
    orderBy: [{ creature: { name: "asc" } }],
  });
  const spawnsByCreature = new Map<string, CreatureSpawnView>();
  const seenPoints = new Set<string>();
  const seenAreas = new Set<string>();
  const getEntry = (slug: string, name: string): CreatureSpawnView => {
    let entry = spawnsByCreature.get(slug);
    if (!entry) {
      entry = { slug, name, points: [], areas: [] };
      spawnsByCreature.set(slug, entry);
    }
    return entry;
  };
  const pushPoint = (
    entry: CreatureSpawnView,
    point: CreatureSpawnPointView,
  ) => {
    const key = `${entry.slug}:${point.x}:${point.y}:${point.z}`;
    if (seenPoints.has(key)) return;
    seenPoints.add(key);
    entry.points.push(point);
  };
  for (const link of spawnLinks) {
    const entry = getEntry(link.creature.slug, link.creature.name);
    for (const wp of link.huntLocation.waypoints) {
      pushPoint(entry, {
        waypointId: wp.id,
        x: wp.x,
        y: wp.y,
        z: wp.z,
        label: link.huntLocation.name,
        huntSlug: link.huntLocation.slug,
        huntName: link.huntLocation.name,
      });
    }
  }
  for (const staticSpawn of STATIC_CREATURE_SPAWNS) {
    const entry = getEntry(staticSpawn.slug, staticSpawn.name);
    for (const point of staticSpawn.points) {
      pushPoint(entry, {
        x: point.x,
        y: point.y,
        z: point.z,
        label: point.label,
        waypointId: null,
        huntSlug: null,
        huntName: null,
      });
    }
  }
  // Spawns reais do TibiaRoute (áreas por andar + pontos individuais), keyed pelo
  // slug do nosso catálogo. Merge com dedup igual ao restante (slug:x:y:z).
  for (const [slug, spawn] of Object.entries(TIBIA_ROUTE_SPAWNS)) {
    const entry = getEntry(slug, spawn.name);
    for (const area of spawn.areas) {
      const key = `${slug}:area:${area.x}:${area.y}:${area.z}`;
      if (seenAreas.has(key)) continue;
      seenAreas.add(key);
      entry.areas.push({
        x: area.x,
        y: area.y,
        z: area.z,
        label: `${area.label} · ${area.count} spawns`,
        waypointId: null,
        huntSlug: null,
        huntName: null,
      });
    }
    for (const point of spawn.points) {
      pushPoint(entry, {
        x: point.x,
        y: point.y,
        z: point.z,
        label: entry.name,
        waypointId: null,
        huntSlug: null,
        huntName: null,
      });
    }
  }
  const creatureSpawns = [...spawnsByCreature.values()].sort((a, b) => a.name.localeCompare(b.name));

  // Catálogo completo de criaturas — o seletor do /map lista as que têm spawns.
  const creatures = await db.creature.findMany({
    select: { slug: true, name: true, isBoss: true },
    orderBy: { name: "asc" },
  });

  const floors = [...new Set(waypoints.map((waypoint) => waypoint.z))].sort((a, b) => b - a);

  // Índice item → criaturas que dropam (CreatureDrop), para o seletor de
  // destaque por item/delivery task no mapa. Dados reais do catálogo.
  const drops = await db.creatureDrop.findMany({
    include: {
      item: { select: { slug: true, name: true, category: true } },
      creature: { select: { slug: true } },
    },
  });
  const itemCreatures: Record<string, string[]> = {};
  const droppableItemBySlug = new Map<string, { slug: string; name: string; category: string }>();
  for (const drop of drops) {
    const list = itemCreatures[drop.item.slug] ?? [];
    if (!list.includes(drop.creature.slug)) list.push(drop.creature.slug);
    itemCreatures[drop.item.slug] = list;
    droppableItemBySlug.set(drop.item.slug, drop.item);
  }
  const droppableItems = [...droppableItemBySlug.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  const fiendishSpots = await getFiendishSpots();

  return {
    waypoints: waypoints.map((waypoint) => ({
      id: waypoint.id,
      name: waypoint.name,
      x: waypoint.x,
      y: waypoint.y,
      z: waypoint.z,
      kind: waypoint.kind,
      notes: waypoint.notes,
      region: waypoint.mapRegion ? { slug: waypoint.mapRegion.slug, name: waypoint.mapRegion.name } : null,
      hunt: waypoint.huntLocation
        ? {
            slug: waypoint.huntLocation.slug,
            name: waypoint.huntLocation.name,
            city: waypoint.huntLocation.city,
            accent: waypoint.huntLocation.accent,
          }
        : null,
      creature: (waypoint.huntLocationId && creatureByHunt.get(waypoint.huntLocationId)) || null,
    })),
    routes: routes.map((route) => ({
      id: route.id,
      name: route.name,
      description: route.description,
      huntSlug: route.huntLocation.slug,
      huntName: route.huntLocation.name,
      points: safePoints(route.waypointsJson),
    })),
    floors,
    regions,
    creatureSpawns,
    creatures,
    droppableItems,
    itemCreatures,
    deliveryTaskItems: [...DELIVERY_TASK_ITEM_SLUGS],
    fiendishSpots,
  };
}
