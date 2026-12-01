import type { LootValueType } from "./domain";

/**
 * Parser tolerante para os analyzers do Tibia.
 *
 * Aceita:
 *  - JSON estruturado (Hunt / XP / Loot / Supply analyzers, campos em camelCase,
 *    snake_case ou rótulos em português/inglês)
 *  - Texto copiado do cliente (blocos "Hunt Analyzer", "Loot", "Supplies used"...)
 *
 * O parser nunca inventa valores: campos não encontrados voltam como null e o
 * usuário confirma/edita antes de salvar.
 */

export interface ParsedCreature {
  name: string;
  quantity: number;
  xpEach?: number;
}

export interface ParsedItem {
  name: string;
  quantity: number;
  unitValue: number;
  totalValue: number;
  valueType: LootValueType;
}

export interface ParsedSupply {
  name: string;
  quantity: number;
  totalCost: number;
}

export interface ParsedAnalyzerData {
  sourceKind: "JSON" | "TEXT";
  huntName: string | null;
  durationMinutes: number | null;
  xpGained: number | null;
  lootTotal: number | null;
  suppliesTotal: number | null;
  reportedXpPerHour: number | null;
  creatures: ParsedCreature[];
  items: ParsedItem[];
  supplies: ParsedSupply[];
  sections: string[];
  warnings: string[];
}

function createEmptyResult(sourceKind: "JSON" | "TEXT" = "TEXT"): ParsedAnalyzerData {
  return {
    sourceKind,
    huntName: null,
    durationMinutes: null,
    xpGained: null,
    lootTotal: null,
    suppliesTotal: null,
    reportedXpPerHour: null,
    creatures: [],
    items: [],
    supplies: [],
    sections: [],
    warnings: [],
  };
}

// ─────────────────────────────────────────────
// Normalização
// ─────────────────────────────────────────────

function normalizeLabel(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function compact(value: string): string {
  return normalizeLabel(value).replace(/\s+/g, "");
}

const SUFFIX_CLEANUP = /\b(gp|gold|golds|xp|exp|experience|level|lvl|kills?|qty|quantity|total|each|unit)\b/gi;

/** Converte "1.234.567", "1,234,567", "1.2kk", "320k" e "1,5 mi" em número. */
export function parseAmount(raw: unknown): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== "string") return null;

  let text = raw
    .replace(/\u00a0/g, " ")
    .replace(SUFFIX_CLEANUP, " ")
    .replace(/[^\d.,+\-\skKmMiIbB]/g, "")
    .trim()
    .toLowerCase();

  if (!text) return null;

  const negative = text.startsWith("-");
  text = text.replace(/^[+\-]\s*/, "");

  let multiplier = 1;
  const suffix = text.match(/(kkk|kk|k|mi|bi|m|b)\s*$/);
  if (suffix) {
    const token = suffix[1];
    if (token === "kkk" || token === "bi" || token === "b") multiplier = 1_000_000_000;
    else if (token === "kk" || token === "mi" || token === "m") multiplier = 1_000_000;
    else multiplier = 1_000;
    text = text.slice(0, suffix.index).trim();
  }

  text = text.replace(/\s/g, "");
  if (!text) return null;

  const lastComma = text.lastIndexOf(",");
  const lastDot = text.lastIndexOf(".");

  if (lastComma >= 0 && lastDot >= 0) {
    // O separador que aparece por último é o decimal.
    if (lastComma > lastDot) {
      text = text.replace(/\./g, "").replace(",", ".");
    } else {
      text = text.replace(/,/g, "");
    }
  } else if (lastComma >= 0) {
    const groups = text.split(",");
    const decimalPart = groups[groups.length - 1];
    // Analyzers usam valores inteiros: 3 dígitos após o separador = milhar.
    if (groups.length > 2 || (groups.length === 2 && decimalPart.length === 3)) {
      text = text.replace(/,/g, "");
    } else {
      text = text.replace(",", ".");
    }
  } else if (lastDot >= 0) {
    const groups = text.split(".");
    const decimalPart = groups[groups.length - 1];
    if (groups.length > 2 || (groups.length === 2 && decimalPart.length === 3)) {
      text = text.replace(/\./g, "");
    }
  }

  const parsed = Number(text);
  if (!Number.isFinite(parsed)) return null;
  const result = parsed * multiplier * (negative ? -1 : 1);
  return Number.isFinite(result) ? result : null;
}

