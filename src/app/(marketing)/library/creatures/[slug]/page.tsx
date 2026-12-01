import Link from "next/link";
import { notFound } from "next/navigation";
import { getCreatureDetail } from "@/features/library/queries";
import { Badge, Card, KeyValue, StatCard, buttonStyles } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { ITEM_CATEGORY_META, type ItemCategory } from "@/lib/domain";
import { formatCompact, formatGp, formatInt } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const creature = await getCreatureDetail(slug);
  return {
    title: creature ? creature.name : "Criatura",
    description: creature
      ? `${creature.name}: ${creature.hp} hp, ${creature.xp} xp, fraquezas e drops.`
      : undefined,
  };
}

export default async function CreatureDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const creature = await getCreatureDetail(slug);
  if (!creature) notFound();

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <Link href="/library/creatures" className="inline-flex items-center gap-1.5 text-xs text-ink-500 hover:text-ink-300">
        <Icon name="arrow-left" size={13} />
        Diretório de criaturas
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral" icon="paw">criatura</Badge>
            {creature.isBoss ? <Badge tone="crimson" icon="skull">boss</Badge> : null}
          </div>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-wide text-ink-100">{creature.name}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-400">
            {creature.notes ?? "Sem descrição registrada na base de demonstração."}
          </p>
        </div>
        <Link href="/hunts" className={buttonStyles("secondary", "sm")}>
          <Icon name="compass" size={14} />
          Ver hunts
        </Link>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="HP" value={formatInt(creature.hp)} icon="heart" tone="crimson" />
        <StatCard label="XP base" value={formatInt(creature.xp)} icon="sparkles" tone="gold" />
        <StatCard label="Kills registradas" value={formatInt(creature.totalKills)} icon="swords" tone="neutral" />
        <StatCard
          label="XP/h médio nas sessões"
          value={formatCompact(creature.avgXpPerHour)}
          icon="chart"
          tone="emerald"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-ink-100">Combate</h2>
            <dl className="mt-4 space-y-3">
              <KeyValue label="HP">{formatInt(creature.hp)}</KeyValue>
              <KeyValue label="XP">{formatInt(creature.xp)}</KeyValue>
              <KeyValue label="Fraquezas">
                {creature.weaknesses.length > 0 ? creature.weaknesses.join(", ") : "—"}
              </KeyValue>
              <KeyValue label="Imunidades">
                {creature.immunities.length > 0 ? creature.immunities.join(", ") : "—"}
              </KeyValue>
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
              <Icon name="map" size={16} className="text-ember-300" />
              Onde caçar
            </h2>
            <div className="mt-3 space-y-2">
              {creature.locations.length > 0 ? (
                creature.locations.map((entry) => (
                  <Link
                    key={entry.huntLocation.slug}
                    href={`/hunts/${entry.huntLocation.slug}`}
                    className="flex items-center justify-between rounded-lg border border-white/[0.05] bg-ink-900/50 px-3 py-2 transition-colors hover:border-white/[0.12]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[12px] font-medium text-ink-100">
                        {entry.huntLocation.name}
                      </span>
                      <span className="block text-[10px] text-ink-500">{entry.huntLocation.city}</span>
                    </span>
                    <Icon name="chevron-right" size={14} className="text-ink-600" />
                  </Link>
                ))
              ) : (
                <p className="text-xs text-ink-500">Nenhuma hunt associada.</p>
              )}
            </div>
          </Card>
        </div>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
              <Icon name="gem" size={16} className="text-ember-300" />
              Drops conhecidos
            </h2>
            <span className="text-[10px] text-ink-500">{creature.drops.length} itens</span>
          </div>
          {creature.drops.length > 0 ? (
            <div className="mt-3 space-y-1.5">
              {creature.drops.map((drop) => {
                const category = ITEM_CATEGORY_META[drop.item.category as ItemCategory] ?? ITEM_CATEGORY_META.OTHER;
                return (
                  <Link
                    key={drop.item.slug}
                    href={`/library/items/${drop.item.slug}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.05] bg-ink-900/50 px-3 py-2 transition-colors hover:border-white/[0.12]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[12px] font-medium text-ink-100">{drop.item.name}</span>
                      <span className="mt-0.5 flex items-center gap-1.5">
                        <span className={`rounded border px-1.5 py-0.5 text-[9px] ${category.className}`}>
                          {category.label}
                        </span>
                        {drop.chance !== null ? (
                          <span className="text-[10px] text-ink-500">{drop.chance}% chance</span>
                        ) : null}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-[11px]">
                      <span className="block text-ink-300">{formatGp(drop.item.marketValue ?? drop.item.npcValue, true)}</span>
                      <span className="block text-[9px] text-ink-600">
                        {drop.item.marketValue ? "market" : "npc"}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-xs text-ink-500">Nenhum drop cadastrado para esta criatura.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
