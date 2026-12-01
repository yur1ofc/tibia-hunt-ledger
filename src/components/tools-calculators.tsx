"use client";

import { useState } from "react";
import { Badge, buttonStyles } from "@/components/ui/primitives";
import { Icon, type IconName } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export interface ImbuementOption {
  slug: string;
  name: string;
  npcValue: number;
  marketValue: number | null;
  tags: string[];
}

const TABS = [
  { id: "split", label: "Loot splitter", icon: "users" as IconName },
  { id: "imbue", label: "Imbuements", icon: "wand" as IconName },
  { id: "xp", label: "XP / level", icon: "bolt" as IconName },
];

const inputClass =
  "w-full rounded-md border border-white/10 bg-ink-900 px-3 py-2 text-sm text-ink-200 outline-none transition-colors placeholder:text-ink-600 focus:border-ember-400/40";

function formatInt(value: number): string {
  return Math.round(value).toLocaleString("pt-BR");
}

export function ToolsCalculators({ imbuements }: { imbuements: ImbuementOption[] }) {
  const [tab, setTab] = useState("split");
  const [loot, setLoot] = useState("0");
  const [members, setMembers] = useState("2");
  const [customMode, setCustomMode] = useState(false);
  const [shares, setShares] = useState(["50", "50"]);
  const [imbuementSlug, setImbuementSlug] = useState(imbuements[0]?.slug ?? "");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [hours, setHours] = useState("2");
  const [level, setLevel] = useState("50");
  const [xpInLevel, setXpInLevel] = useState("0");
  const [xpPerHour, setXpPerHour] = useState("100000");
  const [staminaHours, setStaminaHours] = useState("40");

  const selectedImbuement = imbuements.find((entry) => entry.slug === imbuementSlug) ?? imbuements[0];
  const imbueBasePrice = selectedImbuement ? Number(selectedImbuement.marketValue ?? selectedImbuement.npcValue) || 0 : 0;
  const effectivePrice = Number(price) > 0 ? Number(price) : imbueBasePrice;

  const lootTotal = Math.max(0, Number(loot) || 0);
  const memberCount = Math.max(1, Math.floor(Number(members) || 1));
  const equalShare = lootTotal / memberCount;
  const sharesParsed = shares.map((share) => Math.max(0, Number(share) || 0));
  const sharesSum = sharesParsed.reduce((a, b) => a + b, 0);
  const customTotal = sharesParsed.reduce((sum, share) => sum + (lootTotal * share) / 100, 0);

  const xpNeededNext = (lvl: number): number => {
    if (lvl <= 1) return 100;
    return Math.round((50 / 3) * lvl * lvl - 100 * lvl + 850 / 3);
  };
  const currentLevel = Math.max(1, Math.floor(Number(level) || 1));
  const xpNext = xpNeededNext(currentLevel);
  const xpCurrent = Math.max(0, Number(xpInLevel) || 0);
  const remaining = Math.max(0, xpNext - xpCurrent);
  const staminaHoursNum = Math.min(42, Math.max(0, Number(staminaHours) || 0));
  const multiplier = staminaHoursNum > 40 ? 1.5 : 1;
  const effectiveXpPerHour = Math.max(0, Number(xpPerHour) || 0) * multiplier;
  const etaHours = effectiveXpPerHour > 0 ? remaining / effectiveXpPerHour : 0;

  const imbueTotal = effectivePrice * Math.max(0, Number(quantity) || 0);
  const imbuePerHour = Math.max(1, Number(hours) || 1) > 0 ? imbueTotal / Math.max(1, Number(hours) || 1) : 0;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setTab(entry.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
              tab === entry.id
                ? "border-ember-400/40 bg-ember-400/10 text-ember-200"
                : "border-white/10 text-ink-400 hover:bg-white/[0.04] hover:text-ink-200",
            )}
          >
            <Icon name={entry.icon} size={14} />
            {entry.label}
          </button>
        ))}
      </div>

      {tab === "split" ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-white/[0.06] bg-ink-900/60 p-4">
            <label className="hl-label">Loot total (gp)</label>
            <input
              type="number"
              min={0}
              value={loot}
              onChange={(event) => setLoot(event.target.value)}
              placeholder="0"
              className={inputClass}
            />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="hl-label">Membros da party</label>
                <input
                  type="number"
                  min={1}
                  value={members}
                  onChange={(event) => setMembers(event.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="hl-label">Modo</label>
                <select
                  value={customMode ? "custom" : "equal"}
                  onChange={(event) => setCustomMode(event.target.value === "custom")}
                  className={inputClass}
                >
                  <option value="equal">Divisão igual</option>
                  <option value="custom">Por participação (%)</option>
                </select>
              </div>
            </div>
            {customMode ? (
              <div className="mt-4 space-y-2">
                {shares.map((share, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={5}
                      value={share}
                      onChange={(event) =>
                        setShares(shares.map((entry, i) => (i === index ? event.target.value : entry)))
                      }
                      className={cn("w-24", inputClass)}
                    />
                    <span className="text-xs text-ink-500">%</span>
                    {shares.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => setShares(shares.filter((_, i) => i !== index))}
                        className="ml-auto text-ink-500 hover:text-ink-200"
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setShares([...shares, "0"])}
                  className="text-xs font-semibold text-ember-300 hover:text-ember-200"
                >
                  + membro
                </button>
              </div>
            ) : null}
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-ink-900/60 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">Resultado</p>
            <p className="mt-2 font-display text-3xl font-semibold text-ember-300">
              {formatInt(customMode ? customTotal : equalShare)} gp
            </p>
            <p className="mt-1 text-xs text-ink-400">
              {customMode ? "por participação" : "por membro"} · {formatInt(lootTotal)} gp totais · {memberCount}{" "}
              {memberCount === 1 ? "membro" : "membros"}
            </p>
            {customMode ? (
              <p className="mt-2 text-[11px] text-ink-500">Somatório: {formatInt(sharesSum)}%</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === "imbue" ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-white/[0.06] bg-ink-900/60 p-4">
            <label className="hl-label">Imbuement</label>
            <select value={imbuementSlug} onChange={(event) => setImbuementSlug(event.target.value)} className={inputClass}>
              {imbuements.map((entry) => (
                <option key={entry.slug} value={entry.slug}>
                  {entry.name}
                </option>
              ))}
            </select>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="hl-label">Preço unitário (gp)</label>
                <input
                  type="number"
                  min={0}
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder={String(imbueBasePrice)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="hl-label">Quantidade na hunt</label>
                <input type="number" min={0} value={quantity} onChange={(event) => setQuantity(event.target.value)} className={inputClass} />
              </div>
            </div>
            <div className="mt-4">
              <label className="hl-label">Horas da hunt</label>
              <input type="number" min={0} step={0.5} value={hours} onChange={(event) => setHours(event.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-ink-900/60 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">Resultado</p>
            <p className="mt-2 font-display text-3xl font-semibold text-ember-300">{formatInt(imbuePerHour)} gp/h</p>
            <p className="mt-1 text-xs text-ink-400">
              custo total da hunt: {formatInt(imbueTotal)} gp · {formatInt(imbueBasePrice)} gp/unidade
            </p>
            <div className="mt-3">
              <Badge tone="arcane">
                {selectedImbuement?.name ?? "—"}
              </Badge>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "xp" ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-white/[0.06] bg-ink-900/60 p-4">
            <label className="hl-label">Level atual</label>
            <input type="number" min={1} value={level} onChange={(event) => setLevel(event.target.value)} className={inputClass} />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="hl-label">XP dentro do level</label>
                <input type="number" min={0} step={1000} value={xpInLevel} onChange={(event) => setXpInLevel(event.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="hl-label">XP/h brutos</label>
                <input type="number" min={0} step={1000} value={xpPerHour} onChange={(event) => setXpPerHour(event.target.value)} className={inputClass} />
              </div>
            </div>
            <div className="mt-4">
              <label className="hl-label">Stamina restante (horas)</label>
              <input type="number" min={0} max={42} step={0.5} value={staminaHours} onChange={(event) => setStaminaHours(event.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-ink-900/60 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">Resultado</p>
            <p className="mt-2 font-display text-3xl font-semibold text-ember-300">
              {formatInt(remaining)} xp
            </p>
            <p className="mt-1 text-xs text-ink-400">
              até o level {currentLevel + 1} · XP/h efetivo {formatInt(effectiveXpPerHour)} ({multiplier === 1.5 ? "150%" : "100%"}{" "}
              com stamina)
            </p>
            <p className="mt-1 text-xs text-ink-500">tempo estimado: {etaHours.toFixed(1)} horas de hunt</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