/** "01:23:45" → 84, "1h 23min" → 83, "83" → 83. */
export function parseDurationMinutes(raw: unknown): number | null {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw <= 0) return null;
    // Números muito altos normalmente são segundos.
    return Math.max(1, Math.round(raw > 1440 ? raw / 60 : raw));
  }
  if (typeof raw !== "string") return null;

  const text = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

  const clock = text.match(/(\d{1,3})\s*:\s*(\d{1,2})(?:\s*:\s*(\d{1,2}))?/);
  if (clock) {
    const hours = Number(clock[1]);
    const minutes = Number(clock[2]);
    const seconds = clock[3] ? Number(clock[3]) : 0;
    if (minutes < 60) return Math.max(1, Math.round(hours * 60 + minutes + seconds / 60));
  }

  const hoursMatch = text.match(/(\d+)\s*h(?:ou?r?s?|rs?)?\s*(?:(\d+)\s*(?:m|min|mins|minutos?)?)?/);
  if (hoursMatch) {
    const hours = Number(hoursMatch[1]);
    const minutes = hoursMatch[2] ? Number(hoursMatch[2]) : 0;
    if (hours > 0) return Math.max(1, Math.round(hours * 60 + minutes));
  }

  const minutesMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:min|mins|minutos?|minutes?)/);
  if (minutesMatch) {
    const minutes = parseAmount(minutesMatch[1]);
    if (minutes !== null && minutes > 0) return Math.max(1, Math.round(minutes));
  }

  const numeric = parseAmount(text);
  if (numeric === null || numeric <= 0) return null;
  return Math.max(1, Math.round(numeric > 1440 ? numeric / 60 : numeric));
}

// ─────────────────────────────────────────────
// JSON
// ─────────────────────────────────────────────

interface JsonEntry {
  path: string[];
  key: string;
  normKey: string;
  normParent: string;
  value: unknown;
}

function collectEntries(node: unknown, acc: JsonEntry[], path: string[] = [], depth = 0): JsonEntry[] {
  if (depth > 8 || node === null || typeof node !== "object") return acc;
  if (Array.isArray(node)) {
    node.forEach((child) => collectEntries(child, acc, path, depth + 1));
    return acc;
  }
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    const normKey = normalizeLabel(key);
    acc.push({
      path: [...path, key],
      key,
      normKey,
      normParent: normalizeLabel(path[path.length - 1] ?? ""),
      value,
    });
    if (value !== null && typeof value === "object") collectEntries(value, acc, [...path, key], depth + 1);
  }
  return acc;
}

const DURATION_KEYS = ["session", "duration", "hunt duration", "session time", "session length", "time", "tempo", "duracao", "duracao da sessao"];
const XP_KEYS = ["xp gained", "total xp", "xp", "experience", "experience gained", "xp total", "xp ganho", "experiencia"];
const XP_H_KEYS = ["xp h", "xp per hour", "experience per hour", "xp hora", "xp por hora"];
const LOOT_KEYS = ["loot", "total loot", "loot total", "loot gained", "loot value", "valor do loot", "loot obtido"];
const SUPPLY_KEYS = [
  "supplies",
  "total supplies",
  "supplies total",
  "supplies used total",
  "supply cost",
  "supplies cost",
  "expenses",
  "supplies gastos",
  "gastos",
  "custo de supplies",
];
const HUNT_NAME_KEYS = ["hunt", "hunt name", "location", "respawn", "hunting ground", "local", "local da hunt"];

const LIST_CONTEXTS = new Set(
  [
    "creatures",
    "killed creatures",
    "creature kills",
    "kills",
    "monsters",
    "criaturas",
    "criaturas mortas",
    "items",
    "loot items",
    "loot list",
    "looted items",
    "drops",
    "itens",
    "itens saqueados",
    "supplies used",
    "supplies list",
    "used supplies",
    "potions",
    "potions used",
    "suprimentos",
    "suprimentos usados",
  ].map(compact),
);

