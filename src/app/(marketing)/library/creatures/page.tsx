import Link from "next/link";
import { Badge, Card, EmptyState, Input, buttonStyles } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { TibiaSprite } from "@/components/tibia-sprite";
import { getCreatureDirectory, getLibraryCounts } from "@/features/library/queries";
import { formatInt } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Criaturas",
  description: "Diretório de criaturas com HP, XP, fraquezas e hunts onde aparecem.",
};

export default async function CreaturesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = Array.isArray(params.q) ? params.q[0] ?? "" : params.q ?? "";
  const [creatures, counts] = await Promise.all([getCreatureDirectory(q), getLibraryCounts()]);

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.05]">
        <div className="pointer-events-none absolute inset-0 hl-grid-bg" />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">
            Biblioteca de Tibia
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-wide text-ink-100">Criaturas</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-400">
            Referência rápida de HP, XP, fraquezas e localizações. Valores aproximados de demonstração — use como
            bússola, não como calculadora oficial.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="paw" size={12} /> {formatInt(counts.creatures)} criaturas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="gem" size={12} /> {formatInt(counts.items)} itens
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <Card className="p-4">
          <form method="get" className="flex flex-wrap items-end gap-3">
            <div className="min-w-0 flex-1">
              <label htmlFor="q" className="hl-label">
                Buscar criatura
              </label>
              <div className="relative">
                <Icon
                  name="search"
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"
                />
                <Input id="q" name="q" defaultValue={q} placeholder="Nome da criatura" className="pl-9" />
              </div>
            </div>
            <button type="submit" className={buttonStyles("secondary", "md")}>
              <Icon name="filter" size={15} />
              Buscar
            </button>
            {q ? (
              <Link href="/library/creatures" className="px-2 text-xs text-ink-500 hover:text-ink-200">
                limpar
              </Link>
            ) : null}
          </form>
        </Card>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs text-ink-400">
            <span className="font-semibold text-ink-200">{creatures.length}</span>{" "}
            {creatures.length === 1 ? "criatura encontrada" : "criaturas encontradas"}
          </p>
          <Link href="/library/items" className={buttonStyles("ghost", "sm")}>
            Ver itens
            <Icon name="arrow-right" size={13} />
          </Link>
        </div>

        {creatures.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon="paw"
              title="Nenhuma criatura encontrada"
              description="Tente outro nome ou limpe a busca para ver o diretório completo."
              action={
                <Link href="/library/creatures" className={buttonStyles("secondary", "sm")}>
                  Limpar busca
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {creatures.map((creature) => (
              <Link
                key={creature.id}
                href={`/library/creatures/${creature.slug}`}
                className="group rounded-xl border border-white/[0.06] bg-ink-900/40 p-4 transition-colors hover:border-white/[0.14] hover:bg-ink-850/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <TibiaSprite kind="creature" slug={creature.slug} name={creature.name} size={40} />
                    <div className="min-w-0">
                      <p className="truncate font-display text-base font-semibold text-ink-100 group-hover:text-ember-200">
                        {creature.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-500">
                        {formatInt(creature.hp)} hp · {formatInt(creature.xp)} xp
                      </p>
                    </div>
                  </div>
                  {creature.isBoss ? <Badge tone="crimson" icon="skull">boss</Badge> : null}
                </div>

                {creature.weaknesses.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {creature.weaknesses.slice(0, 3).map((weakness) => (
                      <span
                        key={weakness}
                        className="rounded border border-arcane-accent/20 bg-arcane-accent/[0.07] px-1.5 py-0.5 text-[10px] text-arcane-accent"
                      >
                        {weakness}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="mt-3 flex items-center justify-between border-t border-white/[0.05] pt-2.5 text-[10px] text-ink-500">
                  <span className="truncate">
                    {creature.locationNames.slice(0, 2).join(", ") || "sem local registrado"}
                  </span>
                  <span className="ml-2 shrink-0">{creature.dropCount} drops</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
