import { Card } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { ToolsCalculators } from "@/components/tools-calculators";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Ferramentas",
  description: "Calculadoras úteis para a hunt: loot splitter de party, custo de imbuements e XP/level/stamina.",
};

async function getImbuementItems() {
  const items = await db.item.findMany({
    where: { category: "IMBUEMENT" },
    select: { slug: true, name: true, npcValue: true, marketValue: true, imbuementTags: true },
    orderBy: { name: "asc" },
  });
  return items.map((item) => ({
    slug: item.slug,
    name: item.name,
    npcValue: item.npcValue,
    marketValue: item.marketValue,
    tags: item.imbuementTags ? item.imbuementTags.split(",").filter(Boolean) : [],
  }));
}

export default async function ToolsPage() {
  const imbuements = await getImbuementItems();

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.05]">
        <div className="pointer-events-none absolute inset-0 hl-grid-bg" />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">
            Caixa de ferramentas
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-wide text-ink-100">Ferramentas</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-400">
            Calculadoras rápidas para a hora da hunt: dividir o loot da party, prever o custo dos imbuements e
            estimar o tempo até o próximo level considerando a stamina.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="users" size={12} /> Loot splitter
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="wand" size={12} /> Custo de imbuements
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="bolt" size={12} /> XP / level / stamina
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <Card className="p-4 sm:p-6">
          <ToolsCalculators imbuements={imbuements} />
        </Card>
      </div>
    </>
  );
}
