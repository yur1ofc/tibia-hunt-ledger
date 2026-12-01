"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Card,
  EmptyState,
  Select,
  VocationBadge,
  VisibilityBadge,
} from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { EQUIPMENT_SLOTS, type Vocation } from "@/lib/domain";
import { formatCompact, formatDate, formatDuration, formatGp, formatPercent } from "@/lib/format";
import { cn } from "@/lib/cn";

export interface CompareSession {
  id: string;
  title: string | null;
  huntName: string;
  huntSlug: string;
  startedAt: string;
  characterName: string;
  level: number;
  vocation: string;
  staminaPercent: number;
  durationMinutes: number;
  xpGained: number;
  lootTotal: number;
  suppliesTotal: number;
  balance: number;
  xpPerHour: number;
  lootPerHour: number;
  suppliesPerHour: number;
  balancePerHour: number;
  hasImbuements: boolean;
  visibility: "PUBLIC" | "PRIVATE";
  rotation: string[];
  pullsStrategy: string | null;
  notes: string | null;
  equipment: Record<string, string>;
}

const METRICS = [
  { key: "xpPerHour", label: "XP por hora", format: (value: number) => `${formatCompact(value)} xp`, better: "higher" },
  { key: "lootPerHour", label: "Loot por hora", format: (value: number) => formatGp(value, true), better: "higher" },
  { key: "suppliesPerHour", label: "Supplies por hora", format: (value: number) => formatGp(value, true), better: "lower" },
  { key: "balancePerHour", label: "Lucro por hora", format: (value: number) => formatGp(value, true), better: "higher" },
  { key: "durationMinutes", label: "Duração", format: (value: number) => formatDuration(value), better: "none" },
  { key: "xpGained", label: "XP total", format: (value: number) => formatCompact(value), better: "higher" },
  { key: "balance", label: "Lucro total", format: (value: number) => formatGp(value, true), better: "higher" },
] as const;

function delta(from: number, to: number): string {
  if (!Number.isFinite(from) || !Number.isFinite(to) || from === 0) return "—";
  const change = ((to - from) / Math.abs(from)) * 100;
  return `${change > 0 ? "+" : ""}${formatPercent(change)}`;
}

