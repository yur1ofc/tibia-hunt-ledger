import Link from "next/link";
import { Badge, Card } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { TibiaSprite } from "@/components/tibia-sprite";
import { getBoosted, type BoostedView } from "@/features/boosted/queries";

function BoostedEntry({
  label,
  entry,
}: {
  label: string;
  entry: BoostedView["creature"];
}) {
  if (!entry) return null;
  return (
    <Link
      href={`/library/creatures/${entry.slug}`}
      className="group flex items-center gap-3 rounded-xl border border-white/[0.06] bg-ink-900/60 px-3 py-2.5 transition-colors hover:border-ember-400/30 hover:bg-ink-900"
    >
      <TibiaSprite kind="creature" slug={entry.slug} name={entry.name} size={36} />
      <span className="min-w-0">
        <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">{label}</span>
        <span className="block truncate text-[13px] font-semibold text-ink-100 group-hover:text-ember-200">
          {entry.name}
        </span>
      </span>
      <span className="ml-auto shrink-0 text-[10px] font-semibold text-ember-300">{entry.xp.toLocaleString("pt-BR")} xp</span>
    </Link>
  );
}

/** Card "Boosted de hoje" exibido na home (dados da TibiaWiki via scraper). */
export async function BoostedCard() {
  const boosted = await getBoosted();
  if (!boosted.creature && !boosted.boss) return null;

  return (
    <Card className="border-ember-400/20 bg-ember-400/[0.04] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-ember-300">
          <Icon name="flame" size={13} />
          Boosted de hoje
        </p>
        <Badge tone="gold">TibiaWiki</Badge>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <BoostedEntry label="Criatura" entry={boosted.creature} />
        <BoostedEntry label="Boss" entry={boosted.boss} />
      </div>
    </Card>
  );
}
