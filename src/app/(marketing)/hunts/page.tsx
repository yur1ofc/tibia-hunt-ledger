import Link from "next/link";
import { Badge, Card, buttonStyles, EmptyState, Input, Select } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { HuntCard } from "@/components/community";
import { getCommunityCatalog } from "@/features/community/queries";
import { filterQuery, hasActiveFilters, parseCommunityFilters } from "@/features/community/filters";
import { ACCOUNT_TYPES, GOALS, TIBIA_WORLDS, VOCATIONS, WORLD_REGIONS, WORLD_REGION_META } from "@/lib/domain";
import { formatInt } from "@/lib/format";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Catálogo de hunts",
  description: "Médias reais da comunidade por hunt, faixa de level e vocação.",
};

export default async function HuntsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseCommunityFilters(params);
  const catalog = await getCommunityCatalog(filters);
  const active = hasActiveFilters(filters);

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.05]">
        <div className="pointer-events-none absolute inset-0 hl-grid-bg" />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">
            Observatório da comunidade
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-wide text-ink-100">
            Catálogo de hunts
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-400">
            O que funciona de verdade, por hunt, faixa de level e vocação. Apenas sessões públicas fora de
            eventos entram nas médias — Double XP e Rapid Respawn ficam separados.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="swords" size={12} /> {formatInt(catalog.matchingSessions)} sessões no recorte
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="layers" size={12} /> {formatInt(catalog.totalHunts)} hunts catalogadas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="sparkles" size={12} /> {formatInt(catalog.eventCount)} sessões de evento à parte
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <Card className="p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {GOALS.map((goal) => {
                const query = filterQuery({ ...filters, goal: goal.id });
                return (
                  <Link
                    key={goal.id}
                    href={`/hunts${query ? `?${query}` : ""}`}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                      filters.goal === goal.id
                        ? "bg-ember-400/10 text-ember-200"
                        : "text-ink-400 hover:bg-white/[0.04] hover:text-ink-200",
                    )}
                  >
                    {goal.label}
                  </Link>
                );
              })}
            </div>
            <p className="text-[10px] text-ink-500">{GOALS.find((goal) => goal.id === filters.goal)?.description}</p>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-white/[0.06] pt-3">
            {(
              [
                { id: "SOLO", label: "Solo" },
                { id: "DUO", label: "Duo" },
                { id: "QUAD", label: "4 vocações" },
              ] as const
            ).map((team) => {
              const query = filterQuery({ ...filters, team: filters.team === team.id ? "" : team.id });
              return (
                <Link
                  key={team.id}
                  href={`/hunts${query ? `?${query}` : ""}`}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                    filters.team === team.id
                      ? "bg-emerald-accent/10 text-emerald-accent"
                      : "text-ink-400 hover:bg-white/[0.04] hover:text-ink-200",
                  )}
                >
                  {team.label}
                </Link>
              );
            })}
          </div>

          <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.8fr_0.5fr_0.5fr_0.6fr_0.6fr_0.7fr_0.7fr_auto] lg:items-end">
            <input type="hidden" name="goal" value={filters.goal} />
            <div>
              <label htmlFor="q" className="hl-label">
                Buscar hunt
              </label>
              <div className="relative">
                <Icon name="search" size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
                <Input id="q" name="q" defaultValue={filters.q} placeholder="Nome ou cidade" className="pl-9" />
              </div>
            </div>
            <div>
              <label htmlFor="vocation" className="hl-label">
                Vocação
              </label>
              <Select id="vocation" name="vocation" defaultValue={filters.vocation}>
                <option value="">Todas</option>
                {VOCATIONS.map((vocation) => (
                  <option key={vocation} value={vocation}>
                    {vocation.charAt(0) + vocation.slice(1).toLowerCase()}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="levelMin" className="hl-label">
                Level mín.
              </label>
              <Input
                id="levelMin"
                name="levelMin"
                type="number"
                min={1}
                max={3000}
                defaultValue={filters.levelMin ?? ""}
                placeholder="50"
              />
            </div>
            <div>
              <label htmlFor="levelMax" className="hl-label">
                Level máx.
              </label>
              <Input
                id="levelMax"
                name="levelMax"
                type="number"
                min={1}
                max={3000}
                defaultValue={filters.levelMax ?? ""}
                placeholder="200"
              />
            </div>
            <div>
              <label htmlFor="account" className="hl-label">
                Conta
              </label>
              <Select id="account" name="account" defaultValue={filters.account}>
                <option value="">Todas</option>
                {ACCOUNT_TYPES.map((account) => (
                  <option key={account} value={account}>
                    {account === "FREE" ? "FACC" : "PACC"}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="imbuements" className="hl-label">
                Imbuements
              </label>
              <Select id="imbuements" name="imbuements" defaultValue={filters.imbuements}>
                <option value="">Tanto faz</option>
                <option value="yes">Com imbuements</option>
                <option value="no">Sem imbuements</option>
              </Select>
            </div>
            <div>
              <label htmlFor="world" className="hl-label">
                Mundo
              </label>
              <Select id="world" name="world" defaultValue={filters.world}>
                <option value="">Todos</option>
                {WORLD_REGIONS.map((region) => (
                  <optgroup key={region} label={WORLD_REGION_META[region]}>
                    {TIBIA_WORLDS.filter((world) => world.region === region).map((world) => (
                      <option key={world.name} value={world.name}>
                        {world.name}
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
              <Select id="region" name="region" defaultValue={filters.region}>
                <option value="">Todas</option>
                {WORLD_REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {WORLD_REGION_META[region]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-ink-400">
                <input
                  type="checkbox"
                  name="boosted"
                  value="1"
                  defaultChecked={filters.boosted}
                  className="accent-ember-400"
                />
                com criatura boosted
              </label>
              <button type="submit" className={buttonStyles("secondary", "md")}>
                <Icon name="filter" size={15} />
                Aplicar
              </button>
              {active && filters.goal === "XP" ? (
                <Link href="/hunts" className="text-xs text-ink-500 hover:text-ink-200">
                  limpar
                </Link>
              ) : null}
              {active && filters.goal !== "XP" ? (
                <Link href={`/hunts?goal=${filters.goal}`} className="text-xs text-ink-500 hover:text-ink-200">
                  limpar
                </Link>
              ) : null}
            </div>
          </form>

          {active ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
              <span className="text-[10px] uppercase tracking-[0.14em] text-ink-500">Filtros ativos:</span>
              {filters.q ? <Badge tone="gold">“{filters.q}”</Badge> : null}
              {filters.vocation ? <Badge tone="gold">{filters.vocation}</Badge> : null}
              {filters.levelMin ? <Badge tone="neutral">Lv ≥ {filters.levelMin}</Badge> : null}
              {filters.levelMax ? <Badge tone="neutral">Lv ≤ {filters.levelMax}</Badge> : null}
              {filters.account ? <Badge tone="gold">{filters.account === "FREE" ? "FACC" : "PACC"}</Badge> : null}
              {filters.imbuements ? (
                <Badge tone="arcane">{filters.imbuements === "yes" ? "com imbue" : "sem imbue"}</Badge>
              ) : null}
              {filters.world ? <Badge tone="emerald">mundo: {filters.world}</Badge> : null}
              {filters.region ? <Badge tone="emerald">região: {WORLD_REGION_META[filters.region]}</Badge> : null}
              {filters.team ? (
                <Badge tone="arcane">
                  {filters.team === "QUAD" ? "4 vocações" : filters.team === "SOLO" ? "solo" : "duo"}
                </Badge>
              ) : null}
              {filters.boosted ? <Badge tone="gold">boosted</Badge> : null}
              <Link
                href={filters.goal === "XP" ? "/hunts" : `/hunts?goal=${filters.goal}`}
                className="ml-auto text-[11px] text-ink-500 hover:text-ink-200"
              >
                limpar tudo
              </Link>
            </div>
          ) : null}
        </Card>

        <div className="mt-6 flex items-center justify-between">
          <p className="text-xs text-ink-400">
            <span className="font-semibold text-ink-200">{catalog.hunts.length}</span>{" "}
            {catalog.hunts.length === 1 ? "hunt no recorte" : "hunts no recorte"}
          </p>
          <span className="inline-flex items-center gap-1.5 text-[10px] text-ink-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-accent" />
            médias sem sessões de evento
          </span>
        </div>

        {catalog.hunts.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon="compass"
              title="Nenhuma hunt com esses filtros"
              description="Tente ampliar a faixa de level, trocar a vocação ou remover a restrição de imbuements. O catálogo só mostra hunts com pelo menos uma sessão pública no recorte."
              action={
                <Link href="/hunts" className={buttonStyles("secondary", "sm")}>
                  Limpar filtros
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {catalog.hunts.map((hunt) => (
              <HuntCard key={hunt.slug} hunt={hunt} />
            ))}
          </div>
        )}

        <div className="mt-8 rounded-xl border border-white/[0.06] bg-ink-900/40 px-4 py-3.5">
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-ink-500">
            <Icon name="info" size={13} className="mt-0.5 shrink-0 text-ink-500" />
            As médias usam apenas sessões marcadas como públicas e fora de eventos. Ainda assim, comparações
            entre levels e sets diferentes são aproximações: use os filtros para reduzir o ruído e abra a hunt
            para ver os segmentos por faixa de level e vocação.
          </p>
        </div>
      </div>
    </>
  );
}