export function CompareView({ sessions }: { sessions: CompareSession[] }) {
  const defaultA = sessions[1]?.id ?? sessions[0]?.id ?? "";
  const defaultB = sessions[0]?.id ?? "";
  const [leftId, setLeftId] = useState(defaultA);
  const [rightId, setRightId] = useState(defaultB);

  const left = sessions.find((session) => session.id === leftId) ?? null;
  const right = sessions.find((session) => session.id === rightId) ?? null;

  const pairs = useMemo(() => {
    const map = new Map<string, CompareSession[]>();
    for (const session of sessions) {
      const list = map.get(session.huntSlug) ?? [];
      list.push(session);
      map.set(session.huntSlug, list);
    }
    return [...map.entries()]
      .filter(([, list]) => list.length >= 2)
      .map(([slug, list]) => ({
        slug,
        name: list[0].huntName,
        a: list[1],
        b: list[0],
      }))
      .slice(0, 4);
  }, [sessions]);

  if (sessions.length < 2) {
    return (
      <EmptyState
        icon="compare"
        title="Registre pelo menos duas sessões"
        description="O comparador precisa de duas sessões para calcular deltas. Registre hunts no mesmo respawn ou em respawns diferentes — a leitura é sempre normalizada por hora."
        action={
          <Link href="/dashboard/sessions/new" className="text-xs font-semibold text-ember-300 hover:text-ember-200">
            Registrar nova sessão
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
          <div>
            <label htmlFor="left" className="hl-label">
              Sessão A · base
            </label>
            <Select id="left" value={leftId} onChange={(event) => setLeftId(event.target.value)}>
              {sessions.map((session) => (
                <option key={session.id} value={session.id}>
                  {formatDate(session.startedAt)} · {session.huntName} · {session.characterName}
                </option>
              ))}
            </Select>
          </div>
          <button
            type="button"
            onClick={() => {
              setLeftId(rightId);
              setRightId(leftId);
            }}
            className="mb-0.5 hidden h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-ink-400 transition-colors hover:text-ink-100 sm:flex"
            aria-label="Inverter sessões"
          >
            <Icon name="swap" size={16} />
          </button>
          <div>
            <label htmlFor="right" className="hl-label">
              Sessão B · comparação
            </label>
            <Select id="right" value={rightId} onChange={(event) => setRightId(event.target.value)}>
              {sessions.map((session) => (
                <option key={session.id} value={session.id}>
                  {formatDate(session.startedAt)} · {session.huntName} · {session.characterName}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {pairs.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.05] pt-3">
            <span className="text-[10px] uppercase tracking-[0.14em] text-ink-500">Pares sugeridos:</span>
            {pairs.map((pair) => (
              <button
                key={pair.slug}
                type="button"
                onClick={() => {
                  setLeftId(pair.a.id);
                  setRightId(pair.b.id);
                }}
                className="rounded-md border border-white/10 px-2 py-1 text-[11px] text-ink-300 transition-colors hover:border-ember-400/30 hover:text-ember-200"
              >
                {pair.name}
              </button>
            ))}
          </div>
        ) : null}
      </Card>

      {left && right ? (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {[left, right].map((session, index) => (
              <Card key={session.id} className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ember-400/90">
                    Sessão {index === 0 ? "A" : "B"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <VisibilityBadge visibility={session.visibility} />
                    {session.hasImbuements ? <Badge tone="arcane" icon="sparkles">imbue</Badge> : null}
                  </div>
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-ink-100">
                  {session.title || session.huntName}
                </h3>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-500">
                  <span>{formatDate(session.startedAt)}</span>
                  <span>·</span>
                  <span>{session.characterName}</span>
                  <span>· Lv {session.level}</span>
                  <span>· stamina {session.staminaPercent}%</span>
                </p>
                <div className="mt-3 flex items-center gap-1.5">
                  <VocationBadge vocation={session.vocation as Vocation} />
                  <Link href={`/dashboard/sessions/${session.id}`} className="ml-auto text-[11px] text-ink-400 hover:text-ember-300">
                    abrir sessão
                  </Link>
                </div>
              </Card>
            ))}
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-5 py-4">
              <h2 className="font-display text-lg font-semibold text-ink-100">Deltas entre A e B</h2>
              <span className="text-[10px] text-ink-500">percentual sobre a base A · métricas normalizadas por hora</span>
            </div>
            <div className="overflow-x-auto">
              <table className="hl-table min-w-[640px]">
                <thead>
                  <tr>
                    <th>Métrica</th>
                    <th className="text-right">A</th>
                    <th className="text-right">B</th>
                    <th className="text-right">Δ absoluto</th>
                    <th className="text-right">Δ %</th>
                  </tr>
                </thead>
                <tbody>
                  {METRICS.map((metric) => {
                    const a = left[metric.key];
                    const b = right[metric.key];
                    const change = b - a;
                    const isPositive = metric.better === "higher" ? change > 0 : metric.better === "lower" ? change < 0 : change > 0;
                    const isNeutral = change === 0 || metric.better === "none";
                    return (
                      <tr key={metric.key}>
                        <td className="text-ink-200">{metric.label}</td>
                        <td className="text-right font-display text-sm text-ink-100">{metric.format(a)}</td>
                        <td className="text-right font-display text-sm text-ink-100">{metric.format(b)}</td>
                        <td className="text-right text-xs text-ink-300">
                          {metric.better === "lower" ? "−" : ""}
                          {metric.format(Math.abs(change))}
                        </td>
                        <td className="text-right">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
                              isNeutral
                                ? "text-ink-400"
                                : isPositive
                                  ? "bg-emerald-accent/10 text-emerald-accent"
                                  : "bg-crimson-accent/10 text-crimson-accent",
                            )}
                          >
                            {metric.better !== "none" && change !== 0 ? (
                              <Icon name={change > 0 ? "trend-up" : "trend-down"} size={11} />
                            ) : null}
                            {metric.better === "none" ? `${change > 0 ? "+" : ""}${formatDuration(change)}` : delta(a, b)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
                <Icon name="shield" size={16} className="text-ember-300" />
                O que mudou no setup
              </h2>
              <div className="mt-3 space-y-2">
                {EQUIPMENT_SLOTS.map((slot) => {
                  const a = left.equipment[slot.id]?.trim() || "—";
                  const b = right.equipment[slot.id]?.trim() || "—";
                  const changed = a !== b;
                  if (!changed) return null;
                  return (
                    <div key={slot.id} className="rounded-lg border border-white/[0.05] bg-ink-900/50 px-3 py-2">
                      <p className="text-[9px] uppercase tracking-[0.12em] text-ink-500">{slot.label}</p>
                      <p className="mt-0.5 text-[12px] text-ink-300">
                        <span className="text-ink-500">A:</span> {a}
                        <span className="mx-2 text-ink-600">→</span>
                        <span className="text-ink-100">B: {b}</span>
                      </p>
                    </div>
                  );
                })}
                {EQUIPMENT_SLOTS.every((slot) => (left.equipment[slot.id]?.trim() || "") === (right.equipment[slot.id]?.trim() || "")) ? (
                  <p className="rounded-lg border border-dashed border-white/10 px-3 py-2.5 text-[11px] text-ink-500">
                    Nenhuma diferença registrada de equipamento entre as sessões.
                  </p>
                ) : null}

                <div className="rounded-lg border border-white/[0.05] bg-ink-900/50 px-3 py-2">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-ink-500">Imbuements</p>
                  <p className="mt-0.5 text-[12px] text-ink-300">
                    A: {left.hasImbuements ? "com imbuements" : "sem imbuements"}
                    <span className="mx-2 text-ink-600">·</span>
                    B: {right.hasImbuements ? "com imbuements" : "sem imbuements"}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
                <Icon name="wand" size={16} className="text-ember-300" />
                Rotação e estratégia
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {[left, right].map((session, index) => (
                  <div key={session.id} className="rounded-lg border border-white/[0.05] bg-ink-900/50 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">
                      Sessão {index === 0 ? "A" : "B"}
                    </p>
                    {session.rotation.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {session.rotation.map((spell, spellIndex) => (
                          <span
                            key={`${spell}-${spellIndex}`}
                            className="rounded border border-arcane-accent/20 bg-arcane-accent/[0.07] px-1.5 py-0.5 font-mono text-[10px] text-arcane-accent"
                          >
                            {spell}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-[11px] text-ink-600">Sem rotação registrada.</p>
                    )}
                    {session.pullsStrategy ? (
                      <p className="mt-2 border-t border-white/[0.05] pt-2 text-[11px] leading-relaxed text-ink-400">
                        {session.pullsStrategy}
                      </p>
                    ) : null}
                    {session.notes ? (
                      <p className="mt-2 text-[11px] leading-relaxed text-ink-500">{session.notes}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-ink-600">
            <Icon name="info" size={11} className="mt-0.5 shrink-0" />
            Deltas são calculados sobre a sessão A. Uma sessão B com green stamina tende a mostrar XP/h maior
            por causa do bônus de 50% — confira o indicador de stamina antes de concluir que o setup é melhor.
          </p>
        </>
      ) : null}
    </div>
  );
}
