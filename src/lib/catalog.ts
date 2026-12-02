/**
 * Catálogo estático de fallback para ambientes sem banco relacional configurado
 * (ex.: produção na Vercel sem DATABASE_URL). Os dados são derivados dos mesmos
 * seeds do prisma/seed.ts — sem side effects, sem invenção de dados — e alimentam
 * os seletores de hunt/criaturas/itens/eventos quando o banco está desligado.
 */

export interface StaticCreatureRef {
  id: string;
  name: string;
  xp: number;
}

export interface StaticHuntOption {
  id: string;
  slug: string;
  name: string;
  city: string;
  minLevel: number;
  maxLevel: number;
  creatures: StaticCreatureRef[];
}

export interface StaticItemOption {
  id: string;
  name: string;
  npcValue: number;
  marketValue: number | null;
  category: string;
  isConsumable: boolean;
}

export interface StaticEventOption {
  id: string;
  name: string;
  kind: string;
  description?: string;
}

interface StaticHuntSeed {
  slug: string;
  name: string;
  city: string;
  minLevel: number;
  maxLevel: number;
  difficulty: string;
  accent: string;
  tags: string[];
  description: string;
  creatures: string[];
}

interface StaticCreatureSeed {
  slug: string;
  name: string;
  hp: number;
  xp: number;
  weaknesses: string[];
  drops: string[];
}

interface StaticItemSeed {
  slug: string;
  name: string;
  category: string;
  npcValue: number;
  marketValue: number | null;
  imbuementTags?: string;
  isConsumable?: boolean;
  notes?: string;
}

export const STATIC_HUNTS: StaticHuntSeed[] = [
  {
    slug: "mutated-tigers-yalahar",
    name: "Mutated Tigers",
    city: "Yalahar",
    minLevel: 50,
    maxLevel: 100,
    difficulty: "MEDIUM",
    accent: "#e8b056",
    tags: ["profit", "solo", "task"],
    description: "Respawn clássico de Yalahar com boa densidade e drops de imbuement. Rota circular pelos corredores da Arena, cuidando pulls duplos de tiger + rat.",
    creatures: ["mutated-tiger", "mutated-rat"],
  },
  {
    slug: "elves-shadowthorn",
    name: "Elves",
    city: "Venore",
    minLevel: 30,
    maxLevel: 80,
    difficulty: "EASY",
    accent: "#5ec9a0",
    tags: ["low-level", "facc-adjacent", "profit"],
    description: "Shadowthorn é a porta de entrada para hunts de loot. Elf Arcanists exigem atenção, mas o custo de supplies é baixo e a rota é curta.",
    creatures: ["elf", "elf-scout", "elf-arcanist"],
  },
  {
    slug: "ancient-scarabs-ankrahmun",
    name: "Ancient Scarabs",
    city: "Ankrahmun",
    minLevel: 80,
    maxLevel: 150,
    difficulty: "MEDIUM",
    accent: "#d9a05b",
    tags: ["xp", "task", "solo"],
    description: "Lair com corredores largos e spawn constante de scarabs e bonebeasts. XP estável, com picos quando o respawn está limpo.",
    creatures: ["ancient-scarab", "bonebeast"],
  },
  {
    slug: "hero-fortress-edron",
    name: "Hero Fortress",
    city: "Edron",
    minLevel: 100,
    maxLevel: 170,
    difficulty: "HARD",
    accent: "#cf7b5e",
    tags: ["profit", "duo", "task"],
    description: "Fortaleza de heróis com corredores apertados e pulls perigosos. Excelente loot por kill, mas exige controle de posição e timing bem cronometrado.",
    creatures: ["hero", "valkyrie"],
  },
  {
    slug: "wailing-widows-krailos",
    name: "Wailing Widows",
    city: "Krailos",
    minLevel: 90,
    maxLevel: 150,
    difficulty: "MEDIUM",
    accent: "#9b87f5",
    tags: ["profit", "solo", "imbuement"],
    description: "Caverna de widows com boa renda de itens de imbuement. Ideal para mages que querem sustain sem abrir mão de XP.",
    creatures: ["wailing-widow", "bonebeast"],
  },
  {
    slug: "werehyenas-darashia",
    name: "Werehyenas",
    city: "Darashia",
    minLevel: 130,
    maxLevel: 200,
    difficulty: "HARD",
    accent: "#d6a35e",
    tags: ["profit", "xp", "imbuement"],
    description: "Spawn denso com shaman e werehyaenas. Ótimo lucro por materiais de imbuement, mas o dano em área castiga quem não gerencia cooldowns.",
    creatures: ["werehyaena", "werehyaena-shaman"],
  },
  {
    slug: "glooth-bandits-oramond",
    name: "Glooth Bandits",
    city: "Oramond",
    minLevel: 150,
    maxLevel: 250,
    difficulty: "HARD",
    accent: "#7ec08a",
    tags: ["profit", "xp", "solo"],
    description: "O clássico da renda em Oramond. Bandits pagam bem, mas o respawn exige limpeza rápida para manter o ritmo de XP.",
    creatures: ["glooth-bandit", "glooth-brigand", "glooth-punk"],
  },
  {
    slug: "grim-reapers-drefia",
    name: "Grim Reapers",
    city: "Drefia",
    minLevel: 180,
    maxLevel: 300,
    difficulty: "EXTREME",
    accent: "#b78ad9",
    tags: ["xp", "high-risk", "solo"],
    description: "Hunt de XP agressiva e waste alto. Grim Reapers punem erro de posicionamento; o foco é não perder uptime de dano.",
    creatures: ["grim-reaper", "nightmare"],
  },
  {
    slug: "dragon-lords-darashia",
    name: "Dragon Lords",
    city: "Darashia",
    minLevel: 100,
    maxLevel: 180,
    difficulty: "MEDIUM",
    accent: "#e08358",
    tags: ["profit", "task", "solo"],
    description: "Lair tradicional com dragões e dragon lords. Boa opção de profit estável para paladins e knights de level médio.",
    creatures: ["dragon-lord", "dragon"],
  },
  {
    slug: "falcon-bastion-edron",
    name: "Falcon Bastion",
    city: "Edron",
    minLevel: 250,
    maxLevel: 400,
    difficulty: "EXTREME",
    accent: "#e8c66a",
    tags: ["profit", "xp", "endgame"],
    description: "Endgame de Edron com Falcon Knights e Commanders. Loot de alto valor por kill e XP altíssimo, ao custo de supplies pesados.",
    creatures: ["falcon-knight", "falcon-commander"],
  },
];

