import Link from "next/link";
import { notFound } from "next/navigation";
import { getItemDetail } from "@/features/library/queries";
import { Badge, Card, KeyValue, StatCard, buttonStyles } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { ITEM_CATEGORY_META, type ItemCategory } from "@/lib/domain";
import { formatGp, formatInt } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await getItemDetail(slug);
  return {
    title: item ? item.name : "Item",
    description: item ? `${item.name}: valor NPC e market, drops e imbuements.` : undefined,
  };
}

export default async function ItemDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await getItemDetail(slug);
  if (!item) notFound();

  const meta = ITEM_CATEGORY_META[item.category as ItemCategory] ?? ITEM_CATEGORY_META.OTHER;
  const bestValue = item.marketValue ?? item.npcValue;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <Link href="/library/items" className="inline-flex items-center gap-1.5 text-xs text-ink-500 hover:text-ink-300">
        <Icon name="arrow-left" size={13} />
        Diretório de itens
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${meta.className}`}>
              {meta.label}
            </span>
            {item.isConsumable ? <Badge tone="sky" icon="droplet">consumível</Badge> : null}
            {item.imbuementTags.length > 0 ? <Badge tone="arcane" icon="sparkles">imbuement</Badge> : null}
          </div>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-wide text-ink-100">{item.name}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-400">
            {item.notes ?? "Sem descrição registrada na base de demonstração."}
          </p>
        </div>
        <Link href="/hunts" className={buttonStyles("secondary", "sm")}>
          <Icon name="compass" size={14} />
          Ver hunts
        </Link>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Valor NPC" value={formatGp(item.npcValue)} icon="coins" tone="gold" />
        <StatCard
          label="Valor de market"
          value={item.marketValue ? formatGp(item.marketValue) : "—"}
          hint={item.marketValue ? "varia por servidor" : "sem referência de market"}
          icon="chart"
          tone={item.marketValue ? "emerald" : "neutral"}
        />
        <StatCard
          label="Melhor valor unitário"
          value={formatGp(bestValue)}
          hint={item.marketValue ? "usando market" : "usando NPC"}
          icon="gem"
          tone="sky"
        />
        <StatCard label="Criaturas que dropam" value={formatInt(item.drops.length)} icon="paw" tone="neutral" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-ink-100">Detalhes</h2>
            <dl className="mt-4 space-y-3">
              <KeyValue label="Categoria">{meta.label}</KeyValue>
              <KeyValue label="NPC">{formatGp(item.npcValue)}</KeyValue>
              <KeyValue label="Market">{item.marketValue ? formatGp(item.marketValue) : "—"}</KeyValue>
              <KeyValue label="Consumível">{item.isConsumable ? "Sim" : "Não"}</KeyValue>
            </dl>
          </Card>

          {item.imbuementTags.length > 0 ? (
            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
                <Icon name="sparkles" size={16} className="text-arcane-accent" />
                Usado em imbuements
              </h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {item.imbuementTags.map((tag) => (
                  <Badge key={tag} tone="arcane">
                    {tag}
                  </Badge>
                ))}
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-ink-500">
                Materiais de imbuement costumam valer mais no market do que no NPC. Confira o preço do seu servidor
                antes de vender em massa.
              </p>
            </Card>
          ) : null}
        </div>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
              <Icon name="paw" size={16} className="text-ember-300" />
              Dropado por
            </h2>
            <span className="text-[10px] text-ink-500">{item.drops.length} criaturas</span>
          </div>
          {item.drops.length > 0 ? (
            <div className="mt-3 space-y-1.5">
              {item.drops.map((drop) => (
                <Link
                  key={drop.creature.slug}
                  href={`/library/creatures/${drop.creature.slug}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.05] bg-ink-900/50 px-3 py-2 transition-colors hover:border-white/[0.12]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] font-medium text-ink-100">{drop.creature.name}</span>
                    <span className="block text-[10px] text-ink-500">
                      {formatInt(drop.creature.hp)} hp · {formatInt(drop.creature.xp)} xp
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-[11px] text-ink-400">
                    {drop.chance ?? "—"}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-ink-500">Nenhuma criatura associada a este item.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
