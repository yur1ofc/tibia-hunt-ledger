import Link from "next/link";
import { Badge, Card, EmptyState, Input, buttonStyles } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { TibiaSprite } from "@/components/tibia-sprite";
import { getBestiary } from "@/features/library/queries";
import { formatInt } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Bestiary",
  description: "Catálogo de bestiário agrupado por classe, com HP, XP, bosses e drops cadastrados.",
};

export default async function BestiaryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = Array.isArray(params.q) ? params.q[0] ?? "" : params.q ?? "";
  const groups = await getBestiary(q);
  const total = groups.reduce((sum, group) => sum + group.entries.length, 0);

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.05]">
        <div className="pointer-events-none absolute inset-0 hl-grid-bg" />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">
            Bestiário
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-wide text-ink-100">Bestiary</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-400">
            Criaturas agrupadas por classe do bestiário. Bônus de XP por classe, bosses marcados e drops
            cadastrados no catálogo.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="paw" size={12} /> {formatInt(total)} criaturas no catálogo
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="sparkles" size={12} /> {groups.length} classes de bestiário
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
              <Link href="/bestiary" className="px-2 text-xs text-ink-500 hover:text-ink-200">
                limpar
              </Link>
            ) : null}
          </form>
        </Card>

        {groups.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon="paw"
              title="Nenhuma criatura encontrada"
              description="Tente outro termo de busca."
            />
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            {groups.map((group) => (
              <section key={group.className}>
                <div className="mb-3 flex items-center gap-2">
                  <h2 className="font-display text-lg font-semibold tracking-wide text-ink-100">{group.className}</h2>
                  <Badge tone="neutral">{formatInt(group.entries.length)}</Badge>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {group.entries.map((entry) => (
                    <Link
                      key={entry.slug}
                      href={`/library/creatures/${entry.slug}`}
                      className="group rounded-xl border border-white/[0.06] bg-ink-900/60 p-4 transition-colors hover:border-white/[0.14] hover:bg-ink-900"
                    >
                      <div className="flex items-start gap-3">
                        <TibiaSprite kind="creature" slug={entry.slug} name={entry.name} size={44} />
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-100 group-hover:text-ember-200">
                            {entry.name}
                          </p>
                          {entry.isBoss ? <Badge tone="gold">Boss</Badge> : null}
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-ink-400">
                        <p>
                          <span className="text-ink-500">HP </span>
                          {formatInt(entry.hp)}
                        </p>
                        <p>
                          <span className="text-ink-500">XP </span>
                          {formatInt(entry.xp)}
                        </p>
                      </div>
                      <p className="mt-2 text-[10px] text-ink-600">
                        {formatInt(entry.dropCount)} drops cadastrados
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