export const STATIC_CREATURES: StaticCreatureSeed[] = [
  { slug: "mutated-tiger", name: "Mutated Tiger", hp: 1100, xp: 750, weaknesses: ["death"], drops: ["sabretooth", "striped-fur", "life-ring", "strong-health-potion", "gold-coin"] },
  { slug: "mutated-rat", name: "Mutated Rat", hp: 220, xp: 85, weaknesses: ["fire"], drops: ["platinum-coin", "gold-coin"] },
  { slug: "elf", name: "Elf", hp: 100, xp: 42, weaknesses: ["fire"], drops: ["elvish-talisman", "gold-coin"] },
  { slug: "elf-scout", name: "Elf Scout", hp: 160, xp: 75, weaknesses: ["fire"], drops: ["elvish-talisman", "elven-scouting-glass", "platinum-coin"] },
  { slug: "elf-arcanist", name: "Elf Arcanist", hp: 325, xp: 175, weaknesses: ["fire"], drops: ["elven-astral-observer", "peacock-feather-fan"] },
  { slug: "ancient-scarab", name: "Ancient Scarab", hp: 1000, xp: 720, weaknesses: ["ice"], drops: ["scarab-shell", "scarab-coin", "small-ruby"] },
  { slug: "bonebeast", name: "Bonebeast", hp: 515, xp: 580, weaknesses: ["holy"], drops: ["bonebeast-trophy", "platinum-coin"] },
  { slug: "hero", name: "Hero", hp: 1400, xp: 750, weaknesses: ["energy"], drops: ["heroic-medal", "small-ruby", "platinum-coin"] },
  { slug: "valkyrie", name: "Valkyrie", hp: 190, xp: 85, weaknesses: ["energy"], drops: ["platinum-coin", "small-ruby"] },
  { slug: "wailing-widow", name: "Wailing Widow", hp: 450, xp: 550, weaknesses: ["fire"], drops: ["widows-veil", "bonebeast-trophy"] },
  { slug: "werehyaena", name: "Werehyaena", hp: 1600, xp: 1200, weaknesses: ["fire"], drops: ["werehyaena-nose", "werehyaena-talisman", "platinum-coin"] },
  { slug: "werehyaena-shaman", name: "Werehyaena Shaman", hp: 1400, xp: 1350, weaknesses: ["fire"], drops: ["werehyaena-talisman", "platinum-coin"] },
  { slug: "glooth-bandit", name: "Glooth Bandit", hp: 1600, xp: 1400, weaknesses: ["energy"], drops: ["glooth-bag", "glooth-steel", "platinum-coin"] },
  { slug: "glooth-brigand", name: "Glooth Brigand", hp: 1800, xp: 1600, weaknesses: ["energy"], drops: ["glooth-bag", "glooth-steel"] },
  { slug: "glooth-punk", name: "Glooth Punk", hp: 1500, xp: 1300, weaknesses: ["energy"], drops: ["glooth-bag", "platinum-coin"] },
  { slug: "grim-reaper", name: "Grim Reaper", hp: 3900, xp: 5500, weaknesses: ["holy"], drops: ["demonic-essence", "mystical-hourglass", "platinum-coin"] },
  { slug: "nightmare", name: "Nightmare", hp: 2700, xp: 2150, weaknesses: ["holy"], drops: ["demonic-essence", "platinum-coin"] },
  { slug: "dragon-lord", name: "Dragon Lord", hp: 1900, xp: 2100, weaknesses: ["ice"], drops: ["dragon-claw", "dragon-lord-trophy", "small-ruby"] },
  { slug: "dragon", name: "Dragon", hp: 1000, xp: 700, weaknesses: ["ice"], drops: ["small-ruby", "platinum-coin"] },
  { slug: "falcon-knight", name: "Falcon Knight", hp: 3000, xp: 3000, weaknesses: ["energy"], drops: ["falcon-crest", "falcon-feather", "platinum-coin"] },
  { slug: "falcon-commander", name: "Falcon Commander", hp: 4500, xp: 4500, weaknesses: ["energy"], drops: ["falcon-crest", "falcon-feather", "crystal-coin"] },
];

