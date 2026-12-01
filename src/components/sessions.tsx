import Link from "next/link";
import type { SessionView } from "@/features/sessions/dto";
import {
  EQUIPMENT_SLOTS,
  IMBUEMENT_TYPES,
  LOOT_RULE_META,
  type ImbuementTier,
} from "@/lib/domain";
import {
  formatCompact,
  formatDate,
  formatDateTime,
  formatDuration,
  formatGp,
  formatInt,
  formatSignedGp,
} from "@/lib/format";
import {
  Badge,
  Card,
  ImbuementTierBadge,
  KeyValue,
  Meter,
  StatCard,
  VocationBadge,
  VisibilityBadge,
} from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export function BalanceValue({ value, compact = false }: { value: number; compact?: boolean }) {
  return (
    <span className={value >= 0 ? "text-emerald-accent" : "text-crimson-accent"}>
      {formatSignedGp(value, compact)}
    </span>
  );
}

export function SessionRow({ session }: { session: SessionView }) {
  return (
    <Link
      href={`/dashboard/sessions/${session.id}`}
      className="group flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-ink-850/50 p-4 transition-colors hover:border-white/[0.14] hover:bg-ink-800/60 sm:flex-row sm:items-center"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-sm font-semibold text-ink-100 group-hover:text-ember-200">
            {session.title || session.hunt.name}
          </span>
          {session.isEvent ? <Badge tone="arcane" icon="sparkles">evento</Badge> : null}
          {session.authorIsDemo ? <Badge tone="sky" icon="info">demo</Badge> : null}
          <VisibilityBadge visibility={session.visibility} />
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-500">
          <span className="inline-flex items-center gap-1">
            <Icon name="calendar" size={11} /> {formatDate(session.startedAt)}
          </span>
          <span className="text-ink-700">·</span>
          <span className="inline-flex items-center gap-1">
            <Icon name="clock" size={11} /> {formatDuration(session.durationMinutes)}
          </span>
          <span className="text-ink-700">·</span>
          <span>{session.characterName}</span>
          <span className="text-ink-700">·</span>
          <span>Lv {session.characterLevel}</span>
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:w-[300px]">
        <div>
          <p className="text-[9px] uppercase tracking-[0.12em] text-ink-500">XP/h</p>
          <p className="font-display text-sm font-semibold text-ember-300">{formatCompact(session.xpPerHour)}</p>
        </div>
        <div>
          <p className="text-[9px] uppercase tracking-[0.12em] text-ink-500">Supplies/h</p>
          <p className="font-display text-sm font-semibold text-ink-200">{formatCompact(session.suppliesPerHour)}</p>
        </div>
        <div>
          <p className="text-[9px] uppercase tracking-[0.12em] text-ink-500">Lucro/h</p>
          <p className="font-display text-sm font-semibold">
            <BalanceValue value={session.balancePerHour} compact />
          </p>
        </div>
      </div>

      <Icon name="chevron-right" size={16} className="hidden shrink-0 text-ink-600 group-hover:text-ink-300 sm:block" />
    </Link>
  );
}

