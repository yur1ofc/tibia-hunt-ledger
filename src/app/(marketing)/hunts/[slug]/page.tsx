import Link from "next/link";
import { notFound } from "next/navigation";
import { getHuntDetail } from "@/features/community/queries";
import {
  Badge,
  buttonStyles,
  Card,
  ImbuementTierBadge,
  KeyValue,
  Meter,
  StatCard,
  VocationBadge,
} from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { BalanceValue } from "@/components/sessions";
import {
  DIFFICULTY_META,
  IMBUEMENT_TYPES,
  type Difficulty,
  type ImbuementTier,
  type Vocation,
} from "@/lib/domain";
import {
  formatCompact,
  formatDate,
  formatDuration,
  formatGp,
  formatInt,
  formatLevelRange,
  formatPercent,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const detail = await getHuntDetail(slug);
  return {
    title: detail ? detail.hunt.name : "Hunt",
    description: detail?.hunt.description,
  };
}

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

export default async function HuntDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const detail = await getHuntDetail(slug);
  if (!detail) notFound();

  const { hunt } = detail;
  const difficulty = DIFFICULTY_META[(hunt.difficulty as Difficulty) ?? "MEDIUM"] ?? DIFFICULTY_META.MEDIUM;
  const best = detail.bestXpSession;
  const worst = detail.normalSessions[detail.normalSessions.length - 1];
  const bestImbuements = best?.imbuements ?? [];
  const worstImbuements = worst?.imbuements ?? [];

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.05]">
        <div
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-[0.14] blur-3xl"
          style={{ backgroundColor: hunt.accent }}
        />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
          <Link href="/hunts" className="inline-flex items-center gap-1.5 text-xs text-ink-500 hover:text-ink-300">
            <Icon name="arrow-left" size={13} />
            Catálogo de hunts
          </Link>

          <div className="mt-4 flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral" icon="pin">
                  {hunt.city}
                  {hunt.region ? ` · ${hunt.region}` : ""}
                </Badge>
                <span className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${difficulty.className}`}>
                  {difficulty.label}
                </span>
                {detail.tags.map((tag) => (
                  <span key={tag} className="rounded-md border border-white/10 px-2 py-0.5 text-[10px] text-ink-400">
                    {TAG_LABELS[tag] ?? tag}
                  </span>
                ))}
              </div>
              <h1 className="mt-3 font-display text-4xl font-semibold tracking-wide text-ink-100">{hunt.name}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-400">{hunt.description}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-ink-500">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="target" size={12} /> {formatLevelRange(hunt.minLevel, hunt.maxLevel)} recomendado
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="swords" size={12} /> {formatInt(detail.normalSessions.length)} sessões normais
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="sparkles" size={12} /> {formatInt(detail.eventSessions.length)} de evento
                </span>
              </div>
            </div>
            <Link href="/dashboard/sessions/new" className={buttonStyles("primary")}>
              <Icon name="plus" size={15} />
              Registrar nesta hunt
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="XP/h médio" value={formatCompact(detail.averageXp)} hint="somente sessões normais" icon="chart" />
          <StatCard
            label="Lucro/h médio"
            value={<BalanceValue value={detail.averageBalance} compact />}
            hint={`loot médio ${formatGp(detail.averageLoot, true)}/h`}
            icon="coins"
            tone={detail.averageBalance >= 0 ? "emerald" : "crimson"}
          />
          <StatCard
            label="Supplies/h médio"
            value={formatGp(detail.averageSupplies, true)}
            hint="custo de potions, runas e rings"
            icon="droplet"
            tone="arcane"
          />
          <StatCard
            label="Duração média"
            value={formatDuration(detail.averageDuration)}
            hint={`${formatInt(detail.normalSessions.length)} sessões analisadas`}
            icon="clock"
          />
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <Card className="p-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink-100">Médias por faixa de level</h2>
                <p className="mt-0.5 text-xs text-ink-400">
                  Mesmo respawn, níveis diferentes. Use a faixa mais próxima do seu personagem.
                </p>
              </div>
              <span className="text-[10px] text-ink-600">sessões públicas · sem eventos</span>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="hl-table min-w-[520px]">
                <thead>
                  <tr>
                    <th>Faixa</th>
                    <th className="text-right">Sessões</th>
                    <th className="text-right">XP/h</th>
                    <th className="text-right">Lucro/h</th>
                    <th className="text-right">Supplies/h</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.segmentsByBand.map((segment) => (
                    <tr key={segment.key}>
                      <td className="text-ink-200">
                        {segment.label}
                        <span className="ml-1.5 text-[10px] text-ink-600">
                          lv {formatInt(segment.minLevel)}–{formatInt(segment.maxLevel)}
                        </span>
                      </td>
                      <td className="text-right text-xs text-ink-400">{segment.count}</td>
                      <td className="text-right font-display text-sm text-ember-300">
                        {formatCompact(segment.avgXpPerHour)}
                      </td>
                      <td className="text-right text-xs">
                        <BalanceValue value={segment.avgBalancePerHour} compact />
                      </td>
                      <td className="text-right text-xs text-ink-300">{formatCompact(segment.avgSuppliesPerHour)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink-100">Médias por vocação</h2>
                <p className="mt-0.5 text-xs text-ink-400">A mesma hunt pode ter perfis de XP e lucro bem diferentes.</p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {detail.segmentsByVocation.map((segment) => (
                <div key={segment.key} className="rounded-xl border border-white/[0.06] bg-ink-900/50 p-3">
                  <div className="flex items-center justify-between">
                    <VocationBadge vocation={segment.key as Vocation} />
                    <span className="text-[10px] text-ink-500">{segment.count} sessões</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.12em] text-ink-500">XP/h</p>
                      <p className="font-display text-sm font-semibold text-ember-300">
                        {formatCompact(segment.avgXpPerHour)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.12em] text-ink-500">Lucro/h</p>
                      <p className="font-display text-sm font-semibold">
                        <BalanceValue value={segment.avgBalancePerHour} compact />
                      </p>
                    </div>
                  </div>
                  <div className="mt-2">
                    <Meter
                      value={
                        segment.avgXpPerHour /
                        Math.max(...detail.segmentsByVocation.map((entry) => entry.avgXpPerHour), 1) *
                        100
                      }
                      color="#e8b056"
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="space-y-5">
            {best ? (
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
                    <Icon name="trend-up" size={16} className="text-emerald-accent" />
                    Melhor sessão
                  </h2>
                  <span className="text-[10px] text-ink-500">{formatDate(best.startedAt)}</span>
                </div>
                <p className="mt-3 font-display text-2xl font-semibold text-ember-300">
                  {formatCompact(best.xpPerHour)} <span className="text-sm text-ink-400">xp/h</span>
                </p>
                <p className="mt-0.5 text-xs">
                  <BalanceValue value={best.balancePerHour} compact /> por hora · {formatDuration(best.durationMinutes)}
                </p>

                <dl className="mt-4 space-y-2.5">
                  <KeyValue label="Personagem">
                    {best.characterName} · Lv {best.characterLevel}
                  </KeyValue>
                  <KeyValue label="Stamina">{best.staminaPercent}%</KeyValue>
                  <KeyValue label="Set">
                    <span className="line-clamp-2 text-xs">
                      {Object.values(best.equipment).filter(Boolean).join(" · ") || "não registrado"}
                    </span>
                  </KeyValue>
                  {best.rotation.length > 0 ? (
                    <KeyValue label="Rotação">
                      <span className="font-mono text-[11px] text-arcane-accent">{best.rotation.join(" → ")}</span>
                    </KeyValue>
                  ) : null}
                  {bestImbuements.length > 0 ? (
                    <KeyValue label="Imbuements">
                      <span className="flex flex-wrap gap-1">
                        {bestImbuements.map((imbuement, index) => (
                          <span key={index} className="inline-flex items-center gap-1 rounded border border-white/10 px-1.5 py-0.5 text-[10px]">
                            {IMBUEMENT_TYPES.find((type) => type.id === imbuement.type)?.short ?? imbuement.type}
                            <ImbuementTierBadge tier={imbuement.tier as ImbuementTier} />
                          </span>
                        ))}
                      </span>
                    </KeyValue>
                  ) : null}
                  {best.pullsStrategy ? <KeyValue label="Pulls">{best.pullsStrategy}</KeyValue> : null}
                </dl>

                <Link
                  href={`/s/${best.id}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ember-300 hover:text-ember-200"
                >
                  Ver sessão completa
                  <Icon name="external" size={12} />
                </Link>
              </Card>
            ) : null}

            {worst && worst.id !== best?.id ? (
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink-100">
                    <Icon name="trend-down" size={15} className="text-crimson-accent" />
                    Referência mais baixa
                  </h2>
                  <span className="text-[10px] text-ink-500">{formatDate(worst.startedAt)}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-ink-100">
                  {formatCompact(worst.xpPerHour)} xp/h · <BalanceValue value={worst.balancePerHour} compact />/h
                </p>
                <p className="mt-1 text-[11px] text-ink-500">
                  {worst.characterName} · Lv {worst.characterLevel} ·{" "}
                  {worst.hasImbuements ? "com imbuements" : "sem imbuements"}
                </p>
                {worst.pullsStrategy ? (
                  <p className="mt-2 border-t border-white/[0.05] pt-2 text-[11px] leading-relaxed text-ink-400">
                    {worst.pullsStrategy}
                  </p>
                ) : null}
                <p className="mt-2 text-[11px] text-ink-400">
                  A diferença para a melhor sessão é de{" "}
                  <span className="font-semibold text-ember-300">
                    {formatPercent(((best!.xpPerHour - worst.xpPerHour) / Math.max(worst.xpPerHour, 1)) * 100)}
                  </span>
                  . Compare o setup e a rotação.
                </p>
                <Link
                  href={`/s/${worst.id}`}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-300 hover:text-ember-200"
                >
                  Ver sessão completa
                  <Icon name="external" size={12} />
                </Link>
              </Card>
            ) : null}

            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
                <Icon name="paw" size={16} className="text-ember-300" />
                Criaturas
              </h2>
              <div className="mt-3 space-y-2">
                {hunt.creatures.map((entry) => (
                  <div key={entry.creature.id} className="rounded-lg border border-white/[0.05] bg-ink-900/50 px-3 py-2">
                    <div className="flex items-center justify-between">
                      <Link
                        href={`/library/creatures/${entry.creature.slug}`}
                        className="text-[12px] font-medium text-ink-100 hover:text-ember-200"
                      >
                        {entry.creature.name}
                      </Link>
                      <span className="text-[10px] text-ink-500">{formatInt(entry.creature.xp)} xp</span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-ink-500">
                      {formatInt(entry.creature.hp)} hp · fraquezas:{" "}
                      {(JSON.parse(entry.creature.weaknessesJson) as string[]).join(", ") || "—"}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {detail.normalSessions.length > 0 ? (
          <Card className="mt-5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink-100">Sessões da comunidade</h2>
                <p className="mt-0.5 text-xs text-ink-400">Ordenadas por XP/h. Abra para ver set, rotação e notas.</p>
              </div>
              <Badge tone="emerald" icon="globe">
                {detail.normalSessions.length} públicas
              </Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="hl-table min-w-[720px]">
                <thead>
                  <tr>
                    <th>Personagem</th>
                    <th>Data</th>
                    <th className="text-right">Duração</th>
                    <th className="text-right">XP/h</th>
                    <th className="text-right">Lucro/h</th>
                    <th>Setup</th>
                    <th aria-label="Abrir" />
                  </tr>
                </thead>
                <tbody>
                  {detail.normalSessions.map((session) => (
                    <tr key={session.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <VocationBadge vocation={session.vocation} short />
                          <span className="text-[12px] text-ink-100">{session.characterName}</span>
                          <span className="text-[10px] text-ink-500">Lv {session.characterLevel}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-xs text-ink-400">{formatDate(session.startedAt)}</td>
                      <td className="text-right text-xs text-ink-300">{formatDuration(session.durationMinutes)}</td>
                      <td className="text-right font-display text-sm text-ember-300">{formatCompact(session.xpPerHour)}</td>
                      <td className="text-right text-xs">
                        <BalanceValue value={session.balancePerHour} compact />
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {session.hasImbuements ? <Badge tone="arcane">imbue</Badge> : <Badge tone="neutral">sem imbue</Badge>}
                          {session.staminaPercent === 150 ? <Badge tone="emerald">green</Badge> : null}
                        </div>
                      </td>
                      <td className="text-right">
                        <Link
                          href={`/s/${session.id}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-ink-400 hover:text-ink-100"
                          aria-label="Abrir sessão"
                        >
                          <Icon name="chevron-right" size={13} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-white/10 bg-ink-900/40 px-5 py-8 text-center">
            <p className="text-sm font-medium text-ink-200">Ainda não há sessões públicas normais nesta hunt.</p>
            <p className="mt-1 text-xs text-ink-500">
              Seja o primeiro a publicar uma sessão e alimentar as médias da comunidade.
            </p>
          </div>
        )}

        {detail.eventSessions.length > 0 ? (
          <Card className="mt-5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
                <Icon name="sparkles" size={16} className="text-arcane-accent" />
                Sessões de evento
              </h2>
              <span className="text-[10px] text-ink-500">excluídas das médias normais</span>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {detail.eventSessions.map((session) => (
                <Link
                  key={session.id}
                  href={`/s/${session.id}`}
                  className="rounded-lg border border-arcane-accent/15 bg-arcane-accent/[0.04] p-3 transition-colors hover:border-arcane-accent/30"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-arcane-accent">
                      {session.events.map((event) => event.name).join(", ") || "Evento"}
                    </span>
                    <span className="text-[10px] text-ink-500">{formatDate(session.startedAt)}</span>
                  </div>
                  <p className="mt-1.5 font-display text-lg font-semibold text-ink-100">
                    {formatCompact(session.xpPerHour)} <span className="text-[11px] text-ink-500">xp/h</span>
                  </p>
                  <p className="text-[11px] text-ink-400">
                    {session.characterName} · {formatGp(session.balancePerHour, true)}/h
                  </p>
                </Link>
              ))}
            </div>
          </Card>
        ) : null}

        {hunt.routes.length > 0 ? (
          <Card className="mt-5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
                  <Icon name="route" size={16} className="text-ember-300" />
                  Rotas e waypoints
                </h2>
                <p className="mt-0.5 text-xs text-ink-400">
                  Estrutura pronta para o mapa interativo (V3). Coordenadas de demonstração.
                </p>
              </div>
              <Badge tone="gold" icon="map">
                base do mapa
              </Badge>
            </div>
            <div className="mt-4 space-y-3">
              {hunt.routes.map((route) => {
                const waypoints = JSON.parse(route.waypointsJson) as Array<{
                  x: number;
                  y: number;
                  z: number;
                  label: string;
                }>;
                return (
                  <div key={route.id} className="rounded-xl border border-white/[0.06] bg-ink-900/50 p-3">
                    <p className="text-[12px] font-semibold text-ink-100">{route.name}</p>
                    {route.description ? <p className="mt-0.5 text-[11px] text-ink-500">{route.description}</p> : null}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {waypoints.map((waypoint, index) => (
                        <span
                          key={`${waypoint.label}-${index}`}
                          className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-ink-300"
                        >
                          {index + 1}. {waypoint.label}{" "}
                          <span className="text-ink-600">
                            ({waypoint.x}, {waypoint.y}, {waypoint.z})
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        ) : null}
      </div>
    </>
  );
}