export const STATIC_ITEMS: StaticItemSeed[] = [
  { slug: "gold-coin", name: "Gold Coin", category: "VALUABLE", npcValue: 1, marketValue: 1 },
  { slug: "platinum-coin", name: "Platinum Coin", category: "VALUABLE", npcValue: 100, marketValue: 100 },
  { slug: "crystal-coin", name: "Crystal Coin", category: "VALUABLE", npcValue: 10000, marketValue: 10000 },
  { slug: "sabretooth", name: "Sabretooth", category: "IMBUEMENT", npcValue: 150, marketValue: 320, imbuementTags: "critical" },
  { slug: "striped-fur", name: "Striped Fur", category: "VALUABLE", npcValue: 0, marketValue: null, notes: "Valor de mercado varia por mundo; não estimado no seed." },
  { slug: "mutated-tiger-skin", name: "Mutated Tiger Skin", category: "VALUABLE", npcValue: 120, marketValue: 210 },
  { slug: "elvish-talisman", name: "Elvish Talisman", category: "VALUABLE", npcValue: 100, marketValue: 180 },
  { slug: "elven-scouting-glass", name: "Elven Scouting Glass", category: "IMBUEMENT", npcValue: 150, marketValue: 260, imbuementTags: "distance" },
  { slug: "peacock-feather-fan", name: "Peacock Feather Fan", category: "VALUABLE", npcValue: 350, marketValue: 540 },
  { slug: "elven-astral-observer", name: "Elven Astral Observer", category: "IMBUEMENT", npcValue: 400, marketValue: 640, imbuementTags: "magic-level" },
  { slug: "scarab-shell", name: "Scarab Shell", category: "IMBUEMENT", npcValue: 200, marketValue: 310, imbuementTags: "shielding" },
  { slug: "scarab-coin", name: "Scarab Coin", category: "VALUABLE", npcValue: 100, marketValue: 160 },
  { slug: "bonebeast-trophy", name: "Bonebeast Trophy", category: "VALUABLE", npcValue: 500, marketValue: 880 },
  { slug: "heroic-medal", name: "Heroic Medal", category: "VALUABLE", npcValue: 800, marketValue: 1250 },
  { slug: "small-ruby", name: "Small Ruby", category: "VALUABLE", npcValue: 250, marketValue: 320 },
  { slug: "widows-veil", name: "Widow's Veil", category: "IMBUEMENT", npcValue: 400, marketValue: 760, imbuementTags: "life-leech" },
  { slug: "werehyaena-nose", name: "Werehyaena Nose", category: "IMBUEMENT", npcValue: 500, marketValue: 900, imbuementTags: "life-leech" },
  { slug: "werehyaena-talisman", name: "Werehyaena Talisman", category: "VALUABLE", npcValue: 700, marketValue: 1150 },
  { slug: "glooth-bag", name: "Glooth Bag", category: "VALUABLE", npcValue: 250, marketValue: 430 },
  { slug: "glooth-steel", name: "Glooth Steel", category: "VALUABLE", npcValue: 500, marketValue: 850 },
  { slug: "demonic-essence", name: "Demonic Essence", category: "IMBUEMENT", npcValue: 1000, marketValue: 2600, imbuementTags: "critical" },
  { slug: "mystical-hourglass", name: "Mystical Hourglass", category: "VALUABLE", npcValue: 3000, marketValue: 4600 },
  { slug: "dragon-claw", name: "Dragon Claw", category: "IMBUEMENT", npcValue: 4000, marketValue: 5800, imbuementTags: "fire-damage" },
  { slug: "dragon-lord-trophy", name: "Dragon Lord Trophy", category: "VALUABLE", npcValue: 15000, marketValue: 21000 },
  { slug: "falcon-crest", name: "Falcon Crest", category: "IMBUEMENT", npcValue: 6000, marketValue: 9800, imbuementTags: "critical" },
  { slug: "falcon-feather", name: "Falcon Feather", category: "VALUABLE", npcValue: 3000, marketValue: 4700 },
  { slug: "mana-potion", name: "Mana Potion", category: "CONSUMABLE", npcValue: 50, marketValue: 50, isConsumable: true },
  { slug: "strong-mana-potion", name: "Strong Mana Potion", category: "CONSUMABLE", npcValue: 80, marketValue: 80, isConsumable: true },
  { slug: "strong-health-potion", name: "Strong Health Potion", category: "CONSUMABLE", npcValue: 100, marketValue: 100, isConsumable: true },
  { slug: "great-mana-potion", name: "Great Mana Potion", category: "CONSUMABLE", npcValue: 120, marketValue: 120, isConsumable: true },
  { slug: "ultimate-mana-potion", name: "Ultimate Mana Potion", category: "CONSUMABLE", npcValue: 200, marketValue: 200, isConsumable: true },
  { slug: "health-potion", name: "Health Potion", category: "CONSUMABLE", npcValue: 45, marketValue: 45, isConsumable: true },
  { slug: "great-health-potion", name: "Great Health Potion", category: "CONSUMABLE", npcValue: 180, marketValue: 180, isConsumable: true },
  { slug: "ultimate-health-potion", name: "Ultimate Health Potion", category: "CONSUMABLE", npcValue: 250, marketValue: 250, isConsumable: true },
  { slug: "supreme-health-potion", name: "Supreme Health Potion", category: "CONSUMABLE", npcValue: 350, marketValue: 350, isConsumable: true },
  { slug: "assassin-star", name: "Assassin Star", category: "CONSUMABLE", npcValue: 100, marketValue: 100, isConsumable: true },
  { slug: "avalanche-rune", name: "Avalanche Rune", category: "CONSUMABLE", npcValue: 57, marketValue: 57, isConsumable: true },
  { slug: "stone-shower-rune", name: "Stone Shower Rune", category: "CONSUMABLE", npcValue: 57, marketValue: 57, isConsumable: true },
  { slug: "thunderstorm-rune", name: "Thunderstorm Rune", category: "CONSUMABLE", npcValue: 47, marketValue: 47, isConsumable: true },
  { slug: "sudden-death-rune", name: "Sudden Death Rune", category: "CONSUMABLE", npcValue: 108, marketValue: 108, isConsumable: true },
  { slug: "ring-of-healing", name: "Ring of Healing", category: "EQUIPMENT", npcValue: 2000, marketValue: 2000, isConsumable: true },
  { slug: "life-ring", name: "Life Ring", category: "EQUIPMENT", npcValue: 900, marketValue: 900, isConsumable: true },
  { slug: "soft-boots", name: "Soft Boots", category: "EQUIPMENT", npcValue: 10000, marketValue: 9000 },
];

