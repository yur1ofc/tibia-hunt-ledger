"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { MapData, MapWaypointView } from "@/features/map/queries";

// Leaflet acessa `window` no import — só pode carregar no client.
const InteractiveMap = dynamic(
  () => import("@/components/interactive-map").then((mod) => mod.InteractiveMap),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="flex h-[520px] items-center justify-center rounded-2xl border border-white/[0.06] bg-ink-950 text-xs text-ink-500">
          Carregando mapa...
        </div>
        <div className="hidden rounded-2xl border border-white/[0.06] bg-ink-850/80 p-4 lg:block" />
      </div>
    ),
  },
);

export function MapExplorer({ data }: { data: MapData }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <InteractiveMap
      data={data}
      selectedId={selectedId}
      onSelect={(waypoint: MapWaypointView | null) => setSelectedId(waypoint?.id ?? null)}
    />
  );
}
