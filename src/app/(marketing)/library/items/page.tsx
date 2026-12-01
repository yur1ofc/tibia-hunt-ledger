import Link from "next/link";
import { Badge, Card, EmptyState, Input, Select, buttonStyles } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { TibiaSprite } from "@/components/tibia-sprite";
import { getItemDirectory, getLibraryCounts } from "@/features/library/queries";
import {
  ITEM_CATEGORIES,
  ITEM_CATEGORY_META,
  TIBIA_WORLDS,
  WORLD_REGIONS,
  WORLD_REGION_META,
  type ItemCategory,
  type WorldRegion,
} from "@/lib/domain";
import { formatGp, formatInt } from "@/lib/format";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Itens",
  description: "Diretório de itens com valor NPC, market e tags de imbuement.",
};

export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] ?? "" : value ?? "");
  const q = first(params.q);
  const category = first(params.category);
  const world = first(params.world).slice(0, 40);
  const regionParam = first(params.region).toUpperCase();
  const region = (WORLD_REGIONS as readonly string[]).includes(regionParam) ? (regionParam as WorldRegion) : "";

  const [items, counts] = await Promise.all([
    getItemDirectory(q, category, world, region),
    getLibraryCounts(),
  ]);
  const active = Boolean(q || (category && category !== "ALL") || world || region);

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.05]">
        <div className="pointer-events-none absolute inset-0 hl-grid-bg" />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">
            Biblioteca de Tibia
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-wide text-ink-100">Itens</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-400">
            Valores de NPC e market, materiais de imbuement e consumíveis. Referências aproximadas de demonstração.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="gem" size={12} /> {formatInt(counts.items)} itens
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="paw" size={12} /> {formatInt(counts.creatures)} criaturas
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <Card className="p-4">
          <form
            method="get"
            className="grid gap-3 sm:grid-cols-[1.4fr_1fr_1fr_1fr_auto] sm:items-end"
          >
            <div>
              <label htmlFor="q" className="hl-label">
                Buscar item
              </label>
              <div className="relative">
                <Icon
                  name="search"
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"
                />
                <Input id="q" name="q" defaultValue={q} placeholder="Nome do item" className="pl-9" />
              </div>
            </div>
            <div>
              <label htmlFor="category" className="hl-label">
                Categoria
              </label>
              <Select id="category" name="category" defaultValue={category || "ALL"}>
                <option value="ALL">Todas</option>
                {ITEM_CATEGORIES.map((entry) => (
                  <option key={entry} value={entry}>
                    {ITEM_CATEGORY_META[entry].label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="world" className="hl-label">
                Mundo
              </label>
              <Select id="world" name="world" defaultValue={world}>
                <option value="">Todos</option>
                {WORLD_REGIONS.map((entry) => (
                  <optgroup key={entry} label={WORLD_REGION_META[entry]}>
                    {TIBIA_WORLDS.filter((w) => w.region === entry).map((w) => (
                      <option key={w.name} value={w.name}>
                        {w.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="region" className="hl-label">
                Região
              </label>
              <Select id="region" name="region" defaultValue={region}>
                <option value="">Todas</option>
                {WORLD_REGIONS.map((entry) => (
                  <option key={entry} value={entry}>
                    {WORLD_REGION_META[entry]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <button type="submit" className={buttonStyles("secondary", "md")}>
                <Icon name="filter" size={15} />
                Filtrar
              </button>
              {active ? (
                <Link href="/library/items" className="px-2 text-xs text-ink-500 hover:text-ink-200">
                  limpar
                </Link>
              ) : null}
            </div>
          </form>
        </Card>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink-400">
            <span className="font-semibold text-ink-200">{items.length}</span>{" "}
            {items.length === 1 ? "item no recorte" : "itens no recorte"}
          </p>
          <div className="flex flex-wrap items-center gap-1">
            {ITEM_CATEGORIES.map((entry) => (
              <Link
                key={entry}
                href={`/library/items?category=${entry}${q ? `&q=${encodeURIComponent(q)}` : ""}${world ? `&world=${encodeURIComponent(world)}` : ""}${region ? `&region=${region}` : ""}`}
                className={cn(
                  "rounded-md border px-2 py-1 text-[10px] font-medium transition-colors",
                  category === entry
                    ? "border-ember-400/30 bg-ember-400/10 text-ember-200"
                    : "border-white/10 text-ink-400 hover:text-ink-200",
                )}
              >
                {ITEM_CATEGORY_META[entry].label}
              </Link>
            ))}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon="gem"
              title="Nenhum item encontrado"
              description="Ajuste a busca ou a categoria. O diretório cobre itens valiosos, materiais de imbuement, consumíveis e equipamentos."
              action={
                <Link href="/library/items" className={buttonStyles("secondary", "sm")}>
                  Limpar filtros
                </Link>
              }
            />
          </div>
        ) : (
          <Card className="mt-4 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="hl-table min-w-[620px]">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Categoria</th>
                    <th className="text-right">NPC</th>
                    <th className="text-right">Market</th>
                    <th>Imbuement</th>
                    <th className="text-right">Drops</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const meta = ITEM_CATEGORY_META[item.category as ItemCategory] ?? ITEM_CATEGORY_META.OTHER;
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <TibiaSprite kind="item" slug={item.slug} name={item.name} size={26} />
                            <Link
                              href={`/library/items/${item.slug}`}
                              className="text-[12px] font-medium text-ink-100 hover:text-ember-200"
                            >
                              {item.name}
                            </Link>
                          </div>
                        </td>
                        <td>
                          <span className={`rounded border px-1.5 py-0.5 text-[10px] ${meta.className}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="text-right text-[11px] text-ink-300">{formatGp(item.npcValue)}</td>
                        <td className="text-right text-[11px] text-sky-300">
                          {item.marketValue ? formatGp(item.marketValue) : "—"}
                        </td>
                        <td className="text-[11px] text-ink-400">
                          {item.imbuementTags ? (
                            <div className="flex flex-wrap gap-1">
                              {item.imbuementTags.split(",").map((tag) => (
                                <Badge key={tag} tone="arcane">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="text-right text-[11px] text-ink-500">{item.dropCount}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        <div className="mt-6 flex items-center justify-between">
          <p className="text-[11px] text-ink-600">
            Preços de NPC são fixos; market varia por servidor e flutua ao longo do dia.
            {world || region
              ? ` Recorte atual: apenas itens vistos em sessões públicas de ${world ? `mundo ${world}` : region ? `região ${WORLD_REGION_META[region]}` : ""}.`
              : ""}
          </p>
          <Link href="/library/creatures" className={buttonStyles("ghost", "sm")}>
            Ver criaturas
            <Icon name="arrow-right" size={13} />
          </Link>
        </div>
      </div>
    </>
  );
}
