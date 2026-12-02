"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { MapData, MapWaypointView } from "@/features/map/queries";
import { cn } from "@/lib/cn";
import { TibiaSprite } from "@/components/tibia-sprite";

const KIND_COLOR: Record<string, string> = {
  SPAWN: "#ef6b6b",
  ENTRANCE: "#4ec9a0",
  EXIT: "#e8b056",
  STAIRS: "#9b87f5",
  SAFE_SPOT: "#7d8698",
  MARKER: "#e8b056",
};

function makeIcon(kind: string, accent: string): L.DivIcon {
  const color = KIND_COLOR[kind] ?? accent;
  return L.divIcon({
    className: "hl-map-pin",
    html: `<span style="display:block;width:14px;height:14px;border-radius:9999px;background:${color};border:2px solid #08090c;box-shadow:0 0 8px ${color}88"></span>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

// Sprite de criatura para markers de spawn (quando o sprite local existe).
function makeSpriteIcon(slug: string, ext: string, name: string): L.DivIcon {
  return L.divIcon({
    className: "hl-map-spawn",
    html: `<img src="/images/creatures/${slug}.${ext}" alt="${name}" style="width:26px;height:26px;image-rendering:pixelated;filter:drop-shadow(0 0 6px rgba(233,107,107,0.6))" />`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

// Nomes de cidades/ilhas/regiões nas coordenadas REAIS do mapa Tibia (z = andar).
// Fonte: TibiaWiki — template {{Mapper Coords|x|y|z}} de cada localidade (artigo da
// cidade/ilha ou página da área, ex.: Ice Islands para Vega/Senja/Folda, Naga Boat
// para Marapur, Threatened Dreams Quest/Spoiler para o centro de Feyrist).
// Conversão verificada contra a base de tiles tibiamaps.io (CRS.Simple, 1 tile =
// 256 coordenadas de jogo): gameX = int(mapperX) * 256 + dec(mapperX), mesmo para Y.
// Ex.: Thais 126.112|125.214 -> x=126*256+112=32368, y=125*256+214=32214 (depot real ~32369,32241).
// minZoom controla quando o label fica visível (evita poluição em zooms baixos).
const CITY_LABELS: Array<{ name: string; x: number; y: number; z: number; minZoom: number; major?: boolean }> = [
  { name: "Rookgaard", x: 32097, y: 32205, z: 7, minZoom: 0, major: true },
  { name: "Thais", x: 32368, y: 32214, z: 7, minZoom: 0, major: true },
  { name: "Carlin", x: 32338, y: 31789, z: 7, minZoom: 0, major: true },
  { name: "Kazordoon", x: 32614, y: 31923, z: 7, minZoom: 1 },
  { name: "Venore", x: 32921, y: 32070, z: 7, minZoom: 0, major: true },
  { name: "Ab'Dendriel", x: 32663, y: 31675, z: 7, minZoom: 1 },
  { name: "Port Hope", x: 32624, y: 32756, z: 7, minZoom: 1 },
  { name: "Liberty Bay", x: 32322, y: 32837, z: 7, minZoom: 1 },
  { name: "Darashia", x: 33232, y: 32431, z: 7, minZoom: 0, major: true },
  { name: "Ankrahmun", x: 33145, y: 32821, z: 7, minZoom: 0, major: true },
  { name: "Edron", x: 33191, y: 31823, z: 7, minZoom: 0, major: true },
  { name: "Svargrond", x: 32260, y: 31146, z: 7, minZoom: 0, major: true },
  { name: "Yalahar", x: 32801, y: 31228, z: 7, minZoom: 0, major: true },
  { name: "Oramond", x: 33635, y: 31943, z: 7, minZoom: 0, major: true },
  { name: "Rathleton", x: 33628, y: 31900, z: 7, minZoom: 1 },
  { name: "Krailos", x: 33655, y: 31664, z: 7, minZoom: 1 },
  { name: "Farmine", x: 33024, y: 31535, z: 10, minZoom: 1 },
  { name: "Goroma", x: 32095, y: 32583, z: 7, minZoom: 2 },
  { name: "Tiquanda", x: 32812, y: 32699, z: 7, minZoom: 2 },
  // Ilhas e regiões adicionais (TibiaWiki Mapper Coords convertidas)
  { name: "Fibula", x: 32261, y: 32385, z: 7, minZoom: 0, major: true },
  { name: "Calcanea", x: 32164, y: 32301, z: 7, minZoom: 2 },
  { name: "Vega", x: 31991, y: 31700, z: 7, minZoom: 2 },
  { name: "Senja", x: 32163, y: 31656, z: 7, minZoom: 1 },
  { name: "Folda", x: 32020, y: 31572, z: 7, minZoom: 1 },
  { name: "Chyllfroest", x: 32060, y: 31034, z: 7, minZoom: 1 },
  { name: "Isle of Solitude", x: 32318, y: 31935, z: 7, minZoom: 2 },
  { name: "Drefia", x: 33018, y: 32443, z: 7, minZoom: 0, major: true },
  { name: "Plains of Havoc", x: 32735, y: 32297, z: 7, minZoom: 1 },
  { name: "Cormaya", x: 33307, y: 31999, z: 7, minZoom: 1 },
  { name: "Nargor", x: 31994, y: 32860, z: 7, minZoom: 1 },
  { name: "Meriana", x: 32389, y: 32604, z: 7, minZoom: 1 },
  { name: "Laguna Islands", x: 32466, y: 32939, z: 7, minZoom: 1 },
  { name: "Roshamuul", x: 33632, y: 32401, z: 7, minZoom: 0, major: true },
  { name: "Feyrist", x: 33485, y: 32237, z: 7, minZoom: 1 },
  { name: "Marapur", x: 33789, y: 32869, z: 7, minZoom: 0, major: true },
  { name: "Issavi", x: 33907, y: 31512, z: 7, minZoom: 0, major: true },
];

function makeLabelIcon(name: string, major?: boolean): L.DivIcon {
  return L.divIcon({
    className: "hl-map-label",
    html: `<span class="hl-map-label-text${major ? " hl-map-label-major" : ""}">${name}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

// Tiles reais do mapa Tibia (tibiamaps.io) servidos de /map-tiles/{andar}/{z}/{x}/{y}.png.
// Com L.CRS.Simple, a coordenada do tile é floor(lng * 2^z / 256) —portanto usamos as
// coordenadas BRUTAS do jogo como lng=x, lat=-y, e a resolução nativa é o zoom 0
// (cada tile cobre 256x256 coordenadas de jogo, exatamente como os arquivos foram nomeados).
const TILE_SIZE = 256;
const ALL_FLOORS = Array.from({ length: 16 }, (_, i) => i); // z = 0..15
const SURFACE_FLOOR = 7;
const toLatLng = (x: number, y: number): L.LatLngTuple => [-y, x];
// Recorte real coberto pelos tiles: x 31744–34048, y 30976–32768 (+1 tile de margem)
const MAP_BOUNDS: L.LatLngBoundsExpression = [
  [-(32768 + TILE_SIZE), 31744],
  [-30976, 34048 + TILE_SIZE],
];

export function InteractiveMap({
  data,
  selectedId,
  onSelect,
}: {
  data: MapData;
  selectedId: string | null;
  onSelect: (waypoint: MapWaypointView | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  // Camadas em LayerGroup: o conteúdo é recriado só quando dados/andar/filtros
  // mudam (nunca no zoomend) — recriar layers durante a animação de zoom quebra
  // o Leaflet (_leaflet_pos) e deixava marcadores fantasma/duplicados.
  const spawnLayerRef = useRef<L.LayerGroup | null>(null);
  const pointLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const labelLayerRef = useRef<L.LayerGroup | null>(null);
  const fiendishLayerRef = useRef<L.LayerGroup | null>(null);
  const [floor, setFloor] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [showLabels, setShowLabels] = useState(true);
  const [showSprites, setShowSprites] = useState(true);
  const [creatureFilter, setCreatureFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [spawnScope, setSpawnScope] = useState<"selected" | "all">("all");
  const [showHuntRoutes, setShowHuntRoutes] = useState(true);
  const [creatureExt, setCreatureExt] = useState<Record<string, string>>({});
  // Destaque por item (loot/delivery task): slugs das criaturas que dropam o item
  const [itemFilter, setItemFilter] = useState<string | null>(null);
  const [showFiendish, setShowFiendish] = useState(false);

  const activeFloor = floor ?? SURFACE_FLOOR;

  const activeCreature = creatureFilter ? data.creatureSpawns.find((c) => c.slug === creatureFilter) ?? null : null;
  // Nome da criatura selecionada mesmo quando ela ainda não tem spawns cadastrados
  // (cai no catálogo), para o painel mostrar um estado vazio em vez de sumir.
  const activeCreatureName =
    activeCreature?.name ??
    (creatureFilter ? data.creatures.find((c) => c.slug === creatureFilter)?.name ?? creatureFilter : null);

  // Lista unificada de pontos de spawn reais: waypoints kind=SPAWN do andar +
  // pontos da base estática de spawns por criatura (creature-spawns.ts).
  const spawnPoints = useMemo(() => {
    const points: Array<{
      x: number; y: number; z: number; waypointId: string | null;
      creatureSlug: string | null; creatureName: string | null; label: string;
    }> = [];
    for (const wp of data.waypoints) {
      if (wp.kind === "SPAWN") {
        points.push({
          x: wp.x, y: wp.y, z: wp.z, waypointId: wp.id,
          creatureSlug: wp.creature?.slug ?? null,
          creatureName: wp.creature?.name ?? null,
          label: wp.name,
        });
      }
    }
    for (const cs of data.creatureSpawns) {
      for (const p of cs.points) {
        points.push({
          x: p.x, y: p.y, z: p.z, waypointId: p.waypointId,
          creatureSlug: cs.slug, creatureName: cs.name, label: p.label,
        });
      }
    }
    return points;
  }, [data]);

  // Áreas de spawn (centro do spot por andar, com contagem) — usadas no modo
  // "todos" para não renderizar dezenas de milhares de pontos individuais.
  const areaPoints = useMemo(() => {
    const points: Array<{
      x: number; y: number; z: number; waypointId: string | null;
      creatureSlug: string | null; creatureName: string | null; label: string;
    }> = [];
    for (const cs of data.creatureSpawns) {
      for (const a of cs.areas) {
        points.push({
          x: a.x, y: a.y, z: a.z, waypointId: a.waypointId,
          creatureSlug: cs.slug, creatureName: cs.name, label: a.label,
        });
      }
    }
    return points;
  }, [data]);

  const areaSlugs = useMemo(
    () => new Set(data.creatureSpawns.filter((cs) => cs.areas.length > 0).map((cs) => cs.slug)),
    [data],
  );

  // Conjunto de criaturas que dropam o item selecionado (destaque por loot /
  // delivery task) — null quando nenhum item está selecionado.
  const itemCreatureSlugs = useMemo(() => {
    if (!itemFilter) return null;
    return new Set(data.itemCreatures[itemFilter] ?? []);
  }, [data, itemFilter]);

  // Pontos de spawn realmente exibidos: no modo "selecionada", só os pontos da
  // criatura escolhida; no modo "todos", as ÁREAS das criaturas com área mapeada
  // (representam os pontos individuais) + os pontos das criaturas sem área.
  const effectivePoints = useMemo(() => {
    const onlySelected = spawnScope === "selected" && creatureFilter;
    const list: typeof spawnPoints = [];
    for (const point of spawnPoints) {
      if (onlySelected && point.creatureSlug !== creatureFilter) continue;
      if (!onlySelected && point.creatureSlug && areaSlugs.has(point.creatureSlug)) continue;
      list.push(point);
    }
    if (!onlySelected) list.push(...areaPoints);
    return list;
  }, [spawnPoints, areaPoints, spawnScope, creatureFilter, areaSlugs]);

  // Busca por texto (nome ou slug, ignorando acentos) sobre o catálogo inteiro.
  const normText = (s: string) =>
    s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const searchMatches = useMemo(() => {
    const q = normText(searchQuery.trim());
    if (!q) return [];
    // Prioriza nomes/slugs que COMEÇAM com o termo; depois os que CONTÊM.
    // Dentro de cada grupo, ordem alfabética. Sem acentos/caixa (normText).
    const starts: typeof data.creatures = [];
    const contains: typeof data.creatures = [];
    for (const c of data.creatures) {
      const n = normText(c.name);
      const s = normText(c.slug);
      if (n.startsWith(q) || s.startsWith(q)) starts.push(c);
      else if (n.includes(q) || s.includes(q)) contains.push(c);
    }
    const byName = (a: (typeof data.creatures)[number], b: (typeof data.creatures)[number]) =>
      a.name.localeCompare(b.name);
    return [...starts.sort(byName), ...contains.sort(byName)].slice(0, 10);
  }, [searchQuery, data.creatures]);

  const selectCreature = (slug: string | null) => {
    setCreatureFilter(slug);
    setSpawnScope(slug ? "selected" : "all");
    onSelect(null);
    const entry = slug ? data.creatureSpawns.find((c) => c.slug === slug) : null;
    const first = entry?.points[0] ?? entry?.areas[0];
    if (first) setFloor(first.z);
  };

  const activeIsBoss = creatureFilter
    ? data.creatures.find((c) => c.slug === creatureFilter)?.isBoss ?? false
    : false;

  // Inicializa o mapa uma única vez
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      crs: L.CRS.Simple,
      minZoom: 0,
      maxZoom: 4,
      zoom: 0,
      zoomControl: true,
      attributionControl: false,
      worldCopyJump: false,
    });
    map.fitBounds(MAP_BOUNDS);
    mapRef.current = map;
    for (const ref of [spawnLayerRef, pointLayerRef, routeLayerRef, labelLayerRef, fiendishLayerRef]) {
      ref.current = L.layerGroup().addTo(map);
    }
    setReady(true);
    const onZoom = () => setZoom(Math.round(map.getZoom()));
    map.on("zoomend", onZoom);
    return () => {
      map.off("zoomend", onZoom);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Carrega as extensões de sprite (creatures/items) do manifest
  useEffect(() => {
    let alive = true;
    fetch("/images/manifest.json")
      .then((response) => (response.ok ? (response.json() as Promise<{ creatures: Record<string, string> }>) : null))
      .then((manifest) => {
        if (!alive) return;
        if (manifest) setCreatureExt(manifest.creatures ?? {});
      })
      .catch(() => {
        /* manifest indisponível — markers usam o fallback */
      });
    return () => {
      alive = false;
    };
  }, []);

  // Camada de tiles reais do andar ativo
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
      tileLayerRef.current = null;
    }
    // Tiles na resolução nativa (zoom 0 do nosso CRS); o Leaflet escala para zooms
    // maiores via maxNativeZoom, então o {z} da URL é sempre 0.
    const tileLayer = L.tileLayer(`/map-tiles/${activeFloor}/{z}/{x}/{y}.png`, {
      minZoom: 0,
      maxZoom: 4,
      maxNativeZoom: 0,
      tileSize: TILE_SIZE,
      noWrap: true,
      keepBuffer: 4,
      errorTileUrl: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
    });
    tileLayer.addTo(map);
    tileLayerRef.current = tileLayer;
    map.setMaxBounds(MAP_BOUNDS);
    return () => {
      tileLayer.remove();
      tileLayerRef.current = null;
    };
  }, [ready, activeFloor]);

  // Recria o CONTEÚDO das camadas quando andar/filtros/dados mudam.
  // NÃO depende de `zoom` de propósito: o fitBounds animado dispara zoomend e
  // recriar layers nesse momento quebra o Leaflet (marcadores duplicados).
  // Ao trocar de criatura o estado anterior é descartado por completo (clearLayers).
  useEffect(() => {
    const map = mapRef.current;
    const spawnLayer = spawnLayerRef.current;
    const pointLayer = pointLayerRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !ready || !spawnLayer || !pointLayer || !routeLayer) return;

    spawnLayer.clearLayers();
    pointLayer.clearLayers();
    routeLayer.clearLayers();

    for (const point of effectivePoints) {
      if (point.z !== activeFloor) continue;
      // Destaque dourado quando a criatura deste spawn dropa o item selecionado
      // (ex.: item de delivery task) — os demais spawns ficam na cor normal.
      const highlighted = itemCreatureSlugs?.has(point.creatureSlug ?? "") ?? false;
      const marker = L.marker(toLatLng(point.x, point.y), {
        icon: makeIcon(highlighted ? "HIGHLIGHT" : "SPAWN", highlighted ? "#ffd166" : "#ef6b6b"),
        zIndexOffset: highlighted ? 500 : 0,
      });
      (marker as unknown as { __hlPoint: typeof point }).__hlPoint = point;
      marker.bindTooltip(
        `<strong>${point.creatureName ?? point.label}</strong><br/>x=${point.x} y=${point.y} z=${point.z} · ${point.label}`,
        { direction: "top", offset: [0, -8] },
      );
      if (point.waypointId) {
        const wp = data.waypoints.find((w) => w.id === point.waypointId);
        if (wp) marker.on("click", () => onSelect(wp));
      }
      marker.addTo(spawnLayer);
    }

    // Waypoints que não são spawn (entradas, escadas, etc.) só aparecem com hunts ligadas
    if (showHuntRoutes) {
      for (const wp of data.waypoints) {
        if (wp.z !== activeFloor || wp.kind === "SPAWN") continue;
        const marker = L.marker(toLatLng(wp.x, wp.y), { icon: makeIcon(wp.kind, wp.hunt?.accent ?? "#e8b056") });
        (marker as unknown as { __hlWaypointId: string }).__hlWaypointId = wp.id;
        marker.bindTooltip(`<strong>${wp.name}</strong><br/>z=${wp.z} · ${wp.kind}`, { direction: "top", offset: [0, -8] });
        marker.on("click", () => onSelect(wp));
        marker.addTo(pointLayer);
      }
      for (const route of data.routes) {
        const points = route.points
          .filter((point) => point.z === activeFloor)
          .map((p) => toLatLng(p.x, p.y));
        if (points.length >= 2) {
          const line = L.polyline(points, { color: "#e8b056", weight: 3, opacity: 0.8, dashArray: "6 6" });
          line.bindTooltip(`${route.huntName} — ${route.name}`, { sticky: true });
          line.addTo(routeLayer);
        }
      }
    }
  }, [ready, activeFloor, data, onSelect, effectivePoints, showHuntRoutes, itemCreatureSlugs]);

  // Camada Fiendish (separada): spots de criaturas fiendish — dados DIÁRIOS de
  // fonte externa (TibiaWiki), nunca misturados com spawns reais nem hunts/rotas.
  useEffect(() => {
    const fiendishLayer = fiendishLayerRef.current;
    if (!fiendishLayer || !ready) return;
    fiendishLayer.clearLayers();
    if (!showFiendish) return;
    for (const spot of data.fiendishSpots) {
      if (spot.z !== activeFloor) continue;
      const marker = L.marker(toLatLng(spot.x, spot.y), {
        icon: makeIcon("FIENDISH", "#9b87f5"),
        zIndexOffset: 800,
      });
      const seen = spot.lastSeenAt ? spot.lastSeenAt.toLocaleDateString("pt-BR") : null;
      marker.bindTooltip(
        `<strong>Fiendish: ${spot.name}</strong><br/>x=${spot.x} y=${spot.y} z=${spot.z}` +
          (spot.notes ? `<br/>${spot.notes}` : "") +
          (seen ? `<br/>visto em ${seen}` : ""),
        { direction: "top", offset: [0, -8] },
      );
      marker.addTo(fiendishLayer);
    }
  }, [ready, activeFloor, showFiendish, data.fiendishSpots]);

  // Troca pin <-> sprite nos spawns conforme zoom/toggle — usa setIcon (não
  // recria layers), então é seguro rodar no zoomend.
  useEffect(() => {
    const spawnLayer = spawnLayerRef.current;
    if (!spawnLayer || !ready) return;
    spawnLayer.eachLayer((layer) => {
      const marker = layer as L.Marker;
      const point = (marker as unknown as { __hlPoint?: typeof effectivePoints[number] }).__hlPoint;
      if (!point) return;
      // Sprites em TODOS os zooms quando o toggle está ligado (o botão
      // "Sprites de spawns" é o controle claro entre sprite e bolinha).
      const useSprite =
        showSprites && Boolean(point.creatureSlug) && Boolean(creatureExt[point.creatureSlug!]);
      const highlighted = itemCreatureSlugs?.has(point.creatureSlug ?? "") ?? false;
      marker.setIcon(
        useSprite
          ? makeSpriteIcon(point.creatureSlug!, creatureExt[point.creatureSlug!], point.creatureName ?? "")
          : makeIcon(highlighted ? "HIGHLIGHT" : "SPAWN", highlighted ? "#ffd166" : "#ef6b6b"),
      );
    });
  }, [ready, zoom, showSprites, creatureExt, effectivePoints, activeFloor, showHuntRoutes, itemCreatureSlugs]);

  // Ajusta a visão SOMENTE quando uma criatura é selecionada (fit nos spawns
  // dela). NÃO depende de activeFloor de propósito: trocar de andar mantém o
  // centro e o zoom atuais — só as camadas do novo andar são atualizadas.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !creatureFilter) return;
    const entry = data.creatureSpawns.find((c) => c.slug === creatureFilter);
    const pts = entry ? [...entry.points, ...entry.areas] : [];
    if (pts.length > 0) {
      map.fitBounds(L.latLngBounds(pts.map((p) => toLatLng(p.x, p.y))).pad(0.4), { animate: true });
    }
  }, [ready, creatureFilter, data]);

  // Labels de cidades/ilhas: criados uma vez por andar (sem depender de zoom) e
  // a visibilidade por minZoom é ajustada via display no elemento — nunca remove
  // layers durante o zoom.
  useEffect(() => {
    const labelLayer = labelLayerRef.current;
    if (!labelLayer || !ready) return;
    labelLayer.clearLayers();
    if (!showLabels) return;
    for (const label of CITY_LABELS) {
      if (activeFloor !== label.z) continue;
      const marker = L.marker(toLatLng(label.x, label.y), {
        icon: makeLabelIcon(label.name, label.major),
        interactive: false,
        keyboard: false,
        zIndexOffset: 1000,
      });
      (marker as unknown as { __hlLabel: typeof label }).__hlLabel = label;
      marker.addTo(labelLayer);
    }
  }, [ready, showLabels, activeFloor]);

  // Visibilidade dos labels conforme o zoom (só mexe no estilo, não remove layer)
  useEffect(() => {
    const labelLayer = labelLayerRef.current;
    if (!labelLayer || !ready) return;
    labelLayer.eachLayer((layer) => {
      const marker = layer as L.Marker;
      const label = (marker as unknown as { __hlLabel?: (typeof CITY_LABELS)[number] }).__hlLabel;
      const el = marker.getElement();
      if (label && el) el.style.display = zoom >= label.minZoom ? "" : "none";
    });
  }, [ready, zoom]);

  // Destaca o marcador selecionado (só estilo, sem recriar)
  useEffect(() => {
    for (const ref of [spawnLayerRef, pointLayerRef]) {
      ref.current?.eachLayer((layer) => {
        const marker = layer as L.Marker;
        const point = (marker as unknown as { __hlPoint?: { waypointId: string | null } }).__hlPoint;
        const wpId = (marker as unknown as { __hlWaypointId?: string }).__hlWaypointId;
        const id = point?.waypointId ?? wpId ?? null;
        const isSelected = Boolean(id) && id === selectedId;
        const el = marker.getElement()?.querySelector("span, img") as HTMLElement | null;
        if (el) el.style.transform = isSelected ? "scale(1.6)" : "scale(1)";
      });
    }
  }, [selectedId, activeFloor, effectivePoints, spawnScope]);

  const floorWaypoints = useMemo(() => data.waypoints.filter((wp) => wp.z === activeFloor), [data, activeFloor]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      {/* overflow-hidden foi removido daqui de propósito: ele cortava o dropdown de
          busca da criatura. O arredondamento agora é aplicado nos filhos (toolbar em
          cima, mapa embaixo) e o toolbar usa z-[1100] para ficar acima dos panes do
          Leaflet (que vão até z-index 1000 no mesmo contexto de empilhamento). */}
      <div className="min-w-0 rounded-2xl border border-white/[0.06] bg-ink-950">
        <div className="relative z-[1100] flex flex-wrap items-center gap-2 rounded-t-2xl border-b border-white/[0.06] bg-ink-900/80 px-4 py-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">Andar (z)</span>
          <div className="flex min-w-0 gap-1 overflow-x-auto lg:flex-wrap lg:overflow-visible">
            {ALL_FLOORS.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setFloor(z)}
                title={z === SURFACE_FLOOR ? "Superfície (z=7)" : `Andar ${z}`}
                className={cn(
                  "shrink-0 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors",
                  z === activeFloor
                    ? "border-ember-400/40 bg-ember-400/10 text-ember-200"
                    : z === SURFACE_FLOOR
                      ? "border-emerald-accent/40 bg-emerald-accent/10 text-emerald-accent hover:bg-emerald-accent/20"
                      : "border-white/10 text-ink-400 hover:bg-white/[0.04] hover:text-ink-200",
                )}
              >
                {z}
                {z === SURFACE_FLOOR ? " ★" : ""}
              </button>
            ))}
          </div>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2 max-lg:w-full">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && searchMatches.length > 0) {
                    selectCreature(searchMatches[0].slug);
                    setSearchQuery("");
                  }
                }}
                placeholder="Buscar criatura…"
                className="w-[150px] max-lg:w-full max-lg:max-w-none rounded-md border border-white/10 bg-ink-900 px-2 py-1 text-[11px] text-ink-200 outline-none transition-colors placeholder:text-ink-600 hover:border-white/[0.2]"
                title="Buscar criatura pelo nome (Enter seleciona a primeira)"
              />
              {searchQuery.trim() && (
                <div className="absolute right-0 top-full z-50 mt-1 w-60 overflow-hidden rounded-lg border border-white/[0.08] bg-ink-900 py-1 shadow-xl">
                  {searchMatches.length > 0 && (
                    <p className="px-3 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                      {searchMatches.length} resultado{searchMatches.length > 1 ? "s" : ""}
                    </p>
                  )}
                  {searchMatches.length === 0 ? (
                    <p className="px-3 py-2 text-[11px] text-ink-500">Nenhuma criatura encontrada.</p>
                  ) : (
                    searchMatches.map((c) => {
                      const entry = data.creatureSpawns.find((s) => s.slug === c.slug);
                      return (
                        <button
                          key={c.slug}
                          type="button"
                          onClick={() => {
                            selectCreature(c.slug);
                            setSearchQuery("");
                          }}
                          className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-[11px] text-ink-200 transition-colors hover:bg-white/[0.06]"
                        >
                          <span className="truncate">{c.name}</span>
                          <span className="shrink-0 text-[10px] text-ink-500">
                            {entry
                              ? `${entry.areas.length + entry.points.length} spawns`
                              : c.isBoss
                                ? "boss"
                                : "sem spawns"}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
            <select
              value={creatureFilter ?? ""}
              onChange={(e) => selectCreature(e.target.value || null)}
              className="w-full max-w-full rounded-md border border-white/10 bg-ink-900 px-2 py-1 text-[11px] font-semibold text-ink-200 outline-none transition-colors hover:border-white/[0.2] sm:w-auto sm:max-w-[180px]"
              title="Filtrar spawns por criatura"
            >
              <option value="">Todas as criaturas</option>
              {data.creatures.map((c) => {
                const entry = data.creatureSpawns.find((s) => s.slug === c.slug);
                // NUNCA usar `disabled` aqui: no dropdown nativo do navegador,
                // opções desabilitadas não podem ser clicadas nem reached pelo
                // teclado (setas pulam direto), dando a sensação de "não seleciona".
                const count = entry ? entry.areas.length + entry.points.length : 0;
                return (
                  <option key={c.slug} value={c.slug}>
                    {entry
                      ? `${c.name} (${count})`
                      : c.isBoss
                        ? `${c.name} · boss (sem spawn fixo)`
                        : `${c.name} · sem spawn cadastrado`}
                  </option>
                );
              })}
              {data.creatureSpawns
                .filter((s) => !data.creatures.some((c) => c.slug === s.slug))
                .map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name} ({s.areas.length + s.points.length})
                  </option>
                ))}
            </select>
            <select
              value={itemFilter ?? ""}
              onChange={(e) => setItemFilter(e.target.value || null)}
              className="w-full max-w-full rounded-md border border-white/10 bg-ink-900 px-2 py-1 text-[11px] font-semibold text-ink-200 outline-none transition-colors hover:border-white/[0.2] sm:w-auto sm:max-w-[210px]"
              title="Destacar no mapa os spawns das criaturas que dropam este item (loot / delivery task)"
            >
              <option value="">Destacar item…</option>
              {data.droppableItems.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name}
                  {data.deliveryTaskItems.includes(item.slug) ? " · delivery task" : ""}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowFiendish((v) => !v)}
              className={cn(
                "rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors",
                showFiendish
                  ? "border-arcane-accent/40 bg-arcane-accent/10 text-arcane-accent"
                  : "border-white/10 text-ink-400 hover:bg-white/[0.04] hover:text-ink-200",
              )}
              title="Mostrar spots de criaturas Fiendish (camada separada; dados diários de fonte externa)"
            >
              Fiendish
            </button>
            <div className="flex items-center gap-1 rounded-md border border-white/10 p-0.5">
              <button
                type="button"
                onClick={() => setSpawnScope("selected")}
                className={cn(
                  "rounded px-2 py-1 text-[10px] font-semibold transition-colors",
                  spawnScope === "selected"
                    ? "bg-ember-400/15 text-ember-200"
                    : "text-ink-400 hover:text-ink-200",
                )}
                title="Apenas criaturas selecionadas"
              >
                Apenas selecionada
              </button>
              <button
                type="button"
                onClick={() => setSpawnScope("all")}
                className={cn(
                  "rounded px-2 py-1 text-[10px] font-semibold transition-colors",
                  spawnScope === "all"
                    ? "bg-ember-400/15 text-ember-200"
                    : "text-ink-400 hover:text-ink-200",
                )}
                title="Todos os spawns"
              >
                Todos os spawns
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowHuntRoutes((v) => !v)}
              className={cn(
                "rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors",
                showHuntRoutes
                  ? "border-ember-400/40 bg-ember-400/10 text-ember-200"
                  : "border-white/10 text-ink-400 hover:bg-white/[0.04] hover:text-ink-200",
              )}
              title="Mostrar/ocultar hunts e rotas salvas"
            >
              Hunts e rotas
            </button>
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={cn(
                "rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors",
                showLabels
                  ? "border-ember-400/40 bg-ember-400/10 text-ember-200"
                  : "border-white/10 text-ink-400 hover:bg-white/[0.04] hover:text-ink-200",
              )}
            >
              Nomes
            </button>
            <button
              type="button"
              onClick={() => setShowSprites((v) => !v)}
              className={cn(
                "rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors",
                showSprites
                  ? "border-ember-400/40 bg-ember-400/10 text-ember-200"
                  : "border-white/10 text-ink-400 hover:bg-white/[0.04] hover:text-ink-200",
              )}
            >
              Sprites de spawns
            </button>
            <span className="text-[10px] text-ink-600">{floorWaypoints.length} pontos neste andar</span>
          </div>
        </div>
        <div
          ref={containerRef}
          className="h-[520px] w-full overflow-hidden rounded-b-2xl bg-[#0b0d11]"
          style={{ cursor: "grab" }}
        />
      </div>

      <div className="min-w-0 rounded-2xl border border-white/[0.06] bg-ink-850/80 p-4">
        <h2 className="font-display text-base font-semibold text-ink-100">
          {selectedId ? "Ponto selecionado" : activeCreatureName ? `Spawns: ${activeCreatureName}` : "Pontos do andar"}
        </h2>
        {selectedId ? (
          <SelectedPanel
            waypoint={data.waypoints.find((wp) => wp.id === selectedId) ?? null}
            onClose={() => onSelect(null)}
          />
        ) : activeCreatureName ? (
          <ul className="mt-3 max-h-[460px] space-y-1.5 overflow-y-auto pr-1">
            {activeCreature && (activeCreature.points.length > 0 || activeCreature.areas.length > 0) ? (
              (activeCreature.points.length > 0 ? activeCreature.points : activeCreature.areas).map((point) => (
              <li key={`${point.x}-${point.y}-${point.z}`}>
                <div className="flex w-full items-center gap-2 rounded-lg border border-white/[0.05] bg-ink-900/50 px-2.5 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-ink-100">
                      x={point.x} · y={point.y} · z={point.z}
                    </span>
                    {point.huntSlug ? (
                      <a
                        href={`/hunts/${point.huntSlug}`}
                        className="block text-[10px] text-ember-300 hover:underline"
                      >
                        {point.huntName}
                      </a>
                    ) : (
                      <span className="block text-[10px] text-ink-500">{point.label}</span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFloor(point.z);
                      const wp = point.waypointId ? data.waypoints.find((w) => w.id === point.waypointId) : null;
                      if (wp) onSelect(wp);
                      else {
                        onSelect(null);
                        const map = mapRef.current;
                        if (map) map.setView(toLatLng(point.x, point.y), Math.max(map.getZoom(), 3), { animate: true });
                      }
                    }}
                    className="rounded-md border border-white/10 px-2 py-1 text-[10px] font-semibold text-ink-300 transition-colors hover:border-ember-400/40 hover:text-ember-200"
                  >
                    focar
                  </button>
                </div>
              </li>
            ))) : (
              <li>
                <p className="rounded-lg border border-white/[0.05] bg-ink-900/50 px-2.5 py-3 text-center text-xs text-ink-500">
                  {activeIsBoss
                    ? `${activeCreatureName} é boss — normalmente não tem spawn fixo no mapa.`
                    : `Nenhum spawn cadastrado para ${activeCreatureName} ainda (dados pendentes de importação/fonte externa).`}
                </p>
              </li>
            )}
          </ul>
        ) : (
          <ul className="mt-3 max-h-[460px] space-y-1.5 overflow-y-auto pr-1">
            {floorWaypoints.map((wp) => (
              <li key={wp.id}>
                <button
                  type="button"
                  onClick={() => onSelect(wp)}
                  className="flex w-full items-center gap-2 rounded-lg border border-white/[0.05] bg-ink-900/50 px-2.5 py-2 text-left transition-colors hover:border-white/[0.14]"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: KIND_COLOR[wp.kind] ?? "#e8b056" }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-ink-100">{wp.name}</span>
                    <span className="block text-[10px] text-ink-500">
                      {wp.kind} · z={wp.z}
                      {wp.hunt ? ` · ${wp.hunt.name}` : ""}
                    </span>
                  </span>
                </button>
              </li>
            ))}
            {floorWaypoints.length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-500">Nenhum ponto neste andar.</p>
            ) : null}
          </ul>
        )}
      </div>
    </div>
  );
}

