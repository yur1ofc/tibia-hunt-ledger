"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Field,
  Input,
  Select,
  VocationBadge,
  AccountBadge,
} from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { TIBIA_WORLDS, VOCATIONS, WORLD_PVP_TYPE_META, WORLD_REGION_META, type AccountType, type Vocation } from "@/lib/domain";
import { formatCompact, formatInt } from "@/lib/format";

export interface CharacterRecord {
  id: string;
  name: string;
  vocation: string;
  level: number;
  melee: number;
  distance: number;
  magicLevel: number;
  shielding: number;
  promoted: boolean;
  accountType: string;
  world: string | null;
  sessionCount: number;
  avgXpPerHour: number;
  totalHours: number;
  lastSessionAt: string | null;
}

interface FormState {
  name: string;
  vocation: Vocation;
  level: string;
  melee: string;
  distance: string;
  magicLevel: string;
  shielding: string;
  promoted: boolean;
  accountType: AccountType;
  world: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  vocation: "KNIGHT",
  level: "1",
  melee: "10",
  distance: "10",
  magicLevel: "0",
  shielding: "10",
  promoted: false,
  accountType: "PREMIUM",
  world: "",
};

function toForm(character: CharacterRecord): FormState {
  return {
    name: character.name,
    vocation: (VOCATIONS as readonly string[]).includes(character.vocation)
      ? (character.vocation as Vocation)
      : "KNIGHT",
    level: String(character.level),
    melee: String(character.melee),
    distance: String(character.distance),
    magicLevel: String(character.magicLevel),
    shielding: String(character.shielding),
    promoted: character.promoted,
    accountType: character.accountType === "FREE" ? "FREE" : "PREMIUM",
    world: character.world ?? "",
  };
}