export function SessionTable({ sessions }: { sessions: SessionView[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="hl-table min-w-[760px]">
        <thead>
          <tr>
            <th>Hunt</th>
            <th>Data</th>
            <th>Duração</th>
            <th className="text-right">XP/h</th>
            <th className="text-right">Loot/h</th>
            <th className="text-right">Supplies/h</th>
            <th className="text-right">Lucro/h</th>
            <th aria-label="Abrir" />
          </tr>
        </thead>
        <tbody>
          {sessions.map((session) => (
            <tr key={session.id}>
              <td>
                <Link href={`/dashboard/sessions/${session.id}`} className="group block max-w-[220px]">
                  <span className="block truncate font-medium text-ink-100 group-hover:text-ember-200">
                    {session.hunt.name}
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] text-ink-500">
                    {session.characterName}
                    <VocationBadge vocation={session.vocation} short />
                  </span>
                </Link>
              </td>
              <td className="whitespace-nowrap text-xs text-ink-300">{formatDate(session.startedAt)}</td>
              <td className="whitespace-nowrap text-xs text-ink-300">{formatDuration(session.durationMinutes)}</td>
              <td className="text-right font-display text-sm text-ember-300">{formatCompact(session.xpPerHour)}</td>
              <td className="text-right text-xs text-ink-200">{formatCompact(session.lootPerHour)}</td>
              <td className="text-right text-xs text-ink-300">{formatCompact(session.suppliesPerHour)}</td>
              <td className="text-right text-sm font-semibold">
                <BalanceValue value={session.balancePerHour} compact />
              </td>
              <td className="text-right">
                <Link
                  href={`/dashboard/sessions/${session.id}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-ink-400 hover:text-ink-100"
                  aria-label={`Abrir ${session.hunt.name}`}
                >
                  <Icon name="chevron-right" size={13} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SessionMetrics({ session }: { session: SessionView }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="XP por hora"
        value={formatCompact(session.xpPerHour)}
        hint={`${formatInt(session.xpGained)} xp no total`}
        icon="chart"
        tone="gold"
      />
      <StatCard
        label="Loot por hora"
        value={formatGp(session.lootPerHour, true)}
        hint={`${formatGp(session.lootTotal, true)} no total`}
        icon="coins"
        tone="gold"
      />
      <StatCard
        label="Supplies por hora"
        value={formatGp(session.suppliesPerHour, true)}
        hint={`${formatGp(session.suppliesTotal, true)} gastos`}
        icon="droplet"
        tone="arcane"
      />
      <StatCard
        label="Lucro por hora"
        value={<BalanceValue value={session.balancePerHour} compact />}
        hint={`${formatSignedGp(session.balance)} na sessão`}
        icon={session.balancePerHour >= 0 ? "trend-up" : "trend-down"}
        tone={session.balancePerHour >= 0 ? "emerald" : "crimson"}
      />
    </div>
  );
}

export function SessionDetailView({ session, backHref, backLabel }: { session: SessionView; backHref: string; backLabel: string }) {
  const equipmentEntries = EQUIPMENT_SLOTS.map((slot) => ({
    slot,
    value: session.equipment[slot.id],
  })).filter((entry) => entry.value);

  const hasSetup =
    equipmentEntries.length > 0 ||
    session.imbuements.length > 0 ||
    session.rotation.length > 0 ||
    session.consumables.length > 0;

  return (
    <div className="space-y-6">
      <div>
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-xs text-ink-500 hover:text-ink-300">
          <Icon name="arrow-left" size={13} />
          {backLabel}
        </Link>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral" icon="pin">
                {session.hunt.city}
              </Badge>
              {session.hunt.region ? <Badge tone="neutral">{session.hunt.region}</Badge> : null}
              <VisibilityBadge visibility={session.visibility} />
              {session.isEvent ? (
                <Badge tone="arcane" icon="sparkles">
                  {session.events.map((event) => event.name).join(", ") || "Evento"}
                </Badge>
              ) : null}
              {session.authorIsDemo ? (
                <Badge tone="sky" icon="info">
                  Demonstração
                </Badge>
              ) : null}
              <Badge tone={session.source === "IMPORT" ? "sky" : "neutral"} icon="file">
                {session.source === "IMPORT" ? "Importado" : "Manual"}
              </Badge>
            </div>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-wide text-ink-100">
              {session.title || session.hunt.name}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-400">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="calendar" size={12} /> {formatDateTime(session.startedAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="clock" size={12} /> {formatDuration(session.durationMinutes)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="user" size={12} /> {session.characterName} · Lv {session.characterLevel}
              </span>
              <VocationBadge vocation={session.vocation} short />
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-lg border border-white/[0.07] bg-ink-900/60 px-3 py-2 text-right">
              <p className="text-[9px] uppercase tracking-[0.14em] text-ink-500">Stamina</p>
              <p className="text-sm font-semibold text-ink-100">{session.staminaPercent}%</p>
            </div>
            <div className="rounded-lg border border-white/[0.07] bg-ink-900/60 px-3 py-2 text-right">
              <p className="text-[9px] uppercase tracking-[0.14em] text-ink-500">XP a 100%</p>
              <p className="text-sm font-semibold text-ink-200">{formatCompact(session.xpAt100Stamina)}/h</p>
            </div>
            <div className="rounded-lg border border-white/[0.07] bg-ink-900/60 px-3 py-2 text-right">
              <p className="text-[9px] uppercase tracking-[0.14em] text-ink-500">Kills</p>
              <p className="text-sm font-semibold text-ink-200">
                {formatInt(session.totalKills)}
                {session.killsPerHour ? (
                  <span className="text-[10px] text-ink-500"> · {formatInt(session.killsPerHour)}/h</span>
                ) : null}
              </p>
            </div>
          </div>
        </div>
      </div>

      <SessionMetrics session={session} />

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          {hasSetup ? (
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <Icon name="shield" size={16} className="text-ember-300" />
                <h2 className="font-display text-lg font-semibold text-ink-100">Setup da sessão</h2>
              </div>

              {equipmentEntries.length > 0 ? (
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {equipmentEntries.map((entry) => (
                    <div key={entry.slot.id} className="rounded-lg border border-white/[0.05] bg-ink-900/60 px-2.5 py-2">
                      <p className="text-[9px] uppercase tracking-[0.12em] text-ink-500">{entry.slot.label}</p>
                      <p className="mt-0.5 truncate text-[12px] font-medium text-ink-200" title={entry.value}>
                        {entry.value}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}

              {session.imbuements.length > 0 ? (
                <div className="mt-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-500">Imbuements</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {session.imbuements.map((imbuement, index) => {
                      const type = IMBUEMENT_TYPES.find((entry) => entry.id === imbuement.type);
                      const slot = EQUIPMENT_SLOTS.find((entry) => entry.id === imbuement.slot);
                      return (
                        <div
                          key={`${imbuement.slot}-${imbuement.type}-${index}`}
                          className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-ink-900/60 px-2.5 py-1.5"
                        >
                          <span className="text-[11px] text-ink-300">{slot?.label ?? imbuement.slot}</span>
                          <span className="text-[11px] font-medium text-ink-100">{type?.label ?? imbuement.type}</span>
                          <ImbuementTierBadge tier={imbuement.tier as ImbuementTier} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {session.rotation.length > 0 ? (
                <div className="mt-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-500">Rotação de spells</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {session.rotation.map((spell, index) => (
                      <span
                        key={`${spell}-${index}`}
                        className="rounded-md border border-arcane-accent/20 bg-arcane-accent/[0.07] px-2 py-0.5 font-mono text-[11px] text-arcane-accent"
                      >
                        {index + 1}. {spell}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {session.consumables.length > 0 ? (
                <div className="mt-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-500">Consumíveis e rings</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {session.consumables.map((consumable, index) => (
                      <span
                        key={`${consumable.name}-${index}`}
                        className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] text-ink-300"
                      >
                        {consumable.name}
                        {consumable.note ? <span className="text-ink-500"> · {consumable.note}</span> : null}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </Card>
          ) : null}

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon name="swords" size={16} className="text-ember-300" />
                <h2 className="font-display text-lg font-semibold text-ink-100">Criaturas abatidas</h2>
              </div>
              <span className="text-[11px] text-ink-500">{formatInt(session.totalKills)} no total</span>
            </div>
            {session.kills.length > 0 ? (
              <div className="mt-3 space-y-2">
                {[...session.kills]
                  .sort((a, b) => b.quantity - a.quantity)
                  .map((kill) => {
                    const max = Math.max(...session.kills.map((entry) => entry.quantity));
                    return (
                      <div key={kill.id}>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="text-ink-200">{kill.name}</span>
                          <span className="text-ink-400">
                            {formatInt(kill.quantity)}
                            {kill.xpEach ? (
                              <span className="ml-2 text-[10px] text-ink-600">{formatInt(kill.xpEach)} xp cada</span>
                            ) : null}
                          </span>
                        </div>
                        <div className="mt-1">
                          <Meter value={(kill.quantity / Math.max(max, 1)) * 100} color="#e8b056" />
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <p className="mt-3 text-xs text-ink-500">Nenhuma criatura detalhada nesta sessão.</p>
            )}
          </Card>

          {session.notes || session.strategyNotes || session.pullsStrategy ? (
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <Icon name="scroll" size={16} className="text-ember-300" />
                <h2 className="font-display text-lg font-semibold text-ink-100">Notas da hunt</h2>
              </div>
              <div className="mt-3 space-y-4">
                {session.notes ? (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-500">Contexto</p>
                    <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-ink-300">{session.notes}</p>
                  </div>
                ) : null}
                {session.strategyNotes ? (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-500">Estratégia</p>
                    <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-ink-300">
                      {session.strategyNotes}
                    </p>
                  </div>
                ) : null}
                {session.pullsStrategy ? (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-500">Pulls</p>
                    <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-ink-300">
                      {session.pullsStrategy}
                    </p>
                  </div>
                ) : null}
              </div>
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-ink-100">Resumo financeiro</h2>
            <dl className="mt-4 space-y-3">
              <KeyValue label="Loot total">{formatGp(session.lootTotal)}</KeyValue>
              <KeyValue label="Supplies totais">{formatGp(session.suppliesTotal)}</KeyValue>
              <KeyValue label="Balance">
                <BalanceValue value={session.balance} />
              </KeyValue>
              <div className="hl-divider" />
              <KeyValue label="Regra de loot">{LOOT_RULE_META[session.lootRule].label}</KeyValue>
              <KeyValue label="Área">{session.area || session.hunt.name}</KeyValue>
              <KeyValue label="Conta">
                {session.accountType === "PREMIUM" ? "Premium" : "Free"} · {session.promoted ? "promovido" : "sem promoção"}
              </KeyValue>
            </dl>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink-100">Loot detalhado</h2>
              <span className="text-[10px] text-ink-500">{session.drops.length} itens</span>
            </div>
            {session.drops.length > 0 ? (
              <div className="mt-3 space-y-1.5">
                {[...session.drops]
                  .sort((a, b) => b.totalValue - a.totalValue)
                  .map((drop) => (
                    <div
                      key={drop.id}
                      className="flex items-center justify-between rounded-lg border border-white/[0.04] bg-ink-900/50 px-2.5 py-1.5 text-[12px]"
                    >
                      <span className="min-w-0 truncate text-ink-200">
                        {drop.name}
                        <span className="ml-1.5 text-[10px] text-ink-500">x{formatInt(drop.quantity)}</span>
                      </span>
                      <span className={cn("shrink-0 font-medium", drop.valueType === "MARKET" ? "text-sky-300" : "text-ink-300")}>
                        {formatGp(drop.totalValue)}
                      </span>
                    </div>
                  ))}
                {session.lootUnaccounted > 0 ? (
                  <p className="pt-1 text-[10px] text-ink-600">
                    + {formatGp(session.lootUnaccounted)} não detalhados no analyzer.
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 text-xs text-ink-500">Sem loot detalhado — apenas o total foi informado.</p>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink-100">Supplies usados</h2>
              <span className="text-[10px] text-ink-500">{session.suppliesUsed.length} itens</span>
            </div>
            {session.suppliesUsed.length > 0 ? (
              <div className="mt-3 space-y-1.5">
                {[...session.suppliesUsed]
                  .sort((a, b) => b.totalCost - a.totalCost)
                  .map((supply) => (
                    <div
                      key={supply.id}
                      className="flex items-center justify-between rounded-lg border border-white/[0.04] bg-ink-900/50 px-2.5 py-1.5 text-[12px]"
                    >
                      <span className="min-w-0 truncate text-ink-200">
                        {supply.name}
                        <span className="ml-1.5 text-[10px] text-ink-500">x{formatInt(supply.quantity)}</span>
                      </span>
                      <span className="shrink-0 font-medium text-ink-300">{formatGp(supply.totalCost)}</span>
                    </div>
                  ))}
                {session.suppliesUnaccounted > 0 ? (
                  <p className="pt-1 text-[10px] text-ink-600">
                    + {formatGp(session.suppliesUnaccounted)} não detalhados no analyzer.
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 text-xs text-ink-500">Sem supplies detalhados — apenas o total foi informado.</p>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-ink-100">Identificação</h2>
            <dl className="mt-4 space-y-3">
              <KeyValue label="Personagem">{session.characterName}</KeyValue>
              <KeyValue label="Jogador">{session.authorName}</KeyValue>
              <KeyValue label="Registrada em">{formatDateTime(session.createdAt)}</KeyValue>
              <KeyValue label="ID">
                <span className="font-mono text-[11px] text-ink-400">{session.id}</span>
              </KeyValue>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
