import Link from "next/link";
import { Badge, buttonStyles, Card, VocationBadge } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { TibiaSprite } from "@/components/tibia-sprite";
import {
  DIFFICULTY_META,
  VOCATIONS,
  type Difficulty,
  type Vocation,
} from "@/lib/domain";
import { formatCompact, formatGp, formatInt, formatLevelRange } from "@/lib/format";
import type { CommunityHuntCard } from "@/features/community/queries";

const TAG_LABELS: Record<string, string> = {
  profit: "lucro",
  xp: "xp",
  solo: "solo",
  duo: "duo",
  task: "task",
  imbuement: "imbuement",
  "low-level": "low level",
  "high-risk": "alto risco",
  endgame: "endgame",
  "facc-adjacent": "perto de FACC",
};

export function HuntCard({ hunt }: { hunt: CommunityHuntCard }) {
  const difficulty = DIFFICULTY_META[hunt.difficulty as Difficulty] ?? DIFFICULTY_META.MEDIUM;

  return (
    <Card className="group relative overflow-hidden p-5 transition-colors hover:border-white/[0.14]">
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-[0.12] blur-2xl transition-opacity group-hover:opacity-20"
        style={{ backgroundColor: hunt.accent }}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={`/hunts/${hunt.slug}`}
            className="font-display text-lg font-semibold tracking-wide text-ink-100 hover:text-ember-200"
          >
            {hunt.name}
          </Link>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-400">
            <Icon name="pin" size={12} />
            {hunt.city}
            {hunt.region ? <span className="text-ink-600">· {hunt.region}</span> : null}
          </p>
        </div>
        <span className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${difficulty.className}`}>
          {difficulty.label}
        </span>
      </div>

      <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-ink-400">{hunt.description}</p>

      {hunt.creatures.length > 0 && (
        <div className="mt-3 flex items-center gap-1.5">
          {hunt.creatures.map((creature) => (
            <TibiaSprite key={creature.slug} kind="creature" slug={creature.slug} name={creature.name} size={28} />
          ))}
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-white/[0.05] bg-ink-900/60 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">XP/h médio</p>
          <p className="mt-0.5 font-display text-base font-semibold text-ember-300">
            {formatCompact(hunt.avgXpPerHour)}
          </p>
        </div>
        <div className="rounded-lg border border-white/[0.05] bg-ink-900/60 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">Lucro/h médio</p>
          <p
            className={`mt-0.5 font-display text-base font-semibold ${
              hunt.avgBalancePerHour >= 0 ? "text-emerald-accent" : "text-crimson-accent"
            }`}
          >
            {formatGp(hunt.avgBalancePerHour, true)}
          </p>
        </div>
      </div>

      <p className="mt-2 text-[10px] leading-relaxed text-ink-600">
        XP/h é comparável entre mundos; lucro/h varia com a economia de cada servidor.
      </p>

      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
        <Badge tone="neutral" icon="swords">
          {formatInt(hunt.sessionCount)} sessões
        </Badge>
        <Badge tone="neutral">{formatLevelRange(hunt.observedMinLevel, hunt.observedMaxLevel)}</Badge>
        {hunt.tags.slice(0, 2).map((tag) => (
          <span key={tag} className="rounded-md border border-white/10 px-1.5 py-0.5 text-[10px] text-ink-400">
            {TAG_LABELS[tag] ?? tag}
          </span>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/[0.05] pt-3">
        <div className="flex items-center gap-1">
          {hunt.vocations.map((vocation) => (
            <VocationBadge key={vocation} vocation={vocation as Vocation} short />
          ))}
        </div>
        <Link
          href={`/hunts/${hunt.slug}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-ember-300 hover:text-ember-200"
        >
          Ver análise
          <Icon name="arrow-right" size={13} />
        </Link>
      </div>
    </Card>
  );
}

export function HuntCardCompact({ hunt }: { hunt: CommunityHuntCard }) {
  return (
    <Link
      href={`/hunts/${hunt.slug}`}
      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-ink-900/40 px-3.5 py-3 transition-colors hover:border-white/[0.14] hover:bg-ink-850/60"
    >
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-ink-100">{hunt.name}</span>
        <span className="block truncate text-[11px] text-ink-500">
          {hunt.city} · {formatInt(hunt.sessionCount)} sessões
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block font-display text-sm font-semibold text-ember-300">
          {formatCompact(hunt.avgXpPerHour)} xp/h
        </span>
        <span
          className={`block text-[11px] ${
            hunt.avgBalancePerHour >= 0 ? "text-emerald-accent" : "text-crimson-accent"
          }`}
        >
          {formatGp(hunt.avgBalancePerHour, true)}/h
        </span>
      </span>
    </Link>
  );
}

export const VocationLegend = () => (
  <div className="flex flex-wrap items-center gap-2">
    {VOCATIONS.map((vocation) => (
      <VocationBadge key={vocation} vocation={vocation} />
    ))}
  </div>
);

export const SeeAllLink = ({ href, label }: { href: string; label: string }) => (
  <Link href={href} className={buttonStyles("secondary", "sm")}>
    {label}
    <Icon name="arrow-right" size={14} />
  </Link>
);
