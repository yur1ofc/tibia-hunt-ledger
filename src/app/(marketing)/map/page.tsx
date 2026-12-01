import { Card } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { getMapData } from "@/features/map/queries";
import { MapExplorer } from "@/components/map-explorer";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Mapa interativo",
  description: "Mapa do Tibia com spawns, waypoints e rotas de caça por andar.",
};

export default async function MapPage() {
  const data = await getMapData();

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.05]">
        <div className="pointer-events-none absolute inset-0 hl-grid-bg" />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">Exploração</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-wide text-ink-100">Mapa interativo</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-400">
            Spawns, entradas e rotas de caça plotados por andar (z). Troque o andar, clique em um ponto para ver a
            hunt vinculada e pule direto para a análise da comunidade.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="pin" size={12} /> {data.waypoints.length} waypoints
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="route" size={12} /> {data.routes.length} rotas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="layers" size={12} /> {data.floors.length} andares
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <Card className="p-4">
          <MapExplorer data={data} />
        </Card>
        <p className="mt-4 text-[11px] leading-relaxed text-ink-600">
          Coordenadas no sistema do jogo (x, y, z). Arraste para navegar e use a roda do mouse para zoom. Use os
          toggles <strong className="text-ink-400">Nomes</strong> (cidades/ilhas reais, visíveis conforme o zoom) e{" "}
          <strong className="text-ink-400">Sprites de spawns</strong> (sprite real da criatura nos spawns a partir do
          zoom 2). Rotas tracejadas mostram o caminho das hunts cadastradas.
        </p>
      </div>
    </>
  );
}