function isListContext(entry: JsonEntry): boolean {
  return entry.path
    .slice(0, -1)
    .some((segment) => LIST_CONTEXTS.has(compact(segment)));
}

function matchesAlias(entry: JsonEntry, aliases: string[]): boolean {
  const candidates = [compact(entry.normKey), compact(`${entry.normParent} ${entry.normKey}`)];
  return aliases.some((alias) => candidates.includes(compact(alias)));
}

function pickScalar(entries: JsonEntry[], aliases: string[]): unknown {
  for (const entry of entries) {
    if (!matchesAlias(entry, aliases)) continue;
    if (isListContext(entry)) continue;
    const value = entry.value;
    if (typeof value === "number" || typeof value === "string") return value;
  }
  return undefined;
}

function pickString(entries: JsonEntry[], aliases: string[]): string | null {
  const value = pickScalar(entries, aliases);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function pickList(entries: JsonEntry[], aliases: string[]): unknown {
  for (const entry of entries) {
    if (!matchesAlias(entry, aliases)) continue;
    if (Array.isArray(entry.value) || (entry.value !== null && typeof entry.value === "object")) {
      return entry.value;
    }
  }
  return undefined;
}

function entryName(record: Record<string, unknown>, aliases: string[]): string | null {
  for (const [key, value] of Object.entries(record)) {
    if (typeof value !== "string") continue;
    if (aliases.some((alias) => compact(alias) === compact(key))) {
      const cleaned = value.trim();
      if (cleaned) return cleaned;
    }
  }
  return null;
}

function entryNumber(record: Record<string, unknown>, aliases: string[]): number | null {
  for (const [key, value] of Object.entries(record)) {
    if (aliases.some((alias) => compact(alias) === compact(key))) {
      const parsed = parseAmount(value);
      if (parsed !== null) return parsed;
    }
  }
  return null;
}

function toRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function parseCreatureList(value: unknown): ParsedCreature[] {
  const results: ParsedCreature[] = [];
  const nameKeys = ["name", "creature", "monster", "creature name", "monster name", "criatura"];
  const quantityKeys = ["quantity", "count", "kills", "amount", "qty", "mortes", "quantidade"];
  const xpKeys = ["xp", "experience", "xp each", "xpeach", "xp per kill"];

  if (Array.isArray(value)) {
    for (const entry of value) {
      if (typeof entry === "string") {
        const match = entry.match(/^(.+?)\s+(\d[\d.,]*)$/);
        if (match) results.push({ name: match[1].trim(), quantity: Math.max(1, Math.round(parseAmount(match[2]) ?? 1)) });
        continue;
      }
      const record = toRecord(entry);
      if (!record) continue;
      const name = entryName(record, nameKeys);
      const quantity = entryNumber(record, quantityKeys);
      if (!name || quantity === null) continue;
      const xpEach = entryNumber(record, xpKeys);
      results.push({
        name,
        quantity: Math.max(0, Math.round(quantity)),
        ...(xpEach !== null ? { xpEach } : {}),
      });
    }
  } else {
    const record = toRecord(value);
    if (record) {
      for (const [name, entry] of Object.entries(record)) {
        if (typeof entry === "number" || typeof entry === "string") {
          const quantity = parseAmount(entry);
          if (quantity !== null) results.push({ name: name.trim(), quantity: Math.max(0, Math.round(quantity)) });
        } else {
          const nested = toRecord(entry);
          if (!nested) continue;
          const quantity = entryNumber(nested, quantityKeys);
          if (quantity === null) continue;
          const xpEach = entryNumber(nested, xpKeys);
          results.push({
            name,
            quantity: Math.max(0, Math.round(quantity)),
            ...(xpEach !== null ? { xpEach } : {}),
          });
        }
      }
    }
  }
  return mergeCreatures(results);
}

function mergeCreatures(list: ParsedCreature[]): ParsedCreature[] {
  const map = new Map<string, ParsedCreature>();
  for (const entry of list) {
    const key = normalizeLabel(entry.name);
    const existing = map.get(key);
    if (existing) existing.quantity += entry.quantity;
    else map.set(key, { ...entry });
  }
  return [...map.values()].filter((entry) => entry.quantity > 0);
}

function parseItemList(value: unknown): ParsedItem[] {
  const results: ParsedItem[] = [];
  const nameKeys = ["name", "item", "item name", "loot", "drop", "produto"];
  const quantityKeys = ["quantity", "count", "amount", "qty", "quantidade"];
  const unitKeys = ["unit value", "unitvalue", "unit price", "each", "price", "valor unitario", "unit"];
  const totalKeys = ["total value", "totalvalue", "total", "worth", "value", "valor total", "valor"];

  const push = (name: string, quantity: number, unit: number | null, total: number | null, valueType?: string) => {
    const qty = Math.max(0, Math.round(quantity));
    if (!name.trim() || qty === 0) return;
    const unitValue = unit ?? (total !== null ? total / qty : 0);
    const totalValue = total ?? unitValue * qty;
    results.push({
      name: name.trim(),
      quantity: qty,
      unitValue: Math.round(unitValue),
      totalValue: Math.round(totalValue),
      valueType: valueType && compact(valueType) === "market" ? "MARKET" : "NPC",
    });
  };

  if (Array.isArray(value)) {
    for (const entry of value) {
      if (typeof entry === "string") {
        const match = entry.match(/^(.+?)\s+(\d[\d.,]*)\s*(?:x\s*)?([\d.,]+)?$/);
        if (match) push(match[1], parseAmount(match[2]) ?? 1, match[3] ? parseAmount(match[3]) : null, null);
        continue;
      }
      const record = toRecord(entry);
      if (!record) continue;
      const name = entryName(record, nameKeys);
      const quantity = entryNumber(record, quantityKeys) ?? 1;
      if (!name) continue;
      push(
        name,
        quantity,
        entryNumber(record, unitKeys),
        entryNumber(record, totalKeys),
        entryName(record, ["value type", "valuetype", "source", "tipo"]) ?? undefined,
      );
    }
  } else {
    const record = toRecord(value);
    if (record) {
      for (const [name, entry] of Object.entries(record)) {
        if (typeof entry === "number" || typeof entry === "string") {
          const quantity = parseAmount(entry);
          if (quantity !== null) push(name, quantity, null, null);
        } else {
          const nested = toRecord(entry);
          if (!nested) continue;
          push(
            name,
            entryNumber(nested, quantityKeys) ?? 1,
            entryNumber(nested, unitKeys),
            entryNumber(nested, totalKeys),
            entryName(nested, ["value type", "valuetype", "source", "tipo"]) ?? undefined,
          );
        }
      }
    }
  }
  return results;
}

function parseSupplyList(value: unknown): ParsedSupply[] {
  const results: ParsedSupply[] = [];
  const nameKeys = ["name", "supply", "supply name", "item", "potion", "suprimento"];
  const quantityKeys = ["quantity", "count", "amount", "qty", "quantidade"];
  const costKeys = ["cost", "total cost", "totalcost", "total", "value", "gasto", "custo", "total gasto"];
  const unitKeys = ["unit cost", "unitcost", "unit price", "each", "price"];

  const push = (name: string, quantity: number, total: number | null, unit: number | null) => {
    const qty = Math.max(0, Math.round(quantity));
    if (!name.trim() || qty === 0) return;
    const totalCost = total ?? (unit !== null ? unit * qty : 0);
    results.push({ name: name.trim(), quantity: qty, totalCost: Math.round(totalCost) });
  };

  if (Array.isArray(value)) {
    for (const entry of value) {
      const record = toRecord(entry);
      if (!record) continue;
      const name = entryName(record, nameKeys);
      if (!name) continue;
      push(name, entryNumber(record, quantityKeys) ?? 1, entryNumber(record, costKeys), entryNumber(record, unitKeys));
    }
  } else {
    const record = toRecord(value);
    if (record) {
      for (const [name, entry] of Object.entries(record)) {
        if (typeof entry === "number" || typeof entry === "string") {
          const quantity = parseAmount(entry);
          if (quantity !== null) push(name, quantity, null, null);
        } else {
          const nested = toRecord(entry);
          if (!nested) continue;
          push(
            name,
            entryNumber(nested, quantityKeys) ?? 1,
            entryNumber(nested, costKeys),
            entryNumber(nested, unitKeys),
          );
        }
      }
    }
  }
  return results;
}

function parseJsonPayload(payload: unknown): ParsedAnalyzerData {
  const result = createEmptyResult("JSON");
  const entries = collectEntries(payload, []);

  result.huntName = pickString(entries, HUNT_NAME_KEYS);
  result.durationMinutes = parseDurationMinutes(pickScalar(entries, DURATION_KEYS));
  result.xpGained = parseAmount(pickScalar(entries, XP_KEYS));
  result.reportedXpPerHour = parseAmount(pickScalar(entries, XP_H_KEYS));
  result.lootTotal = parseAmount(pickScalar(entries, LOOT_KEYS));
  result.suppliesTotal = parseAmount(pickScalar(entries, SUPPLY_KEYS));

  result.creatures = parseCreatureList(
    pickList(entries, ["creatures", "killed creatures", "creature kills", "kills", "monsters", "criaturas", "criaturas mortas"]),
  );
  result.items = parseItemList(
    pickList(entries, ["items", "loot items", "loot list", "drops", "looted items", "itens", "itens saqueados"]),
  );
  result.supplies = parseSupplyList(
    pickList(entries, ["supplies used", "supplies list", "used supplies", "potions", "potions used", "suprimentos", "suprimentos usados"]),
  );

  finalizeResult(result);
  return result;
}

// ─────────────────────────────────────────────
// Texto
// ─────────────────────────────────────────────

type Section = "GENERAL" | "CREATURES" | "ITEMS" | "SUPPLIES";

const SECTION_HEADERS: Array<{ section: Section; patterns: RegExp[] }> = [
  { section: "CREATURES", patterns: [/killed creatures/i, /creatures killed/i, /hunt analyzer/i, /criaturas mortas/i, /monstros/i] },
  { section: "ITEMS", patterns: [/loot analyzer/i, /looted items/i, /^loot$/i, /itens saqueados/i, /^itens$/i, /creature products/i] },
  { section: "SUPPLIES", patterns: [/supply analyzer/i, /supplies used/i, /used supplies/i, /potions used/i, /suprimentos usados/i, /gastos/i] },
];

function detectSection(line: string, current: Section): Section {
  const trimmed = line.trim().replace(/:$/, "");
  if (!trimmed || trimmed.length > 48) return current;
  for (const { section, patterns } of SECTION_HEADERS) {
    if (patterns.some((pattern) => pattern.test(trimmed))) return section;
  }
  return current;
}

const KEY_ALIASES: Array<{ field: "duration" | "xp" | "xpPerHour" | "loot" | "supplies" | "balance" | "hunt"; keys: string[] }> = [
  { field: "duration", keys: [...DURATION_KEYS] },
  { field: "xp", keys: [...XP_KEYS] },
  { field: "xpPerHour", keys: [...XP_H_KEYS] },
  { field: "loot", keys: [...LOOT_KEYS] },
  { field: "supplies", keys: [...SUPPLY_KEYS] },
  { field: "balance", keys: ["balance", "profit", "net profit", "lucro", "balanco", "resultado"] },
  { field: "hunt", keys: [...HUNT_NAME_KEYS] },
];

function matchField(key: string): (typeof KEY_ALIASES)[number] | null {
  const normalized = compact(key);
  for (const alias of KEY_ALIASES) {
    if (alias.keys.some((candidate) => compact(candidate) === normalized)) return alias;
  }
  return null;
}

function parseCreatureLine(line: string): ParsedCreature | null {
  const cleaned = line.replace(/^[-•*]\s*/, "").trim();
  if (
    /session data|from\s+\d{4}|to\s+\d{4}|https?:|level up|experience gained/i.test(cleaned) ||
    /^\d{1,2}:\d{2}/.test(cleaned)
  ) {
    return null;
  }
  const patterns = [
    /^(.+?)\s{2,}([\d.,]+)(?:\s{2,}[\d.,]+)+\s*$/,
    /^(.+?)\s{2,}([\d.,]+(?:\s*[kmb]+)?)\s*(?:x)?\s*$/i,
    /^(.+?)\s*[,;|]\s*([\d.,]+)\s*$/,
    /^(.+?)\s+x\s*([\d.,]+)\s*$/i,
    /^(.+?)\s*:\s*([\d.,]+)\s*$/,
  ];
  for (const pattern of patterns) {
    const match = cleaned.match(pattern);
    if (!match) continue;
    const name = match[1].trim();
    if (!name || name.length > 48 || /^(name|creature|total|total kills)$/i.test(name)) continue;
    const quantity = parseAmount(match[2]);
    if (quantity === null || quantity <= 0) continue;
    return { name, quantity: Math.round(quantity) };
  }
  return null;
}

function parseItemLine(line: string): ParsedItem | null {
  const cleaned = line.replace(/^[-•*]\s*/, "").trim();
  const patterns = [
    /^(.+?)\s+([\d.,]+)\s{2,}([\d.,]+)\s{2,}([\d.,]+)\s*$/,
    /^(.+?)\s{2,}([\d.,]+)\s*(?:x)?\s{2,}([\d.,]+)\s{2,}([\d.,]+)\s*$/,
    /^(.+?)\s{2,}([\d.,]+)\s*(?:x)?\s{2,}([\d.,]+)\s*$/,
    /^(.+?)\s+x\s*([\d.,]+)\s*(?:-\s*([\d.,]+))?\s*$/i,
    /^(.+?)\s*:\s*([\d.,]+)\s*(?:-\s*([\d.,]+))?\s*$/,
    /^(.+?)\s{2,}([\d.,]+)\s*(?:x)?\s*$/,
  ];
  for (const pattern of patterns) {
    const match = cleaned.match(pattern);
    if (!match) continue;
    const name = match[1].trim();
    if (!name || /^(item|name|total|value)$/i.test(name)) continue;
    const quantity = parseAmount(match[2]);
    if (quantity === null || quantity <= 0) continue;
    const third = match[3] !== undefined ? parseAmount(match[3]) : null;
    const fourth = match[4] !== undefined ? parseAmount(match[4]) : null;
    const unitValue = fourth !== null ? third ?? 0 : 0;
    const totalValue = fourth !== null ? fourth : third ?? 0;
    return {
      name,
      quantity: Math.round(quantity),
      unitValue: Math.round(unitValue),
      totalValue: Math.round(totalValue),
      valueType: "NPC",
    };
  }
  return null;
}

function parseSupplyLine(line: string): ParsedSupply | null {
  const cleaned = line.replace(/^[-•*]\s*/, "").trim();
  const patterns = [
    /^(.+?)\s{2,}([\d.,]+)\s*(?:x)?\s{2,}([\d.,]+)\s*$/,
    /^(.+?)\s*:\s*([\d.,]+)\s*(?:-\s*([\d.,]+))?\s*$/,
    /^(.+?)\s+x\s*([\d.,]+)\s*(?:-\s*([\d.,]+))?\s*$/i,
    /^(.+?)\s{2,}([\d.,]+)\s*(?:x)?\s*$/,
  ];
  for (const pattern of patterns) {
    const match = cleaned.match(pattern);
    if (!match) continue;
    const name = match[1].trim();
    if (!name || /^(supply|supplies|name|total|cost|potions?)$/i.test(name)) continue;
    const quantity = parseAmount(match[2]);
    if (quantity === null || quantity <= 0) continue;
    const cost = match[3] !== undefined ? parseAmount(match[3]) : null;
    return { name, quantity: Math.round(quantity), totalCost: Math.round(cost ?? 0) };
  }
  return null;
}

function parseTextPayload(input: string): ParsedAnalyzerData {
  const result = createEmptyResult("TEXT");
  const lines = input
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, "    ")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    result.warnings.push("Nenhuma linha encontrada no texto colado.");
    return result;
  }

  let section: Section = "GENERAL";
  const seen = new Set<string>();

  const assignNumber = (
    field: "duration" | "xp" | "xpPerHour" | "loot" | "supplies",
    rawValue: string,
  ): boolean => {
    if (field === "duration") {
      const parsed = parseDurationMinutes(rawValue);
      if (parsed === null) return false;
      result.durationMinutes = parsed;
    } else {
      const parsed = parseAmount(rawValue);
      if (parsed === null) return false;
      if (field === "xp") result.xpGained = parsed;
      else if (field === "xpPerHour") result.reportedXpPerHour = parsed;
      else if (field === "loot") result.lootTotal = parsed;
      else result.suppliesTotal = parsed;
    }
    return true;
  };

  for (const line of lines) {
    // Par chave: valor tem prioridade sobre cabeçalhos de seção,
    // para não confundir "Supplies used: 132,400" com um cabeçalho.
    const kv = line.match(/^([^:=]{2,60})\s*[:=]\s*(.+)$/);
    if (kv) {
      const field = matchField(kv[1]);
      if (field) {
        const rawValue = kv[2].trim();
        if (field.field === "hunt") {
          result.huntName = rawValue;
          continue;
        }
        if (field.field === "balance") continue; // sempre derivado
        if (assignNumber(field.field, rawValue)) {
          if (!seen.has(field.field)) {
            seen.add(field.field);
            result.sections.push(kv[1].trim());
          }
          continue;
        }
      }
    }

    const nextSection = detectSection(line, section);
    if (nextSection !== section) {
      section = nextSection;
      result.sections.push(line.replace(/:$/, ""));
      continue;
    }

    if (section === "CREATURES") {
      const creature = parseCreatureLine(line);
      if (creature) {
        result.creatures.push(creature);
        continue;
      }
    }
    if (section === "ITEMS") {
      const item = parseItemLine(line);
      if (item) {
        result.items.push(item);
        continue;
      }
    }
    if (section === "SUPPLIES") {
      const supply = parseSupplyLine(line);
      if (supply) {
        result.supplies.push(supply);
        continue;
      }
    }
  }

  result.creatures = mergeCreatures(result.creatures);
  result.items = mergeItems(result.items);
  result.supplies = mergeSupplies(result.supplies);
  finalizeResult(result);
  return result;
}

