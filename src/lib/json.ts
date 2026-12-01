import type { EquipmentSlot, ImbuementTier, ImbuementType, LootValueType } from "./domain";

export interface Equipment {
  weapon?: string;
  helmet?: string;
  armor?: string;
  legs?: string;
  boots?: string;
  shield?: string;
  amulet?: string;
  ring?: string;
}

export type EquipmentMap = Partial<Record<EquipmentSlot, string>>;

export interface Imbuement {
  slot: EquipmentSlot;
  type: ImbuementType;
  tier: ImbuementTier;
}

export interface Consumable {
  name: string;
  note?: string;
}

export interface SessionMetrics {
  xpPerHour: number;
  lootPerHour: number;
  suppliesPerHour: number;
  balancePerHour: number;
  balance: number;
}

export interface SessionSetup {
  equipment: EquipmentMap;
  imbuements: Imbuement[];
  rotation: string[];
  consumables: Consumable[];
}

export const EMPTY_SETUP: SessionSetup = {
  equipment: {},
  imbuements: [],
  rotation: [],
  consumables: [],
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function parseJsonField<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return (parsed ?? fallback) as T;
  } catch {
    return fallback;
  }
}

export function equipmentFromJson(raw: string | null | undefined): EquipmentMap {
  const parsed = parseJsonField<unknown>(raw, {});
  if (!isObject(parsed)) return {};
  const output: EquipmentMap = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value === "string" && value.trim()) {
      output[key as EquipmentSlot] = value.trim();
    }
  }
  return output;
}

export function imbuementsFromJson(raw: string | null | undefined): Imbuement[] {
  const parsed = parseJsonField<unknown>(raw, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((entry): entry is Imbuement => {
    if (!isObject(entry)) return false;
    return typeof entry.slot === "string" && typeof entry.type === "string" && typeof entry.tier === "string";
  });
}

export function rotationFromJson(raw: string | null | undefined): string[] {
  const parsed = parseJsonField<unknown>(raw, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0);
}

export function consumablesFromJson(raw: string | null | undefined): Consumable[] {
  const parsed = parseJsonField<unknown>(raw, []);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((entry): Consumable | null => {
      if (typeof entry === "string") return { name: entry };
      if (isObject(entry) && typeof entry.name === "string") {
        return { name: entry.name, note: typeof entry.note === "string" ? entry.note : undefined };
      }
      return null;
    })
    .filter((entry): entry is Consumable => entry !== null);
}

export function valueTypeLabel(value: LootValueType): string {
  return value === "MARKET" ? "Market" : value === "MIXED" ? "Misto" : "NPC";
}
