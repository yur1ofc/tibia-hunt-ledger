import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { getCharms } from "@/features/charms/queries";
import { formatInt } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Charms",
  description:
    "Catálogo de charms do bestiário de Tibia. Custo em charm points fica pendente de curadoria externa (TibiaWiki).",
};

export default async function CharmsPage() {
  const charms = await getCharms();

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.05]">
        <div className="pointer-events-none absolute inset-0 hl-grid-bg" />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-arcane-accent/90">
            Bestiário
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-wide text-ink-100">Charms</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-400">
            Charms desbloqueáveis do bestiário. Custo em charm points vem da curadoria externa (TibiaWiki) —
            pendente no catálogo até a atualização.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="wand" size={12} /> {formatInt(charms.length)} charms cadastrados
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        {charms.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon="wand"
              title="Nenhum charm cadastrado"
              description="Rode o seed do catálogo: npx tsx scripts/seed-charms.ts"
            />
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {charms.map((charm) => (
              <Card key={charm.slug} className="p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-arcane-accent/30 bg-arcane-accent/10 text-arcane-accent">
                    <Icon name="wand" size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-ink-100">{charm.name}</p>
                    {charm.pointsCost ? (
                      <Badge tone="gold">{formatInt(charm.pointsCost)} charm points</Badge>
                    ) : (
                      <Badge tone="neutral">custo pendente (TibiaWiki)</Badge>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-ink-500">
                  {charm.description ?? "Descrição pendente de curadoria externa (TibiaWiki)."}
                </p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