function SelectedPanel({
  waypoint,
  onClose,
}: {
  waypoint: MapWaypointView | null;
  onClose: () => void;
}) {
  if (!waypoint) return null;
  return (
    <div className="mt-3 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-ink-100">{waypoint.name}</p>
          <p className="mt-0.5 text-[11px] text-ink-500">
            x={waypoint.x} · y={waypoint.y} · z={waypoint.z}
          </p>
        </div>
        <button type="button" onClick={onClose} className="text-[11px] text-ink-500 hover:text-ink-200">
          fechar
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <span className="rounded-md border border-white/10 px-2 py-0.5 text-[10px] text-ink-300">{waypoint.kind}</span>
        {waypoint.region ? (
          <span className="rounded-md border border-white/10 px-2 py-0.5 text-[10px] text-ink-300">
            {waypoint.region.name}
          </span>
        ) : null}
      </div>
      {waypoint.creature ? (
        <div className="flex items-center gap-2 rounded-lg border border-white/[0.05] bg-ink-900/50 px-2.5 py-2">
          <TibiaSprite kind="creature" slug={waypoint.creature.slug} name={waypoint.creature.name} size={36} />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink-100">{waypoint.creature.name}</p>
            <p className="text-[10px] text-ink-500">Spawn principal do hunt</p>
          </div>
        </div>
      ) : null}
      {waypoint.hunt ? (
        <a
          href={`/hunts/${waypoint.hunt.slug}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-ember-400/30 bg-ember-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-ember-200 transition-colors hover:bg-ember-400/20"
        >
          Ver hunt: {waypoint.hunt.name} ({waypoint.hunt.city})
        </a>
      ) : null}
      {waypoint.notes ? <p className="text-xs leading-relaxed text-ink-400">{waypoint.notes}</p> : null}
    </div>
  );
}