const EVENTS: StaticEventOption[] = [
  { id: "double-xp", name: "Double XP", kind: "XP", description: "Fim de semana de experiência dobrada." },
  { id: "double-loot", name: "Double Loot", kind: "LOOT", description: "Evento de loot dobrado." },
  { id: "rapid-respawn", name: "Rapid Respawn", kind: "RESPAWN", description: "Respawn acelerado em todos os mundos." },
  { id: "fire-starters", name: "Fire Starters", kind: "SEASONAL", description: "Evento sazonal com criaturas e recompensas especiais." },
];

export function getStaticHuntOptions(): StaticHuntOption[] {
  const bySlug = new Map(STATIC_CREATURES.map((c) => [c.slug, c]));
  return STATIC_HUNTS.map((hunt) => ({
    id: hunt.slug,
    slug: hunt.slug,
    name: hunt.name,
    city: hunt.city,
    minLevel: hunt.minLevel,
    maxLevel: hunt.maxLevel,
    creatures: hunt.creatures
      .map((slug) => {
        const creature = bySlug.get(slug);
        if (!creature) return null;
        return { id: creature.slug, name: creature.name, xp: creature.xp };
      })
      .filter((c): c is StaticCreatureRef => c !== null),
  }));
}

export function getStaticItemOptions(): StaticItemOption[] {
  return STATIC_ITEMS.map((item) => ({
    id: item.slug,
    name: item.name,
    npcValue: item.npcValue,
    marketValue: item.marketValue,
    category: item.category,
    isConsumable: Boolean(item.isConsumable),
  }));
}