function mergeItems(list: ParsedItem[]): ParsedItem[] {
  const map = new Map<string, ParsedItem>();
  for (const entry of list) {
    const key = normalizeLabel(entry.name);
    const existing = map.get(key);
    if (existing) {
      existing.quantity += entry.quantity;
      existing.totalValue += entry.totalValue;
      if (!existing.unitValue) existing.unitValue = entry.unitValue;
    } else {
      map.set(key, { ...entry });
    }
  }
  return [...map.values()];
}

function mergeSupplies(list: ParsedSupply[]): ParsedSupply[] {
  const map = new Map<string, ParsedSupply>();
  for (const entry of list) {
    const key = normalizeLabel(entry.name);
    const existing = map.get(key);
    if (existing) {
      existing.quantity += entry.quantity;
      existing.totalCost += entry.totalCost;
    } else {
      map.set(key, { ...entry });
    }
  }
  return [...map.values()];
}

// ─────────────────────────────────────────────
// Derivações & validação
// ─────────────────────────────────────────────

function finalizeResult(result: ParsedAnalyzerData): void {
  const derivedLoot = result.items.reduce((total, item) => total + (item.totalValue || 0), 0);
  const derivedSupplies = result.supplies.reduce((total, supply) => total + (supply.totalCost || 0), 0);

  if ((result.lootTotal === null || result.lootTotal <= 0) && derivedLoot > 0) {
    result.lootTotal = Math.round(derivedLoot);
    result.warnings.push("Loot total derivado da lista de itens.");
  }
  if ((result.suppliesTotal === null || result.suppliesTotal <= 0) && derivedSupplies > 0) {
    result.suppliesTotal = Math.round(derivedSupplies);
    result.warnings.push("Supplies totais derivados da lista de consumíveis.");
  }
  if (result.xpGained === null && result.creatures.some((creature) => creature.xpEach)) {
    const derivedXp = result.creatures.reduce(
      (total, creature) => total + (creature.xpEach ?? 0) * creature.quantity,
      0,
    );
    if (derivedXp > 0) {
      result.xpGained = Math.round(derivedXp);
      result.warnings.push("XP derivado de criaturas × XP base — confira se o multiplicador do servidor bate.");
    }
  }

  if (result.durationMinutes === null) {
    result.warnings.push("Duração não encontrada. Preencha a duração manualmente para normalizar as métricas.");
  }
  if (result.xpGained === null) {
    result.warnings.push("XP ganho não encontrado. Você pode preencher manualmente.");
  }
  if (result.lootTotal === null) {
    result.warnings.push("Loot não encontrado. Você pode preencher manualmente.");
  }
  if (result.suppliesTotal === null) {
    result.warnings.push("Supplies não encontrados. Você pode preencher manualmente.");
  }

  if (
    result.durationMinutes &&
    result.xpGained &&
    result.reportedXpPerHour &&
    result.reportedXpPerHour > 0
  ) {
    const computed = (result.xpGained / result.durationMinutes) * 60;
    const delta = Math.abs(computed - result.reportedXpPerHour) / result.reportedXpPerHour;
    if (delta > 0.15) {
      result.warnings.push(
        `XP/h informado (${Math.round(result.reportedXpPerHour).toLocaleString("pt-BR")}) difere do calculado (${Math.round(computed).toLocaleString("pt-BR")}). Verifique a duração.`,
      );
    }
  }

  result.sections = [...new Set(result.sections)].slice(0, 8);
}

