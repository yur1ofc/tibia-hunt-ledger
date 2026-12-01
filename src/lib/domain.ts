// Tipos e metadados de domínio compartilhados por toda a aplicação.

export const VOCATIONS = ["KNIGHT", "PALADIN", "SORCERER", "DRUID"] as const;
export type Vocation = (typeof VOCATIONS)[number];

export const VOCATION_META: Record<
  Vocation,
  { label: string; short: string; color: string; blurb: string }
> = {
  KNIGHT: {
    label: "Knight",
    short: "EK",
    color: "#e08358",
    blurb: "Linha de frente, alto sustain e ótimo custo-benefício em hunts de loot.",
  },
  PALADIN: {
    label: "Paladin",
    short: "RP",
    color: "#e8c66a",
    blurb: "Dano à distância consistente e a melhor economia de supplies.",
  },
  SORCERER: {
    label: "Sorcerer",
    short: "MS",
    color: "#a692f7",
    blurb: "Explosão de dano em área, com waste alto e XP/h agressivo.",
  },
  DRUID: {
    label: "Druid",
    short: "ED",
    color: "#5ec9a0",
    blurb: "Controle de área e sustain, forte em hunts de elemento definido.",
  },
};

export function isVocation(value: unknown): value is Vocation {
  return typeof value === "string" && (VOCATIONS as readonly string[]).includes(value);
}

// Mundos oficiais do Tibia (lista completa usada no cadastro de personagens e filtros).
// pvpType: OPEN | OPTIONAL | RETRO_OPEN | RETRO_HARDCORE
// region: EUROPE | NORTH_AMERICA | SOUTH_AMERICA
// battleye: GREEN | YELLOW (status do BattlEye no mundo)
interface TibiaWorld {
  name: string;
  pvpType: WorldPvpType;
  region: WorldRegion;
  battleye: BattleyeStatus;
}

export type WorldPvpType = "OPEN" | "OPTIONAL" | "RETRO_OPEN" | "RETRO_HARDCORE";
export type WorldRegion = "EUROPE" | "NORTH_AMERICA" | "SOUTH_AMERICA";
export type BattleyeStatus = "GREEN" | "YELLOW";