export function getStaticEventOptions(): StaticEventOption[] {
  return EVENTS;
}

export function getStaticCreatureOptions(): StaticCreatureRef[] {
  return STATIC_CREATURES.map((creature) => ({ id: creature.slug, name: creature.name, xp: creature.xp }));
}

/**
 * Cards de hunt no formato CommunityHuntCard (src/features/community/queries.ts)
 * preenchidos apenas com dados estáticos — usado como fallback do catálogo
 * público quando o banco relacional não está configurado (sem sessões reais,
 * métricas zeradas, nenhuma invenção de números).
 */
export interface StaticHuntCard {
  slug: string;
  name: string;
  city: string;
  region: string | null;
  description: string;
  minLevel: number;
  maxLevel: number;
  difficulty: "EASY" | "MEDIUM" | "HARD" | "EXTREME";
  tags: string[];
  accent: string;
  sessionCount: number;
  eventCount: number;
  avgXpPerHour: number;
  avgBalancePerHour: number;
  avgSuppliesPerHour: number;
  avgLootPerHour: number;
  avgDurationMinutes: number;
  observedMinLevel: number;
  observedMaxLevel: number;
  vocations: string[];
  creatures: Array<{ slug: string; name: string }>;
  score: number;
}

export function getStaticHuntCards(): StaticHuntCard[] {
  const bySlug = new Map(STATIC_CREATURES.map((c) => [c.slug, c]));
  return STATIC_HUNTS.map((hunt) => ({
    slug: hunt.slug,
    name: hunt.name,
    city: hunt.city,
    region: null,
    description: hunt.description,
    minLevel: hunt.minLevel,
    maxLevel: hunt.maxLevel,
    difficulty: hunt.difficulty as StaticHuntCard["difficulty"],
    tags: hunt.tags,
    accent: hunt.accent,
    sessionCount: 0,
    eventCount: 0,
    avgXpPerHour: 0,
    avgBalancePerHour: 0,
    avgSuppliesPerHour: 0,
    avgLootPerHour: 0,
    avgDurationMinutes: 0,
    observedMinLevel: hunt.minLevel,
    observedMaxLevel: hunt.maxLevel,
    vocations: [],
    creatures: hunt.creatures
      .map((slug) => bySlug.get(slug))
      .filter((c): c is StaticCreatureSeed => Boolean(c))
      .map((c) => ({ slug: c.slug, name: c.name })),
    score: 0,
  }));
}