export function parseAnalyzer(input: string): ParsedAnalyzerData {
  const text = input.trim();
  if (!text) {
    return { ...createEmptyResult("TEXT"), warnings: ["Cole o conteúdo do analyzer ou envie um arquivo."] };
  }

  if (text.startsWith("{") || text.startsWith("[")) {
    try {
      const payload = JSON.parse(text) as unknown;
      const parsed = parseJsonPayload(payload);
      if (parsed.durationMinutes === null && parsed.xpGained === null && parsed.creatures.length === 0) {
        parsed.warnings.push(
          "JSON válido, mas nenhum campo reconhecido. Use os nomes XP, Loot, Supplies, Duration ou as listas creatures/items/supplies.",
        );
      }
      return parsed;
    } catch {
      return {
        ...createEmptyResult("JSON"),
        warnings: ["JSON inválido. Corrija a sintaxe ou use o modo texto."],
      };
    }
  }

  return parseTextPayload(text);
}

export const SAMPLE_ANALYZER_JSON = `{
  "hunt": "Mutated Tigers - Yalahar",
  "duration": "01:28:00",
  "xp": "1.248.000",
  "loot": "486.300",
  "supplies": "132.400",
  "creatures": [
    { "name": "Mutated Tiger", "quantity": 312 },
    { "name": "Mutated Rat", "quantity": 96 }
  ],
  "items": [
    { "name": "Sabretooth", "quantity": 18, "unitValue": 320, "valueType": "Market" },
    { "name": "Mutated Tiger Skin", "quantity": 9, "unitValue": 150, "valueType": "Market" },
    { "name": "Platinum Coin", "quantity": 41, "unitValue": 100, "valueType": "NPC" }
  ],
  "suppliesUsed": [
    { "name": "Great Health Potion", "quantity": 208, "totalCost": 41600 },
    { "name": "Mana Potion", "quantity": 518, "totalCost": 25900 }
  ]
}`;

export const SAMPLE_ANALYZER_TEXT = `Hunt Analyzer
Session: 01:28:00
XP Gained: 1,248,000
XP/h: 850,909
Loot: 486,300
Supplies: 132,400

Killed Creatures
Mutated Tiger    312
Mutated Rat      96

Loot
Sabretooth        18    320    5,760
Mutated Tiger Skin 9     150    1,350
Platinum Coin     41    100    4,100

Supplies used
Great Health Potion  208   41,600
Mana Potion          518   25,900`;