export const TIBIA_WORLDS: readonly TibiaWorld[] = [
  // ── South America (Brasil) ──
  { name: "Belobra", pvpType: "OPTIONAL", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Celebra", pvpType: "OPTIONAL", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Ferobra", pvpType: "OPEN", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Gentebra", pvpType: "OPTIONAL", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Inabra", pvpType: "OPEN", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Issobra", pvpType: "OPTIONAL", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Kalibra", pvpType: "RETRO_OPEN", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Lobera", pvpType: "OPTIONAL", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Lutabra", pvpType: "OPTIONAL", region: "SOUTH_AMERICA", battleye: "YELLOW" },
  { name: "Macabra", pvpType: "RETRO_HARDCORE", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Ombra", pvpType: "OPTIONAL", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Quelibra", pvpType: "OPEN", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Serdebra", pvpType: "OPTIONAL", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Ustebra", pvpType: "OPEN", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Venebra", pvpType: "OPTIONAL", region: "SOUTH_AMERICA", battleye: "GREEN" },
  { name: "Yonabra", pvpType: "OPTIONAL", region: "SOUTH_AMERICA", battleye: "GREEN" },
  // ── North America ──
  { name: "Bellona", pvpType: "OPEN", region: "NORTH_AMERICA", battleye: "GREEN" },
  { name: "Cantabra", pvpType: "OPTIONAL", region: "NORTH_AMERICA", battleye: "GREEN" },
  { name: "Danaera", pvpType: "OPEN", region: "NORTH_AMERICA", battleye: "GREEN" },
  { name: "Ferumbras", pvpType: "OPEN", region: "NORTH_AMERICA", battleye: "GREEN" },
  { name: "Glauza", pvpType: "OPTIONAL", region: "NORTH_AMERICA", battleye: "YELLOW" },
  { name: "Harmonia", pvpType: "OPTIONAL", region: "NORTH_AMERICA", battleye: "GREEN" },
  { name: "Malvera", pvpType: "OPEN", region: "NORTH_AMERICA", battleye: "GREEN" },
  { name: "Noctera", pvpType: "OPEN", region: "NORTH_AMERICA", battleye: "GREEN" },
  { name: "Pacera", pvpType: "OPTIONAL", region: "NORTH_AMERICA", battleye: "GREEN" },
  { name: "Refugia", pvpType: "OPTIONAL", region: "NORTH_AMERICA", battleye: "GREEN" },
  { name: "Serenebra", pvpType: "OPTIONAL", region: "NORTH_AMERICA", battleye: "YELLOW" },
  { name: "Thunira", pvpType: "OPEN", region: "NORTH_AMERICA", battleye: "GREEN" },
  { name: "Yama", pvpType: "RETRO_OPEN", region: "NORTH_AMERICA", battleye: "GREEN" },
  // ── Europe ──
  { name: "Antica", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Bona", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Celesta", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Descabra", pvpType: "OPEN", region: "EUROPE", battleye: "GREEN" },
  { name: "Etebra", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Fera", pvpType: "OPEN", region: "EUROPE", battleye: "GREEN" },
  { name: "Gladera", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Honbra", pvpType: "OPEN", region: "EUROPE", battleye: "GREEN" },
  { name: "Luminera", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Morta", pvpType: "RETRO_HARDCORE", region: "EUROPE", battleye: "GREEN" },
  { name: "Nevia", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Quintera", pvpType: "RETRO_OPEN", region: "EUROPE", battleye: "GREEN" },
  { name: "Revena", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Secura", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Solera", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Tenebra", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Unica", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Xylona", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
  { name: "Xylonia", pvpType: "OPTIONAL", region: "EUROPE", battleye: "GREEN" },
];

export const WORLD_PVP_TYPE_META: Record<WorldPvpType, string> = {
  OPEN: "Open PvP",
  OPTIONAL: "Optional PvP",
  RETRO_OPEN: "Retro Open PvP",
  RETRO_HARDCORE: "Retro Hardcore PvP",
};

export const WORLD_REGION_META: Record<WorldRegion, string> = {
  EUROPE: "Europe",
  NORTH_AMERICA: "North America",
  SOUTH_AMERICA: "South America",
};

export const BATTLEYE_META: Record<BattleyeStatus, string> = {
  GREEN: "BattlEye Green",
  YELLOW: "BattlEye Yellow",
};

export const WORLD_REGIONS: readonly WorldRegion[] = ["EUROPE", "NORTH_AMERICA", "SOUTH_AMERICA"];

export const TIBIA_WORLD_NAMES = TIBIA_WORLDS.map((world) => world.name);

export function isKnownWorld(value: string): boolean {
  return (TIBIA_WORLD_NAMES as readonly string[]).includes(value);
}

export function worldMeta(value: string): TibiaWorld | null {
  return TIBIA_WORLDS.find((world) => world.name === value) ?? null;
}

export function worldPvpType(value: string): WorldPvpType | null {
  return worldMeta(value)?.pvpType ?? null;
}

export const ACCOUNT_TYPES = ["FREE", "PREMIUM"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ACCOUNT_TYPE_META: Record<AccountType, { label: string; short: string }> = {
  FREE: { label: "Free Account", short: "FACC" },
  PREMIUM: { label: "Premium Account", short: "PACC" },
};

export const VISIBILITIES = ["PRIVATE", "PUBLIC"] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export const LOOT_RULES = ["ALL", "VALUABLES", "IMBUEMENT"] as const;
export type LootRule = (typeof LOOT_RULES)[number];

export const LOOT_RULE_META: Record<LootRule, { label: string; description: string }> = {
  ALL: {
    label: "Pegando tudo",
    description: "Todo drop é contabilizado, inclusive itens de baixo valor.",
  },
  VALUABLES: {
    label: "Apenas valiosos",
    description: "Itens baratos ficam no chão; foco em valor por capacidade.",
  },
  IMBUEMENT: {
    label: "Itens de imbuement",
    description: "Prioriza materiais de imbuement e drops de alto valor de mercado.",
  },
};

export const STAMINA_OPTIONS = [
  { value: 150, label: "Green stamina (150% XP)", hint: "39h+ de stamina" },
  { value: 100, label: "Stamina normal (100% XP)", hint: "39h ou menos" },
  { value: 75, label: "Stamina baixa (75% XP)", hint: "14h–39h" },
  { value: 50, label: "Stamina crítica (50% XP)", hint: "abaixo de 14h" },
] as const;

export const LEVEL_BANDS = [
  { id: "1-49", label: "1–49", min: 1, max: 49 },
  { id: "50-89", label: "50–89", min: 50, max: 89 },
  { id: "90-129", label: "90–129", min: 90, max: 129 },
  { id: "130-179", label: "130–179", min: 130, max: 179 },
  { id: "180-249", label: "180–249", min: 180, max: 249 },
  { id: "250+", label: "250+", min: 250, max: 2000 },
] as const;

export type LevelBand = (typeof LEVEL_BANDS)[number];

export function levelBandFor(level: number): LevelBand {
  return (
    LEVEL_BANDS.find((band) => level >= band.min && level <= band.max) ?? LEVEL_BANDS[LEVEL_BANDS.length - 1]
  );
}

export const GOALS = [
  {
    id: "XP",
    label: "Máximo XP/h",
    description: "Ordena pelas hunts com maior XP por hora.",
    accent: "#e8b056",
  },
  {
    id: "PROFIT",
    label: "Máximo lucro/h",
    description: "Prioriza balance líquido por hora.",
    accent: "#4ec9a0",
  },
  {
    id: "ZERO_WASTE",
    label: "Sem waste",
    description: "Sessões com supplies/h baixo e balance positivo.",
    accent: "#9b87f5",
  },
] as const;
export type Goal = (typeof GOALS)[number]["id"];

export const DIFFICULTIES = ["EASY", "MEDIUM", "HARD", "EXTREME"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const DIFFICULTY_META: Record<Difficulty, { label: string; className: string }> = {
  EASY: { label: "Tranquila", className: "text-emerald-accent border-emerald-accent/30 bg-emerald-accent/10" },
  MEDIUM: { label: "Moderada", className: "text-ember-300 border-ember-400/30 bg-ember-400/10" },
  HARD: { label: "Difícil", className: "text-orange-300 border-orange-400/30 bg-orange-400/10" },
  EXTREME: { label: "Extrema", className: "text-crimson-accent border-crimson-accent/30 bg-crimson-accent/10" },
};

export const EQUIPMENT_SLOTS = [
  { id: "weapon", label: "Weapon" },
  { id: "helmet", label: "Helmet" },
  { id: "armor", label: "Armor" },
  { id: "legs", label: "Legs" },
  { id: "boots", label: "Boots" },
  { id: "shield", label: "Shield / Quiver" },
  { id: "amulet", label: "Amulet" },
  { id: "ring", label: "Ring" },
] as const;
export type EquipmentSlot = (typeof EQUIPMENT_SLOTS)[number]["id"];

export const IMBUEMENT_TYPES = [
  { id: "mana-leech", label: "Mana Leech", short: "Mana" },
  { id: "life-leech", label: "Life Leech", short: "Life" },
  { id: "critical", label: "Strike (Crit)", short: "Crit" },
  { id: "melee", label: "Melee Skill", short: "Melee" },
  { id: "distance", label: "Distance Skill", short: "Dist" },
  { id: "magic-level", label: "Magic Level", short: "ML" },
  { id: "shielding", label: "Shielding", short: "Shield" },
  { id: "fire-damage", label: "Fire Damage", short: "Fire" },
  { id: "ice-damage", label: "Ice Damage", short: "Ice" },
  { id: "energy-damage", label: "Energy Damage", short: "Energy" },
  { id: "earth-damage", label: "Earth Damage", short: "Earth" },
  { id: "holy-damage", label: "Holy Damage", short: "Holy" },
  { id: "death-damage", label: "Death Damage", short: "Death" },
  { id: "speed", label: "Speed", short: "Speed" },
  { id: "capacity", label: "Capacity", short: "Cap" },
] as const;
export type ImbuementType = (typeof IMBUEMENT_TYPES)[number]["id"];

export const IMBUEMENT_TIERS = ["BASIC", "INTRICATE", "POWERFUL"] as const;
export type ImbuementTier = (typeof IMBUEMENT_TIERS)[number];

export const IMBUEMENT_TIER_META: Record<ImbuementTier, { label: string; className: string }> = {
  BASIC: { label: "Basic", className: "text-ink-200 border-ink-500/50 bg-ink-700/60" },
  INTRICATE: { label: "Intricate", className: "text-sky-300 border-sky-400/30 bg-sky-400/10" },
  POWERFUL: { label: "Powerful", className: "text-ember-300 border-ember-400/40 bg-ember-400/10" },
};

export const SPELL_SUGGESTIONS: Record<Vocation, string[]> = {
  KNIGHT: [
    "exori mas",
    "exori",
    "exori min",
    "exori ico",
    "exori hur",
    "exori gran",
    "utani hur",
    "utito tempo",
    "exeta res",
    "exura ico",
    "utura",
  ],
  PALADIN: [
    "exori con",
    "exori san",
    "exori gran con",
    "exori mas san",
    "utani hur",
    "utito tempo san",
    "exura gran san",
    "exura san",
    "exevo mas san",
  ],
  SORCERER: [
    "exori vis",
    "exori frigo",
    "exori flam",
    "exori mort",
    "exori gran",
    "exevo vis hur",
    "exevo gran mas vis",
    "exevo gran mas flam",
    "utani hur",
    "utamo vita",
    "exura vita",
  ],
  DRUID: [
    "exori frigo",
    "exori tera",
    "exori gran frigo",
    "exori gran tera",
    "exevo tera hur",
    "exevo gran mas frigo",
    "exevo gran mas tera",
    "utani hur",
    "utamo vita",
    "exura gran",
    "exura sio",
  ],
};

export const CONSUMABLE_SUGGESTIONS = [
  "Ring of Healing",
  "Life Ring",
  "Energy Ring",
  "Stone Skin Amulet",
  "Might Ring",
  "Stealth Ring",
  "Dwarven Ring",
  "Time Ring",
  "Food especial",
  "Soft Boots",
];

export const LOOT_VALUE_TYPES = ["NPC", "MARKET", "MIXED"] as const;
export type LootValueType = (typeof LOOT_VALUE_TYPES)[number];

export const ITEM_CATEGORIES = ["VALUABLE", "IMBUEMENT", "CONSUMABLE", "EQUIPMENT", "OTHER"] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const ITEM_CATEGORY_META: Record<ItemCategory, { label: string; className: string }> = {
  VALUABLE: { label: "Valioso", className: "text-ember-300 border-ember-400/30 bg-ember-400/10" },
  IMBUEMENT: { label: "Imbuement", className: "text-arcane-accent border-arcane-accent/30 bg-arcane-accent/10" },
  CONSUMABLE: { label: "Consumível", className: "text-sky-300 border-sky-400/30 bg-sky-400/10" },
  EQUIPMENT: { label: "Equipamento", className: "text-ink-200 border-ink-500/50 bg-ink-700/60" },
  OTHER: { label: "Outro", className: "text-ink-300 border-ink-500/50 bg-ink-700/60" },
};

export const SESSION_SOURCES = ["MANUAL", "IMPORT"] as const;
export type SessionSource = (typeof SESSION_SOURCES)[number];

export const ITEMS_PER_PAGE = 12;