export function CharacterManager({ characters }: { characters: CharacterRecord[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function openCreate() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setCreating(true);
    setError(null);
    setFieldErrors({});
  }

  function openEdit(character: CharacterRecord) {
    setForm(toForm(character));
    setEditingId(character.id);
    setCreating(false);
    setError(null);
    setFieldErrors({});
  }

  function close() {
    setCreating(false);
    setEditingId(null);
    setError(null);
    setFieldErrors({});
  }

  function patch(patchValue: Partial<FormState>) {
    setForm((current) => ({ ...current, ...patchValue }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setFieldErrors({});

    const payload = {
      name: form.name.trim(),
      vocation: form.vocation,
      level: Number(form.level),
      melee: Number(form.melee),
      distance: Number(form.distance),
      magicLevel: Number(form.magicLevel),
      shielding: Number(form.shielding),
      promoted: form.promoted,
      accountType: form.accountType,
      world: form.world.trim() || null,
    };

    const endpoint = editingId ? `/api/characters/${editingId}` : "/api/characters";
    const method = editingId ? "PATCH" : "POST";

    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        errors?: Record<string, string>;
      };
      if (!response.ok) {
        setError(data.error ?? "Não foi possível salvar o personagem.");
        setFieldErrors(data.errors ?? {});
        setPending(false);
        return;
      }
      close();
      setPending(false);
      router.refresh();
    } catch {
      setError("Falha de conexão.");
      setPending(false);
    }
  }

  async function remove(character: CharacterRecord) {
    if (!window.confirm(`Remover ${character.name}? Sessões registradas impedem a remoção.`)) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/characters/${character.id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Não foi possível remover o personagem.");
        setPending(false);
        return;
      }
      setPending(false);
      router.refresh();
    } catch {
      setError("Falha de conexão.");
      setPending(false);
    }
  }

  const showForm = creating || editingId !== null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-ink-400">
          {characters.length} {characters.length === 1 ? "personagem" : "personagens"} · snapshot salvo em cada
          sessão
        </p>
        <Button type="button" onClick={openCreate} size="sm">
          <Icon name="plus" size={14} />
          Novo personagem
        </Button>
      </div>

      {showForm ? (
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink-100">
              {editingId ? "Editar personagem" : "Novo personagem"}
            </h2>
            <button type="button" onClick={close} className="text-ink-500 hover:text-ink-200" aria-label="Fechar">
              <Icon name="close" size={16} />
            </button>
          </div>

          <form onSubmit={save} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Nome" htmlFor="name" error={fieldErrors.name}>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(event) => patch({ name: event.target.value })}
                  placeholder="Nome do personagem"
                  required
                  maxLength={40}
                />
              </Field>
              <Field label="Vocação" htmlFor="vocation">
                <Select
                  id="vocation"
                  value={form.vocation}
                  onChange={(event) => patch({ vocation: event.target.value as Vocation })}
                >
                  {VOCATIONS.map((vocation) => (
                    <option key={vocation} value={vocation}>
                      {vocation.charAt(0) + vocation.slice(1).toLowerCase()}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Level" htmlFor="level" error={fieldErrors.level}>
                <Input
                  id="level"
                  type="number"
                  min={1}
                  max={3000}
                  value={form.level}
                  onChange={(event) => patch({ level: event.target.value })}
                  required
                />
              </Field>
              <Field label="Mundo" htmlFor="world" hint="Obrigatório" error={fieldErrors.world}>
                <Input
                  id="world"
                  list="tibia-worlds"
                  value={form.world}
                  onChange={(event) => patch({ world: event.target.value })}
                  placeholder="Antica"
                  maxLength={40}
                  required
                />
                <datalist id="tibia-worlds">
                  {TIBIA_WORLDS.map((world) => (
                    <option key={world.name} value={world.name}>
                      {world.name} — {WORLD_PVP_TYPE_META[world.pvpType]} · {WORLD_REGION_META[world.region]}
                    </option>
                  ))}
                </datalist>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                [
                  ["melee", "Melee"],
                  ["distance", "Distance"],
                  ["magicLevel", "Magic Level"],
                  ["shielding", "Shielding"],
                ] as const
              ).map(([key, label]) => (
                <Field key={key} label={label} htmlFor={key}>
                  <Input
                    id={key}
                    type="number"
                    min={0}
                    max={200}
                    value={form[key]}
                    onChange={(event) => patch({ [key]: event.target.value })}
                  />
                </Field>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <Field label="Tipo de conta" className="min-w-[160px]">
                <Select
                  value={form.accountType}
                  onChange={(event) => patch({ accountType: event.target.value as AccountType })}
                  aria-label="Tipo de conta"
                >
                  <option value="PREMIUM">Premium (PACC)</option>
                  <option value="FREE">Free (FACC)</option>
                </Select>
              </Field>
              <div className="pt-5">
                <Checkbox
                  label="Personagem promovido"
                  checked={form.promoted}
                  onChange={(checked) => patch({ promoted: checked })}
                />
              </div>
            </div>

            {error ? (
              <div className="flex items-start gap-2 rounded-lg border border-crimson-accent/25 bg-crimson-accent/[0.08] px-3 py-2.5 text-xs text-crimson-accent">
                <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
                <div>
                  <p>{error}</p>
                  {Object.entries(fieldErrors).map(([field, message]) => (
                    <p key={field} className="mt-0.5 text-[11px]">
                      {message}
                    </p>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex items-center gap-2">
              <Button type="submit" size="sm" disabled={pending}>
                {pending ? "Salvando..." : editingId ? "Salvar alterações" : "Criar personagem"}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={close}>
                Cancelar
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {!showForm && error ? (
        <div className="flex items-start gap-2 rounded-lg border border-crimson-accent/25 bg-crimson-accent/[0.08] px-3 py-2.5 text-xs text-crimson-accent">
          <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {characters.map((character) => (
          <Card key={character.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink-100">{character.name}</h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <VocationBadge vocation={character.vocation as Vocation} />
                  <AccountBadge accountType={character.accountType as AccountType} />
                  {character.promoted ? <Badge tone="gold">promovido</Badge> : null}
                  {character.world ? <Badge tone="neutral">{character.world}</Badge> : null}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => openEdit(character)}
                  aria-label={`Editar ${character.name}`}
                >
                  <Icon name="pencil" size={15} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(character)}
                  aria-label={`Remover ${character.name}`}
                >
                  <Icon name="trash" size={15} />
                </Button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2">
              {[
                { label: "Level", value: formatInt(character.level) },
                { label: "Melee", value: formatInt(character.melee) },
                { label: "Distance", value: formatInt(character.distance) },
                { label: "ML", value: formatInt(character.magicLevel) },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-white/[0.05] bg-ink-900/50 px-2 py-1.5 text-center">
                  <p className="text-[9px] uppercase tracking-[0.1em] text-ink-500">{stat.label}</p>
                  <p className="font-display text-sm font-semibold text-ink-100">{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/[0.05] pt-3 text-[11px]">
              <span className="text-ink-500">
                {character.sessionCount} sessões · {formatInt(character.totalHours)}h
              </span>
              <span className="text-ember-300">{formatCompact(character.avgXpPerHour)} xp/h médio</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
