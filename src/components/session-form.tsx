"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Field,
  Input,
  Select,
  Textarea,
} from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import {
  CONSUMABLE_SUGGESTIONS,
  EQUIPMENT_SLOTS,
  IMBUEMENT_TIERS,
  IMBUEMENT_TYPES,
  LOOT_RULES,
  SPELL_SUGGESTIONS,
  STAMINA_OPTIONS,
  VOCATIONS,
  type ImbuementTier,
  type ImbuementType,
  type Vocation,
} from "@/lib/domain";
import { formatCompact, formatDuration, formatGp } from "@/lib/format";
import { cn } from "@/lib/cn";

export interface CharacterOption {
  id: string;
  name: string;
  vocation: string;
  level: number;
  accountType: string;
}

export interface HuntOption {
  id: string;
  slug: string;
  name: string;
  city: string;
  minLevel: number;
  maxLevel: number;
  creatures: Array<{ id: string; name: string; xp: number }>;
}

export interface ItemOption {
  id: string;
  name: string;
  npcValue: number;
  marketValue: number | null;
  category: string;
  isConsumable: boolean;
}

export interface EventOption {
  id: string;
  name: string;
  kind: string;
}

interface KillRow {
  key: string;
  name: string;
  quantity: string;
  xpEach: string;
}

interface LootRow {
  key: string;
  name: string;
  quantity: string;
  unitValue: string;
  valueType: "NPC" | "MARKET" | "MIXED";
}

interface SupplyRow {
  key: string;
  name: string;
  quantity: string;
  totalCost: string;
}

interface ImbuementRow {
  key: string;
  slot: string;
  type: ImbuementType;
  tier: ImbuementTier;
}

interface AnalyzerPreview {
  huntName: string | null;
  durationMinutes: number | null;
  xpGained: number | null;
  lootTotal: number | null;
  suppliesTotal: number | null;
  warnings: string[];
  creatures: Array<{ name: string; quantity: number }>;
  items: Array<{ name: string; quantity: number; unitValue: number; totalValue: number; valueType: string }>;
  supplies: Array<{ name: string; quantity: number; totalCost: number }>;
}

let rowCounter = 0;
const nextKey = () => `row-${(rowCounter += 1)}`;

function toLocalInputValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function numeric(value: string): number {
  const parsed = Number(value.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function SessionForm({
  characters,
  hunts,
  items,
  events,
  sampleAnalyzer,
}: {
  characters: CharacterOption[];
  hunts: HuntOption[];
  items: ItemOption[];
  events: EventOption[];
  sampleAnalyzer: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [characterId, setCharacterId] = useState(characters[0]?.id ?? "");
  const [huntId, setHuntId] = useState(hunts[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [startedAt, setStartedAt] = useState(toLocalInputValue(new Date()));
  const [hours, setHours] = useState("1");
  const [minutes, setMinutes] = useState("30");
  const [xpGained, setXpGained] = useState("");
  const [lootTotal, setLootTotal] = useState("");
  const [suppliesTotal, setSuppliesTotal] = useState("");
  const [staminaPercent, setStaminaPercent] = useState("100");
  const [visibility, setVisibility] = useState<"PUBLIC" | "PRIVATE">("PRIVATE");
  const [source, setSource] = useState<"MANUAL" | "IMPORT">("MANUAL");
  const [area, setArea] = useState("");
  const [lootRule, setLootRule] = useState<"ALL" | "VALUABLES" | "IMBUEMENT">("ALL");
  const [notes, setNotes] = useState("");
  const [strategyNotes, setStrategyNotes] = useState("");
  const [pullsStrategy, setPullsStrategy] = useState("");
  const [rotation, setRotation] = useState<string[]>([]);
  const [spellInput, setSpellInput] = useState("");
  const [equipment, setEquipment] = useState<Record<string, string>>({});
  const [imbuements, setImbuements] = useState<ImbuementRow[]>([]);
  const [consumables, setConsumables] = useState<Array<{ key: string; name: string; note: string }>>([]);
  const [eventIds, setEventIds] = useState<string[]>([]);
  const [kills, setKills] = useState<KillRow[]>([]);
  const [loot, setLoot] = useState<LootRow[]>([]);
  const [supplies, setSupplies] = useState<SupplyRow[]>([]);

  const [analyzerInput, setAnalyzerInput] = useState("");
  const [analyzerPreview, setAnalyzerPreview] = useState<AnalyzerPreview | null>(null);
  const [analyzerPending, setAnalyzerPending] = useState(false);
  const [analyzerError, setAnalyzerError] = useState<string | null>(null);
  const [imported, setImported] = useState(false);

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const selectedCharacter = characters.find((character) => character.id === characterId);
  const selectedHunt = hunts.find((hunt) => hunt.id === huntId);
  const durationMinutes = Math.max(0, numeric(hours) * 60 + numeric(minutes));
  const xpValue = numeric(xpGained);
  const lootValue = numeric(lootTotal);
  const suppliesValue = numeric(suppliesTotal);
  const balance = lootValue - suppliesValue;
  const xpPerHour = durationMinutes > 0 ? (xpValue / durationMinutes) * 60 : 0;
  const balancePerHour = durationMinutes > 0 ? (balance / durationMinutes) * 60 : 0;

  const itemByName = useMemo(() => {
    const map = new Map<string, ItemOption>();
    for (const item of items) map.set(item.name.toLowerCase(), item);
    return map;
  }, [items]);

  const vocationSpells = selectedCharacter
    ? SPELL_SUGGESTIONS[(selectedCharacter.vocation as Vocation) ?? "KNIGHT"] ?? []
    : [];

  function patchKill(key: string, patch: Partial<KillRow>) {
    setKills((rows) => rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }
  function patchLoot(key: string, patch: Partial<LootRow>) {
    setLoot((rows) => rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }
  function patchSupply(key: string, patch: Partial<SupplyRow>) {
    setSupplies((rows) => rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function fillLootFromName(key: string, name: string) {
    const match = itemByName.get(name.toLowerCase());
    if (!match) {
      patchLoot(key, { name });
      return;
    }
    patchLoot(key, {
      name,
      unitValue: String(match.marketValue ?? match.npcValue),
      valueType: match.marketValue ? "MARKET" : "NPC",
    });
  }

  function fillSupplyFromName(key: string, name: string) {
    const match = itemByName.get(name.toLowerCase());
    const rows = supplies.map((row) =>
      row.key === key
        ? {
            ...row,
            name,
            totalCost:
              match && numeric(row.quantity) > 0 ? String(Math.round(match.npcValue * numeric(row.quantity))) : row.totalCost,
          }
        : row,
    );
    setSupplies(rows);
  }

  function fillKillFromName(key: string, name: string) {
    const creature = selectedHunt?.creatures.find((entry) => entry.name.toLowerCase() === name.toLowerCase());
    patchKill(key, { name, xpEach: creature ? String(creature.xp) : "" });
  }

  function addHuntCreatures() {
    if (!selectedHunt) return;
    const existing = new Set(kills.map((kill) => kill.name.toLowerCase()));
    const additions = selectedHunt.creatures
      .filter((creature) => !existing.has(creature.name.toLowerCase()))
      .map((creature) => ({
        key: nextKey(),
        name: creature.name,
        quantity: "1",
        xpEach: String(creature.xp),
      }));
    setKills((rows) => [...rows, ...additions]);
  }

  async function runAnalyzer(input: string) {
    if (!input.trim()) {
      setAnalyzerError("Cole o conteúdo do analyzer ou envie um arquivo.");
      return;
    }
    setAnalyzerPending(true);
    setAnalyzerError(null);
    setImported(false);
    try {
      const response = await fetch("/api/analyzer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        result?: AnalyzerPreview;
        error?: string;
      };
      if (!response.ok || !data.result) {
        setAnalyzerError(data.error ?? "Não foi possível interpretar o analyzer.");
        setAnalyzerPending(false);
        return;
      }
      setAnalyzerPreview(data.result);
      setAnalyzerPending(false);
    } catch {
      setAnalyzerError("Falha de conexão ao interpretar o analyzer.");
      setAnalyzerPending(false);
    }
  }

  function applyAnalyzer() {
    if (!analyzerPreview) return;
    const result = analyzerPreview;
    if (result.durationMinutes) {
      setHours(String(Math.floor(result.durationMinutes / 60)));
      setMinutes(String(result.durationMinutes % 60));
    }
    if (result.xpGained !== null) setXpGained(String(Math.round(result.xpGained)));
    if (result.lootTotal !== null) setLootTotal(String(Math.round(result.lootTotal)));
    if (result.suppliesTotal !== null) setSuppliesTotal(String(Math.round(result.suppliesTotal)));

    if (result.huntName) {
      const match = hunts.find((hunt) => result.huntName!.toLowerCase().includes(hunt.name.toLowerCase()));
      if (match) setHuntId(match.id);
    }

    if (result.creatures.length > 0) {
      setKills(
        result.creatures.map((creature) => {
          const fromHunt = selectedHunt?.creatures.find(
            (entry) => entry.name.toLowerCase() === creature.name.toLowerCase(),
          );
          return {
            key: nextKey(),
            name: creature.name,
            quantity: String(creature.quantity),
            xpEach: fromHunt ? String(fromHunt.xp) : "",
          };
        }),
      );
    }

    if (result.items.length > 0) {
      setLoot(
        result.items.map((item) => ({
          key: nextKey(),
          name: item.name,
          quantity: String(item.quantity),
          unitValue: String(item.unitValue || 0),
          valueType:
            item.valueType === "MARKET" ? "MARKET" : item.valueType === "MIXED" ? "MIXED" : "NPC",
        })),
      );
    }

    if (result.supplies.length > 0) {
      setSupplies(
        result.supplies.map((supply) => ({
          key: nextKey(),
          name: supply.name,
          quantity: String(supply.quantity),
          totalCost: String(Math.round(supply.totalCost)),
        })),
      );
    }

    setSource("IMPORT");
    setImported(true);
  }

  function addSpell(spell: string) {
    const cleaned = spell.trim();
    if (!cleaned) return;
    setRotation((current) => (current.includes(cleaned) ? current : [...current, cleaned]));
    setSpellInput("");
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!characterId) return setError("Selecione um personagem.");
    if (!huntId) return setError("Selecione o local da hunt.");
    if (durationMinutes < 1) return setError("Informe uma duração de pelo menos 1 minuto.");

    const payload = {
      characterId,
      huntLocationId: huntId,
      title: title.trim() || null,
      startedAt: new Date(startedAt).toISOString(),
      durationMinutes,
      visibility,
      source,
      xpGained: xpValue,
      lootTotal: lootValue,
      suppliesTotal: suppliesValue,
      staminaPercent: Number(staminaPercent),
      area: area.trim() || null,
      lootRule,
      pullsStrategy: pullsStrategy.trim() || null,
      rotation,
      equipment,
      imbuements: imbuements.map(({ slot, type, tier }) => ({ slot, type, tier })),
      consumables: consumables
        .filter((consumable) => consumable.name.trim())
        .map((consumable) => ({ name: consumable.name.trim(), note: consumable.note.trim() || undefined })),
      notes: notes.trim() || null,
      strategyNotes: strategyNotes.trim() || null,
      eventIds,
      kills: kills
        .filter((kill) => kill.name.trim() && numeric(kill.quantity) > 0)
        .map((kill) => {
          const catalog = selectedHunt?.creatures.find(
            (entry) => entry.name.toLowerCase() === kill.name.toLowerCase(),
          );
          return {
            creatureId: catalog?.id ?? null,
            name: kill.name.trim(),
            quantity: Math.round(numeric(kill.quantity)),
            xpEach: numeric(kill.xpEach) || catalog?.xp || null,
          };
        }),
      items: loot
        .filter((row) => row.name.trim() && numeric(row.quantity) > 0)
        .map((row) => {
          const catalog = itemByName.get(row.name.trim().toLowerCase());
          const unitValue = numeric(row.unitValue);
          return {
            itemId: catalog?.id ?? null,
            name: row.name.trim(),
            quantity: Math.round(numeric(row.quantity)),
            unitValue,
            totalValue: Math.round(unitValue * numeric(row.quantity)),
            valueType: row.valueType,
          };
        }),
      suppliesUsed: supplies
        .filter((row) => row.name.trim() && numeric(row.quantity) > 0)
        .map((row) => {
          const catalog = itemByName.get(row.name.trim().toLowerCase());
          return {
            itemId: catalog?.id ?? null,
            name: row.name.trim(),
            quantity: Math.round(numeric(row.quantity)),
            totalCost: Math.round(numeric(row.totalCost)),
          };
        }),
    };

    setPending(true);
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as {
        id?: string;
        error?: string;
        errors?: Record<string, string>;
      };
      if (!response.ok || !data.id) {
        setError(data.error ?? "Não foi possível salvar a sessão.");
        setFieldErrors(data.errors ?? {});
        setPending(false);
        return;
      }
      router.push(`/dashboard/sessions/${data.id}`);
      router.refresh();
    } catch {
      setError("Falha de conexão ao salvar a sessão.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {/* ── Importador ───────────────────────── */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-ember-400/[0.04] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-ember-400/25 bg-ember-400/10 text-ember-300">
              <Icon name="upload" size={17} />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-ink-100">Importar analyzer</h2>
              <p className="text-[11px] text-ink-400">Texto do jogo ou JSON. O parser nunca inventa números.</p>
            </div>
          </div>
          {imported ? (
            <Badge tone="emerald" icon="check">
              dados aplicados ao formulário
            </Badge>
          ) : (
            <Badge tone="neutral">opcional</Badge>
          )}
        </div>

        <div className="grid gap-4 p-5 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => fileRef.current?.click()}
              >
                <Icon name="file" size={14} />
                Enviar arquivo
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAnalyzerInput(sampleAnalyzer);
                  setAnalyzerPreview(null);
                  setAnalyzerError(null);
                }}
              >
                Usar exemplo
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.json,.log,text/plain,application/json"
                className="hidden"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  const text = await file.text();
                  setAnalyzerInput(text);
                  setAnalyzerPreview(null);
                  await runAnalyzer(text);
                }}
              />
              <span className="ml-auto text-[10px] text-ink-600">pt-BR ou inglês</span>
            </div>
            <Textarea
              className="mt-3 min-h-[180px] font-mono text-[11.5px]"
              placeholder={"Hunt Analyzer\nSession: 01:32h\nXP Gained: 1,248,000\nLoot: 486,300\nSupplies: 132,400\n..."}
              value={analyzerInput}
              onChange={(event) => setAnalyzerInput(event.target.value)}
            />
            <div className="mt-2 flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => runAnalyzer(analyzerInput)}
                disabled={analyzerPending}
              >
                {analyzerPending ? "Interpretando..." : "Interpretar analyzer"}
                {!analyzerPending ? <Icon name="sparkles" size={14} /> : null}
              </Button>
              <span className="text-[10px] text-ink-600">
                Nada é salvo até você revisar e confirmar.
              </span>
            </div>
            {analyzerError ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-crimson-accent">
                <Icon name="alert" size={13} /> {analyzerError}
              </p>
            ) : null}
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-ink-900/50 p-4">
            {!analyzerPreview ? (
              <div className="flex h-full min-h-[180px] flex-col items-center justify-center text-center">
                <Icon name="scroll" size={22} className="text-ink-600" />
                <p className="mt-2 text-xs font-medium text-ink-400">A prévia aparece aqui</p>
                <p className="mt-1 max-w-[220px] text-[11px] leading-relaxed text-ink-600">
                  Duração, XP, loot, supplies, criaturas e itens reconhecidos.
                </p>
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Duração", value: analyzerPreview.durationMinutes ? formatDuration(analyzerPreview.durationMinutes) : "—" },
                    { label: "XP ganho", value: analyzerPreview.xpGained !== null ? formatCompact(analyzerPreview.xpGained) : "—" },
                    { label: "Loot", value: analyzerPreview.lootTotal !== null ? formatGp(analyzerPreview.lootTotal, true) : "—" },
                    {
                      label: "Supplies",
                      value: analyzerPreview.suppliesTotal !== null ? formatGp(analyzerPreview.suppliesTotal, true) : "—",
                    },
                  ].map((entry) => (
                    <div key={entry.label} className="rounded-lg border border-white/[0.05] bg-ink-850/70 px-2.5 py-2">
                      <p className="text-[9px] uppercase tracking-[0.12em] text-ink-500">{entry.label}</p>
                      <p className="mt-0.5 font-display text-sm font-semibold text-ink-100">{entry.value}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 space-y-1 text-[11px] text-ink-400">
                  <p className="flex items-center gap-1.5">
                    <Icon name="swords" size={12} className="text-ink-500" />
                    {analyzerPreview.creatures.length} criaturas · {analyzerPreview.items.length} itens ·{" "}
                    {analyzerPreview.supplies.length} supplies
                  </p>
                  {analyzerPreview.warnings.length > 0 ? (
                    <ul className="mt-2 space-y-1 rounded-lg border border-ember-400/20 bg-ember-400/[0.06] p-2.5 text-[10.5px] leading-relaxed text-ember-200/90">
                      {analyzerPreview.warnings.map((warning) => (
                        <li key={warning} className="flex gap-1.5">
                          <Icon name="alert" size={11} className="mt-0.5 shrink-0" />
                          {warning}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 flex items-center gap-1.5 text-emerald-accent">
                      <Icon name="check" size={12} /> Todos os campos principais reconhecidos.
                    </p>
                  )}
                </div>

                <Button type="button" size="sm" className="mt-3 w-full" onClick={applyAnalyzer}>
                  <Icon name="check" size={14} />
                  Aplicar aos campos
                </Button>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* ── Dados principais ─────────────────── */}
      <Card className="p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
          <Icon name="swords" size={16} className="text-ember-300" />
          Dados da sessão
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Personagem" htmlFor="character" error={fieldErrors.characterId}>
            <Select id="character" value={characterId} onChange={(event) => setCharacterId(event.target.value)} required>
              {characters.length === 0 ? <option value="">Nenhum personagem</option> : null}
              {characters.map((character) => (
                <option key={character.id} value={character.id}>
                  {character.name} · {character.vocation} · Lv {character.level}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Local da hunt" htmlFor="hunt" error={fieldErrors.huntLocationId}>
            {hunts.length === 0 ? (
              <Input
                id="hunt"
                value={huntId}
                onChange={(event) => setHuntId(event.target.value)}
                placeholder="Nome do local da hunt"
                maxLength={80}
                required
              />
            ) : (
              <Select id="hunt" value={huntId} onChange={(event) => setHuntId(event.target.value)} required>
                {hunts.map((hunt) => (
                  <option key={hunt.id} value={hunt.id}>
                    {hunt.name} · {hunt.city}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <Field label="Título (opcional)" htmlFor="title" hint="Ex.: “Teste com crit + leech”">
            <Input
              id="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={80}
              placeholder="Apelido da sessão"
            />
          </Field>

          <Field label="Data e hora" htmlFor="startedAt" error={fieldErrors.startedAt}>
            <Input
              id="startedAt"
              type="datetime-local"
              value={startedAt}
              onChange={(event) => setStartedAt(event.target.value)}
              required
            />
          </Field>

          <Field label="Duração" hint={durationMinutes > 0 ? formatDuration(durationMinutes) : "Informe horas e minutos"}>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Input
                  type="number"
                  min={0}
                  max={48}
                  value={hours}
                  onChange={(event) => setHours(event.target.value)}
                  className="pr-7"
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-ink-500">h</span>
              </div>
              <div className="relative flex-1">
                <Input
                  type="number"
                  min={0}
                  max={59}
                  value={minutes}
                  onChange={(event) => setMinutes(event.target.value)}
                  className="pr-8"
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-ink-500">min</span>
              </div>
            </div>
          </Field>

          <Field label="Stamina" htmlFor="stamina">
            <Select id="stamina" value={staminaPercent} onChange={(event) => setStaminaPercent(event.target.value)}>
              {STAMINA_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="XP ganho" htmlFor="xpGained" error={fieldErrors.xpGained}>
            <Input
              id="xpGained"
              inputMode="numeric"
              placeholder="Ex.: 1248000"
              value={xpGained}
              onChange={(event) => setXpGained(event.target.value)}
              required
            />
          </Field>
          <Field label="Loot total (gp)" htmlFor="lootTotal" error={fieldErrors.lootTotal}>
            <Input
              id="lootTotal"
              inputMode="numeric"
              placeholder="Ex.: 486300"
              value={lootTotal}
              onChange={(event) => setLootTotal(event.target.value)}
              required
            />
          </Field>
          <Field label="Supplies totais (gp)" htmlFor="suppliesTotal" error={fieldErrors.suppliesTotal}>
            <Input
              id="suppliesTotal"
              inputMode="numeric"
              placeholder="Ex.: 132400"
              value={suppliesTotal}
              onChange={(event) => setSuppliesTotal(event.target.value)}
              required
            />
          </Field>
          <Field label="Área / andar (opcional)" htmlFor="area">
            <Input
              id="area"
              value={area}
              onChange={(event) => setArea(event.target.value)}
              placeholder={selectedHunt?.name}
              maxLength={80}
            />
          </Field>
        </div>

        <div className="mt-4 grid gap-3 rounded-xl border border-white/[0.06] bg-ink-900/50 p-3 sm:grid-cols-4">
          <div>
            <p className="text-[9px] uppercase tracking-[0.14em] text-ink-500">XP/h calculado</p>
            <p className="font-display text-lg font-semibold text-ember-300">{formatCompact(xpPerHour)}</p>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-[0.14em] text-ink-500">Loot/h</p>
            <p className="font-display text-lg font-semibold text-ink-100">
              {formatGp(durationMinutes > 0 ? (lootValue / durationMinutes) * 60 : 0, true)}
            </p>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-[0.14em] text-ink-500">Supplies/h</p>
            <p className="font-display text-lg font-semibold text-ink-200">
              {formatGp(durationMinutes > 0 ? (suppliesValue / durationMinutes) * 60 : 0, true)}
            </p>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-[0.14em] text-ink-500">Lucro/h</p>
            <p className={cn("font-display text-lg font-semibold", balancePerHour >= 0 ? "text-emerald-accent" : "text-crimson-accent")}>
              {formatGp(balancePerHour, true)}
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Visibilidade">
            <div className="grid grid-cols-2 gap-2">
              {(["PRIVATE", "PUBLIC"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setVisibility(option)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 text-xs font-medium transition-colors",
                    visibility === option
                      ? "border-ember-400/40 bg-ember-400/10 text-ember-200"
                      : "border-white/10 bg-ink-900/60 text-ink-400 hover:text-ink-200",
                  )}
                >
                  <Icon name={option === "PUBLIC" ? "globe" : "lock"} size={13} />
                  {option === "PUBLIC" ? "Pública" : "Privada"}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Origem dos dados">
            <div className="grid grid-cols-2 gap-2">
              {(["MANUAL", "IMPORT"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSource(option)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 text-xs font-medium transition-colors",
                    source === option
                      ? "border-ember-400/40 bg-ember-400/10 text-ember-200"
                      : "border-white/10 bg-ink-900/60 text-ink-400 hover:text-ink-200",
                  )}
                >
                  <Icon name={option === "IMPORT" ? "upload" : "pencil"} size={13} />
                  {option === "IMPORT" ? "Importado" : "Manual"}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Regra de loot" htmlFor="lootRule">
            <Select id="lootRule" value={lootRule} onChange={(event) => setLootRule(event.target.value as typeof lootRule)}>
              {LOOT_RULES.map((rule) => (
                <option key={rule} value={rule}>
                  {rule === "ALL" ? "Pegando tudo" : rule === "VALUABLES" ? "Apenas valiosos" : "Itens de imbuement"}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      {/* ── Setup ────────────────────────────── */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
            <Icon name="shield" size={16} className="text-ember-300" />
            Set, imbuements e rotação
          </h2>
          <span className="text-[10px] text-ink-600">o que o analyzer não conta</span>
        </div>

        <div className="mt-4">
          <p className="hl-label">Equipamento</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {EQUIPMENT_SLOTS.map((slot) => (
              <div key={slot.id}>
                <Input
                  value={equipment[slot.id] ?? ""}
                  onChange={(event) =>
                    setEquipment((current) => ({ ...current, [slot.id]: event.target.value }))
                  }
                  placeholder={slot.label}
                  maxLength={80}
                  aria-label={slot.label}
                />
                <p className="mt-1 text-[9px] uppercase tracking-[0.1em] text-ink-600">{slot.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between">
            <p className="hl-label">Imbuements</p>
            <button
              type="button"
              onClick={() =>
                setImbuements((rows) => [
                  ...rows,
                  { key: nextKey(), slot: "weapon", type: "critical", tier: "POWERFUL" },
                ])
              }
              className="text-[11px] font-medium text-ember-300 hover:text-ember-200"
            >
              + adicionar imbuement
            </button>
          </div>
          {imbuements.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/10 px-3 py-2.5 text-[11px] text-ink-500">
              Nenhum imbuement. Sessões sem imbuements são ótimas bases de comparação.
            </p>
          ) : (
            <div className="space-y-2">
              {imbuements.map((row) => (
                <div key={row.key} className="grid gap-2 sm:grid-cols-[1fr_1.3fr_1fr_auto]">
                  <Select
                    value={row.slot}
                    onChange={(event) =>
                      setImbuements((rows) => rows.map((entry) => (entry.key === row.key ? { ...entry, slot: event.target.value } : entry)))
                    }
                    aria-label="Slot do imbuement"
                  >
                    {EQUIPMENT_SLOTS.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.label}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={row.type}
                    onChange={(event) =>
                      setImbuements((rows) =>
                        rows.map((entry) =>
                          entry.key === row.key ? { ...entry, type: event.target.value as ImbuementType } : entry,
                        ),
                      )
                    }
                    aria-label="Tipo do imbuement"
                  >
                    {IMBUEMENT_TYPES.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.label}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={row.tier}
                    onChange={(event) =>
                      setImbuements((rows) =>
                        rows.map((entry) =>
                          entry.key === row.key ? { ...entry, tier: event.target.value as ImbuementTier } : entry,
                        ),
                      )
                    }
                    aria-label="Tier do imbuement"
                  >
                    {IMBUEMENT_TIERS.map((tier) => (
                      <option key={tier} value={tier}>
                        {tier.charAt(0) + tier.slice(1).toLowerCase()}
                      </option>
                    ))}
                  </Select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setImbuements((rows) => rows.filter((entry) => entry.key !== row.key))}
                    aria-label="Remover imbuement"
                  >
                    <Icon name="trash" size={14} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5">
          <p className="hl-label">Rotação de spells</p>
          <div className="flex flex-wrap items-center gap-1.5">
            {rotation.map((spell, index) => (
              <span
                key={`${spell}-${index}`}
                className="inline-flex items-center gap-1 rounded-md border border-arcane-accent/25 bg-arcane-accent/[0.08] px-2 py-1 font-mono text-[11px] text-arcane-accent"
              >
                {index + 1}. {spell}
                <button
                  type="button"
                  onClick={() => setRotation((current) => current.filter((entry) => entry !== spell))}
                  aria-label={`Remover ${spell}`}
                  className="text-arcane-accent/60 hover:text-arcane-accent"
                >
                  <Icon name="close" size={11} />
                </button>
              </span>
            ))}
            <div className="flex min-w-[190px] flex-1 items-center gap-2">
              <Input
                list="spell-suggestions"
                value={spellInput}
                onChange={(event) => setSpellInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addSpell(spellInput);
                  }
                }}
                placeholder="exori mas, utito tempo..."
                className="h-9 text-xs"
              />
              <Button type="button" variant="secondary" size="sm" onClick={() => addSpell(spellInput)}>
                <Icon name="plus" size={13} />
              </Button>
            </div>
          </div>
          <datalist id="spell-suggestions">
            {vocationSpells.map((spell) => (
              <option key={spell} value={spell} />
            ))}
          </datalist>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between">
            <p className="hl-label">Consumíveis e rings</p>
            <button
              type="button"
              onClick={() => setConsumables((rows) => [...rows, { key: nextKey(), name: "", note: "" }])}
              className="text-[11px] font-medium text-ember-300 hover:text-ember-200"
            >
              + adicionar
            </button>
          </div>
          {consumables.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/10 px-3 py-2.5 text-[11px] text-ink-500">
              Ring of Healing, Life Ring, food especial... registre o que sustenta a sessão.
            </p>
          ) : (
            <div className="space-y-2">
              {consumables.map((row) => (
                <div key={row.key} className="grid gap-2 sm:grid-cols-[1.2fr_1.4fr_auto]">
                  <Input
                    list="consumable-suggestions"
                    value={row.name}
                    onChange={(event) =>
                      setConsumables((rows) => rows.map((entry) => (entry.key === row.key ? { ...entry, name: event.target.value } : entry)))
                    }
                    placeholder="Item"
                  />
                  <Input
                    value={row.note}
                    onChange={(event) =>
                      setConsumables((rows) => rows.map((entry) => (entry.key === row.key ? { ...entry, note: event.target.value } : entry)))
                    }
                    placeholder="Observação (opcional)"
                    maxLength={80}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setConsumables((rows) => rows.filter((entry) => entry.key !== row.key))}
                    aria-label="Remover consumível"
                  >
                    <Icon name="trash" size={14} />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <datalist id="consumable-suggestions">
            {CONSUMABLE_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </div>

        <Field label="Estratégia de pulls" className="mt-5" hint="Quantas criaturas por pull, onde recuar, o que evitar.">
          <Textarea
            value={pullsStrategy}
            onChange={(event) => setPullsStrategy(event.target.value)}
            placeholder="Puxando 2–3 criaturas por vez, recuando para o corredor quando o utito está pronto..."
            maxLength={600}
          />
        </Field>
      </Card>

      {/* ── Detalhes opcionais ───────────────── */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
            <Icon name="layers" size={16} className="text-ember-300" />
            Detalhamento (opcional)
          </h2>
          <span className="text-[10px] text-ink-600">quanto mais detalhe, melhor a análise</span>
        </div>

        {/* Kills */}
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <p className="hl-label">Criaturas abatidas</p>
            <div className="flex items-center gap-3">
              <button type="button" onClick={addHuntCreatures} className="text-[11px] text-ink-400 hover:text-ink-200">
                usar criaturas do local
              </button>
              <button
                type="button"
                onClick={() => setKills((rows) => [...rows, { key: nextKey(), name: "", quantity: "1", xpEach: "" }])}
                className="text-[11px] font-medium text-ember-300 hover:text-ember-200"
              >
                + linha
              </button>
            </div>
          </div>
          {kills.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/10 px-3 py-2.5 text-[11px] text-ink-500">
              Sem criaturas detalhadas. O total de kills será omitido.
            </p>
          ) : (
            <div className="space-y-2">
              {kills.map((row) => (
                <div key={row.key} className="grid gap-2 sm:grid-cols-[1.6fr_0.7fr_0.7fr_auto]">
                  <Input
                    list="creature-suggestions"
                    value={row.name}
                    onChange={(event) => fillKillFromName(row.key, event.target.value)}
                    placeholder="Criatura"
                  />
                  <Input
                    type="number"
                    min={1}
                    value={row.quantity}
                    onChange={(event) => patchKill(row.key, { quantity: event.target.value })}
                    placeholder="Qtd."
                    aria-label="Quantidade"
                  />
                  <Input
                    type="number"
                    min={0}
                    value={row.xpEach}
                    onChange={(event) => patchKill(row.key, { xpEach: event.target.value })}
                    placeholder="XP cada"
                    aria-label="XP por criatura"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setKills((rows) => rows.filter((entry) => entry.key !== row.key))}
                    aria-label="Remover criatura"
                  >
                    <Icon name="trash" size={14} />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <datalist id="creature-suggestions">
            {(selectedHunt?.creatures.length ? selectedHunt.creatures : []).map((creature) => (
              <option key={creature.id} value={creature.name} />
            ))}
          </datalist>
        </div>

        {/* Loot */}
        <div className="mt-5">
          <div className="flex items-center justify-between">
            <p className="hl-label">Itens de loot</p>
            <button
              type="button"
              onClick={() => setLoot((rows) => [...rows, { key: nextKey(), name: "", quantity: "1", unitValue: "", valueType: "NPC" }])}
              className="text-[11px] font-medium text-ember-300 hover:text-ember-200"
            >
              + linha
            </button>
          </div>
          {loot.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/10 px-3 py-2.5 text-[11px] text-ink-500">
              Sem itens detalhados — o loot total continua valendo.
            </p>
          ) : (
            <div className="space-y-2">
              {loot.map((row) => (
                <div key={row.key} className="grid gap-2 sm:grid-cols-[1.6fr_0.6fr_0.8fr_0.9fr_auto]">
                  <Input
                    list="item-suggestions"
                    value={row.name}
                    onChange={(event) => fillLootFromName(row.key, event.target.value)}
                    placeholder="Item"
                  />
                  <Input
                    type="number"
                    min={1}
                    value={row.quantity}
                    onChange={(event) => patchLoot(row.key, { quantity: event.target.value })}
                    aria-label="Quantidade"
                  />
                  <Input
                    type="number"
                    min={0}
                    value={row.unitValue}
                    onChange={(event) => patchLoot(row.key, { unitValue: event.target.value })}
                    placeholder="Valor un."
                    aria-label="Valor unitário"
                  />
                  <Select
                    value={row.valueType}
                    onChange={(event) => patchLoot(row.key, { valueType: event.target.value as LootRow["valueType"] })}
                    aria-label="Tipo de valor"
                  >
                    <option value="NPC">NPC</option>
                    <option value="MARKET">Market</option>
                    <option value="MIXED">Misto</option>
                  </Select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setLoot((rows) => rows.filter((entry) => entry.key !== row.key))}
                    aria-label="Remover item"
                  >
                    <Icon name="trash" size={14} />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <datalist id="item-suggestions">
            {items.slice(0, 200).map((item) => (
              <option key={item.id} value={item.name} />
            ))}
          </datalist>
        </div>

        {/* Supplies */}
        <div className="mt-5">
          <div className="flex items-center justify-between">
            <p className="hl-label">Supplies usados</p>
            <button
              type="button"
              onClick={() => setSupplies((rows) => [...rows, { key: nextKey(), name: "", quantity: "1", totalCost: "" }])}
              className="text-[11px] font-medium text-ember-300 hover:text-ember-200"
            >
              + linha
            </button>
          </div>
          {supplies.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/10 px-3 py-2.5 text-[11px] text-ink-500">
              Sem supplies detalhados — o total de supplies continua valendo.
            </p>
          ) : (
            <div className="space-y-2">
              {supplies.map((row) => (
                <div key={row.key} className="grid gap-2 sm:grid-cols-[1.6fr_0.7fr_0.9fr_auto]">
                  <Input
                    list="item-suggestions"
                    value={row.name}
                    onChange={(event) => fillSupplyFromName(row.key, event.target.value)}
                    placeholder="Potion, runa, ring..."
                  />
                  <Input
                    type="number"
                    min={1}
                    value={row.quantity}
                    onChange={(event) => {
                      const quantity = event.target.value;
                      const match = itemByName.get(row.name.trim().toLowerCase());
                      patchSupply(row.key, {
                        quantity,
                        totalCost: match ? String(Math.round(match.npcValue * numeric(quantity))) : row.totalCost,
                      });
                    }}
                    aria-label="Quantidade"
                  />
                  <Input
                    type="number"
                    min={0}
                    value={row.totalCost}
                    onChange={(event) => patchSupply(row.key, { totalCost: event.target.value })}
                    placeholder="Custo total"
                    aria-label="Custo total"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setSupplies((rows) => rows.filter((entry) => entry.key !== row.key))}
                    aria-label="Remover supply"
                  >
                    <Icon name="trash" size={14} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* ── Notas + eventos ──────────────────── */}
      <Card className="p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-100">
          <Icon name="scroll" size={16} className="text-ember-300" />
          Contexto e eventos
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Notas da sessão" hint="O que aconteceu? Mortes, interrupções, drops fora do comum.">
            <Textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Sessão limpa, sem mortes. Uptime alto e poucas pausas."
              maxLength={3000}
            />
          </Field>
          <Field label="Aprendizados / estratégia" hint="O que você tentou e o que funcionou.">
            <Textarea
              value={strategyNotes}
              onChange={(event) => setStrategyNotes(event.target.value)}
              placeholder="Com mana leech, mantive utito e exori mas em quase todos os packs."
              maxLength={3000}
            />
          </Field>
        </div>

        <div className="mt-4">
          <p className="hl-label">Eventos do jogo</p>
          {events.length === 0 ? (
            <p className="text-[11px] text-ink-500">Nenhum evento cadastrado.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {events.map((gameEvent) => {
                const checked = eventIds.includes(gameEvent.id);
                return (
                  <button
                    key={gameEvent.id}
                    type="button"
                    onClick={() =>
                      setEventIds((current) =>
                        checked ? current.filter((id) => id !== gameEvent.id) : [...current, gameEvent.id],
                      )
                    }
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors",
                      checked
                        ? "border-arcane-accent/40 bg-arcane-accent/10 text-arcane-accent"
                        : "border-white/10 bg-ink-900/60 text-ink-400 hover:text-ink-200",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-3.5 w-3.5 items-center justify-center rounded border",
                        checked ? "border-arcane-accent/60 bg-arcane-accent/20" : "border-white/20",
                      )}
                    >
                      {checked ? <Icon name="check" size={10} /> : null}
                    </span>
                    {gameEvent.name}
                  </button>
                );
              })}
            </div>
          )}
          <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink-600">
            <Icon name="info" size={11} className="mt-0.5 shrink-0" />
            Sessões de evento são separadas das médias normais do catálogo público.
          </p>
        </div>
      </Card>

      {error ? (
        <div className="flex items-start gap-2 rounded-xl border border-crimson-accent/25 bg-crimson-accent/[0.08] px-4 py-3 text-sm text-crimson-accent">
          <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
          <div>
            <p>{error}</p>
            {Object.keys(fieldErrors).length > 0 ? (
              <ul className="mt-1 list-inside list-disc text-[11px]">
                {Object.entries(fieldErrors).map(([field, message]) => (
                  <li key={field}>{message}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="sticky bottom-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-ink-900/95 px-4 py-3 shadow-2xl backdrop-blur lg:bottom-4">
        <div className="text-[11px] text-ink-500">
          <span className="font-semibold text-ink-200">{formatCompact(xpPerHour)} xp/h</span> ·{" "}
          <span className={balancePerHour >= 0 ? "text-emerald-accent" : "text-crimson-accent"}>
            {formatGp(balancePerHour, true)}/h
          </span>{" "}
          · {formatDuration(durationMinutes)}
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/sessions")}>
            Cancelar
          </Button>
          <Button type="submit" size="md" disabled={pending}>
            {pending ? "Salvando..." : "Salvar sessão"}
            {!pending ? <Icon name="check" size={15} /> : null}
          </Button>
        </div>
      </div>
    </form>
  );
}
