/* eslint-disable no-console */
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";
import { computeSessionMetrics } from "../src/lib/metrics";

const db = new PrismaClient();

// ─────────────────────────────────────────────
// Helpers determinísticos
// ─────────────────────────────────────────────

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const baseNow = new Date();

function daysAgo(days: number, hour = 20, minute = 15): Date {
  const date = new Date(baseNow.getTime() - days * 86_400_000);
  date.setHours(hour, minute, 0, 0);
  return date;
}

// ─────────────────────────────────────────────
// Catálogo de itens
// ─────────────────────────────────────────────

const ITEMS = [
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
] as const;

// ─────────────────────────────────────────────
// Criaturas
// ─────────────────────────────────────────────

const CREATURES = [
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
] as const;

// ─────────────────────────────────────────────
// Hunts
// ─────────────────────────────────────────────

const HUNTS = [
  {
    slug: "mutated-tigers-yalahar",
    name: "Mutated Tigers",
    city: "Yalahar",
    region: "Arena & Zoo",
    minLevel: 50,
    maxLevel: 100,
    difficulty: "MEDIUM",
    accent: "#e8b056",
    tags: ["profit", "solo", "task"],
    description:
      "Respawn clássico de Yalahar com boa densidade e drops de imbuement. Rota circular pelos corredores da Arena, cuidando pulls duplos de tiger + rat.",
    creatures: ["mutated-tiger", "mutated-rat"],
    killRates: [["mutated-tiger", 290], ["mutated-rat", 90]],
    lootPool: ["sabretooth", "mutated-tiger-skin", "platinum-coin"],
  },
  {
    slug: "elves-shadowthorn",
    name: "Elves",
    city: "Venore",
    region: "Shadowthorn",
    minLevel: 30,
    maxLevel: 80,
    difficulty: "EASY",
    accent: "#5ec9a0",
    tags: ["low-level", "facc-adjacent", "profit"],
    description:
      "Shadowthorn é a porta de entrada para hunts de loot. Elf Arcanists exigem atenção, mas o custo de supplies é baixo e a rota é curta.",
    creatures: ["elf", "elf-scout", "elf-arcanist"],
    killRates: [["elf", 200], ["elf-scout", 140], ["elf-arcanist", 35]],
    lootPool: ["elvish-talisman", "elven-scouting-glass", "peacock-feather-fan", "elven-astral-observer"],
  },
  {
    slug: "ancient-scarabs-ankrahmun",
    name: "Ancient Scarabs",
    city: "Ankrahmun",
    region: "Mother of Scarabs Lair",
    minLevel: 80,
    maxLevel: 150,
    difficulty: "MEDIUM",
    accent: "#d9a05b",
    tags: ["xp", "task", "solo"],
    description:
      "Lair com corredores largos e spawn constante de scarabs e bonebeasts. XP estável, com picos quando o respawn está limpo.",
    creatures: ["ancient-scarab", "bonebeast"],
    killRates: [["ancient-scarab", 130], ["bonebeast", 40]],
    lootPool: ["scarab-shell", "scarab-coin", "bonebeast-trophy", "small-ruby"],
  },
  {
    slug: "hero-fortress-edron",
    name: "Hero Fortress",
    city: "Edron",
    region: "Hero Cave",
    minLevel: 100,
    maxLevel: 170,
    difficulty: "HARD",
    accent: "#cf7b5e",
    tags: ["profit", "duo", "task"],
    description:
      "Fortaleza de heróis com corredores apertados e pulls perigosos. Excelente loot por kill, mas exige controle de posição e utito bem cronometrado.",
    creatures: ["hero", "valkyrie"],
    killRates: [["hero", 95], ["valkyrie", 30]],
    lootPool: ["heroic-medal", "small-ruby", "platinum-coin"],
  },
  {
    slug: "wailing-widows-krailos",
    name: "Wailing Widows",
    city: "Krailos",
    region: "Widow Cave",
    minLevel: 90,
    maxLevel: 150,
    difficulty: "MEDIUM",
    accent: "#9b87f5",
    tags: ["profit", "solo", "imbuement"],
    description:
      "Caverna de widows com boa renda de itens de imbuement. Ideal para mages que querem sustain sem abrir mão de XP.",
    creatures: ["wailing-widow", "bonebeast"],
    killRates: [["wailing-widow", 150], ["bonebeast", 35]],
    lootPool: ["widows-veil", "bonebeast-trophy", "platinum-coin"],
  },
  {
    slug: "werehyenas-darashia",
    name: "Werehyenas",
    city: "Darashia",
    region: "Werehyaena Cave",
    minLevel: 130,
    maxLevel: 200,
    difficulty: "HARD",
    accent: "#d6a35e",
    tags: ["profit", "xp", "imbuement"],
    description:
      "Spawn denso com shaman e werehyaenas. Ótimo lucro por materiais de imbuement, mas o dano em área castiga quem não gerencia cooldowns.",
    creatures: ["werehyaena", "werehyaena-shaman"],
    killRates: [["werehyaena", 120], ["werehyaena-shaman", 45]],
    lootPool: ["werehyaena-nose", "werehyaena-talisman", "platinum-coin"],
  },
  {
    slug: "glooth-bandits-oramond",
    name: "Glooth Bandits",
    city: "Oramond",
    region: "West Glooth Factory",
    minLevel: 150,
    maxLevel: 250,
    difficulty: "HARD",
    accent: "#7ec08a",
    tags: ["profit", "xp", "solo"],
    description:
      "O clássico da renda em Oramond. Bandits pagam bem, mas o respawn exige limpeza rápida para manter o ritmo de XP.",
    creatures: ["glooth-bandit", "glooth-brigand", "glooth-punk"],
    killRates: [["glooth-bandit", 115], ["glooth-brigand", 55], ["glooth-punk", 35]],
    lootPool: ["glooth-bag", "glooth-steel", "platinum-coin"],
  },
  {
    slug: "grim-reapers-drefia",
    name: "Grim Reapers",
    city: "Drefia",
    region: "Crypt",
    minLevel: 180,
    maxLevel: 300,
    difficulty: "EXTREME",
    accent: "#b78ad9",
    tags: ["xp", "high-risk", "solo"],
    description:
      "Hunt de XP agressiva e waste alto. Grim Reapers punem erro de posicionamento; o foco é não perder uptime de dano.",
    creatures: ["grim-reaper", "nightmare"],
    killRates: [["grim-reaper", 48], ["nightmare", 26]],
    lootPool: ["demonic-essence", "mystical-hourglass", "platinum-coin"],
  },
  {
    slug: "dragon-lords-darashia",
    name: "Dragon Lords",
    city: "Darashia",
    region: "Dragon Lair",
    minLevel: 100,
    maxLevel: 180,
    difficulty: "MEDIUM",
    accent: "#e08358",
    tags: ["profit", "task", "solo"],
    description:
      "Lair tradicional com dragões e dragon lords. Boa opção de profit estável para paladins e knights de level médio.",
    creatures: ["dragon-lord", "dragon"],
    killRates: [["dragon-lord", 55], ["dragon", 35]],
    lootPool: ["dragon-claw", "dragon-lord-trophy", "small-ruby", "platinum-coin"],
  },
  {
    slug: "falcon-bastion-edron",
    name: "Falcon Bastion",
    city: "Edron",
    region: "Falcon Bastion",
    minLevel: 250,
    maxLevel: 400,
    difficulty: "EXTREME",
    accent: "#e8c66a",
    tags: ["profit", "xp", "endgame"],
    description:
      "Endgame de Edron com Falcon Knights e Commanders. Loot de alto valor por kill e XP altíssimo, ao custo de supplies pesados.",
    creatures: ["falcon-knight", "falcon-commander"],
    killRates: [["falcon-knight", 62], ["falcon-commander", 22]],
    lootPool: ["falcon-crest", "falcon-feather", "crystal-coin", "platinum-coin"],
  },
] as const;

// ─────────────────────────────────────────────
// Eventos, usuários e personagens
// ─────────────────────────────────────────────

const EVENTS = [
  { slug: "double-xp", name: "Double XP", kind: "XP", description: "Fim de semana de experiência dobrada." },
  { slug: "double-loot", name: "Double Loot", kind: "LOOT", description: "Evento de loot dobrado." },
  { slug: "rapid-respawn", name: "Rapid Respawn", kind: "RESPAWN", description: "Respawn acelerado em todos os mundos." },
  { slug: "fire-starters", name: "Fire Starters", kind: "SEASONAL", description: "Evento sazonal com criaturas e recompensas especiais." },
];

interface UserSeed {
  email: string;
  name: string;
  bio?: string;
  isDemo?: boolean;
}

const USERS: UserSeed[] = [
  { email: "demo@huntledger.gg", name: "Demo Hunter", bio: "Conta de demonstração com histórico completo.", isDemo: true },
  { email: "caio@huntledger.gg", name: "Caio M.", bio: "Knight de Yalahar. Profit acima de tudo." },
  { email: "ana@huntledger.gg", name: "Ana P.", bio: "Paladin, tasks e hunts solo." },
  { email: "pedro@huntledger.gg", name: "Pedro L.", bio: "Sorcerer de Oramond." },
  { email: "marina@huntledger.gg", name: "Marina R.", bio: "Druid, gosto de testar rotações." },
  { email: "lucas@huntledger.gg", name: "Lucas F.", bio: "Voltando ao Tibia depois de anos." },
  { email: "nina@huntledger.gg", name: "Nina V.", bio: "MS 200+, caçando XP sem medo do waste." },
  { email: "rex@huntledger.gg", name: "Rex A.", bio: "Endgame paladin. Falcon todos os dias." },
  { email: "ogrim@huntledger.gg", name: "Ogrim", bio: "Knight 165 farmando glooth." },
  { email: "vesper@huntledger.gg", name: "Vesper", bio: "ED 190, apaixonada por grim reapers." },
];

interface CharacterSeed {
  email: string;
  name: string;
  vocation: "KNIGHT" | "PALADIN" | "SORCERER" | "DRUID";
  level: number;
  melee: number;
  distance: number;
  magicLevel: number;
  shielding: number;
  promoted: boolean;
  accountType: "FREE" | "PREMIUM";
  world: string;
}

const CHARACTERS: CharacterSeed[] = [
  { email: "demo@huntledger.gg", name: "Borin Ironfoot", vocation: "KNIGHT", level: 82, melee: 96, distance: 18, magicLevel: 6, shielding: 88, promoted: true, accountType: "PREMIUM", world: "Antica" },
  { email: "demo@huntledger.gg", name: "Lyra Swiftarrow", vocation: "PALADIN", level: 118, distance: 110, melee: 22, magicLevel: 26, shielding: 92, promoted: true, accountType: "PREMIUM", world: "Antica" },
  { email: "demo@huntledger.gg", name: "Mirella Frost", vocation: "DRUID", level: 156, distance: 20, melee: 14, magicLevel: 94, shielding: 34, promoted: true, accountType: "PREMIUM", world: "Antica" },
  { email: "caio@huntledger.gg", name: "Kazordoon Vanguard", vocation: "KNIGHT", level: 78, melee: 94, distance: 16, magicLevel: 5, shielding: 86, promoted: true, accountType: "PREMIUM", world: "Antica" },
  { email: "ana@huntledger.gg", name: "Sylvanas Swift", vocation: "PALADIN", level: 95, distance: 96, melee: 20, magicLevel: 22, shielding: 84, promoted: true, accountType: "PREMIUM", world: "Antica" },
  { email: "pedro@huntledger.gg", name: "Ignis Pyre", vocation: "SORCERER", level: 140, distance: 18, melee: 12, magicLevel: 82, shielding: 30, promoted: true, accountType: "PREMIUM", world: "Antica" },
  { email: "marina@huntledger.gg", name: "Thalia Grove", vocation: "DRUID", level: 110, distance: 22, melee: 14, magicLevel: 74, shielding: 32, promoted: true, accountType: "PREMIUM", world: "Antica" },
  { email: "lucas@huntledger.gg", name: "Rook Slayer", vocation: "KNIGHT", level: 55, melee: 72, distance: 14, magicLevel: 4, shielding: 68, promoted: false, accountType: "FREE", world: "Antica" },
  { email: "nina@huntledger.gg", name: "Arcanist Nyx", vocation: "SORCERER", level: 210, distance: 20, melee: 12, magicLevel: 108, shielding: 36, promoted: true, accountType: "PREMIUM", world: "Antica" },
  { email: "rex@huntledger.gg", name: "Falconer Rex", vocation: "PALADIN", level: 250, distance: 124, melee: 24, magicLevel: 32, shielding: 104, promoted: true, accountType: "PREMIUM", world: "Antica" },
  { email: "ogrim@huntledger.gg", name: "Ogrim Stoneheart", vocation: "KNIGHT", level: 165, melee: 112, distance: 18, magicLevel: 8, shielding: 110, promoted: true, accountType: "PREMIUM", world: "Antica" },
  { email: "vesper@huntledger.gg", name: "Vesper Nightwind", vocation: "DRUID", level: 190, distance: 22, melee: 14, magicLevel: 100, shielding: 36, promoted: true, accountType: "PREMIUM", world: "Antica" },
];

// ─────────────────────────────────────────────
// Sets, imbuements e rotações
// ─────────────────────────────────────────────

const SETS = {
  knight55: { weapon: "Fire Sword", helmet: "Crusader Helmet", armor: "Knight Armor", legs: "Knight Legs", boots: "Leather Boots", shield: "Dwarven Shield", amulet: "Bronze Amulet", ring: "Life Ring" },
  knight80: { weapon: "Magic Sword", helmet: "Zaoan Helmet", armor: "Magic Plate Armor", legs: "Zaoan Legs", boots: "Guardian Boots", shield: "Mastermind Shield", amulet: "Platinum Amulet", ring: "Ring of Healing" },
  knight165: { weapon: "Emerald Sword", helmet: "Zaoan Helmet", armor: "Prismatic Armor", legs: "Prismatic Legs", boots: "Guardian Boots", shield: "Ornate Shield", amulet: "Gearwheel Chain", ring: "Ring of Healing" },
  paladin95: { weapon: "Composite Hornbow", helmet: "Zaoan Helmet", armor: "Master Archer's Armor", legs: "Yalahari Leg Piece", boots: "Draken Boots", shield: "Quiver", amulet: "Platinum Amulet", ring: "Life Ring" },
  paladin118: { weapon: "Rift Bow", helmet: "Elite Draken Helmet", armor: "Master Archer's Armor", legs: "Yalahari Leg Piece", boots: "Draken Boots", shield: "Quiver", amulet: "Platinum Amulet", ring: "Ring of Healing" },
  paladin250: { weapon: "Cat's Eye Crossbow", helmet: "Falcon Coif", armor: "Falcon Plate", legs: "Falcon Greaves", boots: "Falcon Boots", shield: "Quiver", amulet: "Falcon Pendant", ring: "Ring of Healing" },
  sorcerer140: { weapon: "Wand of Voodoo", helmet: "Yalahari Mask", armor: "Gill Coat", legs: "Gill Legs", boots: "Oriental Shoes", shield: "Spellbook of Warding", amulet: "Platinum Amulet", ring: "Ring of Healing" },
  sorcerer210: { weapon: "Wand of Mayhem", helmet: "Falcon Circlet", armor: "Falcon Robe", legs: "Falcon Legs", boots: "Falcon Boots", shield: "Spellbook of Vigilance", amulet: "Falcon Pendant", ring: "Ring of Healing" },
  druid110: { weapon: "Glacier Rod", helmet: "Yalahari Mask", armor: "Gill Coat", legs: "Gill Legs", boots: "Oriental Shoes", shield: "Spellbook of Warding", amulet: "Platinum Amulet", ring: "Ring of Healing" },
  druid156: { weapon: "Rod of Mayhem", helmet: "Yalahari Mask", armor: "Gill Coat", legs: "Gill Legs", boots: "Oriental Shoes", shield: "Spellbook of Warding", amulet: "Gearwheel Chain", ring: "Ring of Healing" },
  druid190: { weapon: "Rod of Mayhem", helmet: "Falcon Circlet", armor: "Falcon Robe", legs: "Falcon Legs", boots: "Falcon Boots", shield: "Spellbook of Vigilance", amulet: "Falcon Pendant", ring: "Ring of Healing" },
} as const;

const IMBUEMENT_SETS = {
  KNIGHT: [
    { slot: "weapon", type: "critical", tier: "POWERFUL" },
    { slot: "weapon", type: "mana-leech", tier: "INTRICATE" },
    { slot: "weapon", type: "life-leech", tier: "INTRICATE" },
  ],
  PALADIN: [
    { slot: "weapon", type: "critical", tier: "POWERFUL" },
    { slot: "weapon", type: "mana-leech", tier: "INTRICATE" },
    { slot: "helmet", type: "distance", tier: "INTRICATE" },
  ],
  SORCERER: [
    { slot: "weapon", type: "critical", tier: "POWERFUL" },
    { slot: "helmet", type: "mana-leech", tier: "INTRICATE" },
    { slot: "armor", type: "fire-damage", tier: "POWERFUL" },
  ],
  DRUID: [
    { slot: "weapon", type: "critical", tier: "POWERFUL" },
    { slot: "helmet", type: "mana-leech", tier: "INTRICATE" },
    { slot: "armor", type: "ice-damage", tier: "POWERFUL" },
  ],
} as const;

const ROTATIONS = {
  KNIGHT: ["exori mas", "exori min", "exori ico", "exori", "utani hur", "utito tempo"],
  PALADIN: ["exori con", "exori san", "exori gran con", "utani hur", "utito tempo san", "exura gran san"],
  SORCERER: ["exori vis", "exori frigo", "exori gran", "exevo gran mas vis", "utani hur", "exura vita"],
  DRUID: ["exori frigo", "exori tera", "exori gran frigo", "exevo gran mas frigo", "utani hur", "exura gran"],
} as const;

const PULLS = [
  "Puxando 2–3 criaturas por vez, sem encostar no corredor principal.",
  "Rota circular com utani hur entre packs; evito pull duplo de ranged.",
  "Limpo o corredor de trás para frente para não perder respawn.",
  "Puxo packs maiores quando o utito está pronto e recuo para o corredor.",
];

const NOTES = [
  "Sessão limpa, sem mortes. Uptime alto e poucas pausas.",
  "Tive que esperar respawn em dois momentos; ainda assim o ritmo ficou bom.",
  "Gastei mais potions que o normal por causa de um pull duplo.",
  "Testei uma rotação mais agressiva e senti diferença no dano sustentado.",
  "Boa sessão para comparar: mesmo local, set e foco diferentes.",
  "Stamina não estava cheia, então o XP/h ficou abaixo do potencial.",
  "Loot acima da média por causa de dois drops de imbuement.",
  "Sem waste relevante; supplies ficaram dentro do esperado.",
];

interface SessionPlan {
  title?: string;
  email: string;
  character: string;
  hunt: string;
  daysAgo: number;
  hour?: number;
  durationMinutes: number;
  xpPerHour: number;
  balancePerHour: number;
  staminaPercent?: 100 | 150;
  visibility: "PUBLIC" | "PRIVATE";
  event?: string;
  imbuements?: boolean;
  set: keyof typeof SETS;
  lootRule?: "ALL" | "VALUABLES" | "IMBUEMENT";
  rotation?: string[];
  source?: "MANUAL" | "IMPORT";
  supplyFactor?: number;
  notes?: string;
  strategyNotes?: string;
  pulls?: string;
}

const SESSION_PLANS: SessionPlan[] = [
  // Demo — par para o comparador
  {
    title: "Mutated Tigers — set antigo, sem imbue",
    email: "demo@huntledger.gg",
    character: "Borin Ironfoot",
    hunt: "mutated-tigers-yalahar",
    daysAgo: 31,
    durationMinutes: 95,
    xpPerHour: 268_000,
    balancePerHour: 46_000,
    visibility: "PRIVATE",
    set: "knight80",
    source: "MANUAL",
    notes: "Base de comparação: sem imbuements e rotação antiga, usando exori ico e exori hur.",
    strategyNotes: "Sem crit, o dano em área caía bastante. Segurei mais tempo em pulls pequenos.",
    pulls: "Pulls de 2 criaturas, evitando a sala central.",
    rotation: ["exori ico", "exori hur", "exori", "utani hur"],
  },
  {
    title: "Mutated Tigers — pós-imbue e rotação nova",
    email: "demo@huntledger.gg",
    character: "Borin Ironfoot",
    hunt: "mutated-tigers-yalahar",
    daysAgo: 5,
    durationMinutes: 88,
    xpPerHour: 384_000,
    balancePerHour: 96_000,
    visibility: "PUBLIC",
    imbuements: true,
    set: "knight80",
    source: "IMPORT",
    staminaPercent: 150,
    notes: "Mesmo respawn, agora com crit + leech e rotação com exori mas. Comparação direta com a sessão de 31 dias atrás.",
    strategyNotes: "Com mana leech, consegui manter utito e exori mas em quase todos os packs.",
    pulls: "Pulls de 3–4 criaturas no corredor externo, recuando para não tomar ranged.",
    rotation: ROTATIONS.KNIGHT as unknown as string[],
  },
  {
    email: "demo@huntledger.gg",
    character: "Borin Ironfoot",
    hunt: "elves-shadowthorn",
    daysAgo: 24,
    durationMinutes: 46,
    xpPerHour: 152_000,
    balancePerHour: 33_000,
    visibility: "PRIVATE",
    set: "knight80",
    lootRule: "VALUABLES",
    notes: "Run curta para testar a rota nova em Shadowthorn.",
  },
  {
    email: "demo@huntledger.gg",
    character: "Lyra Swiftarrow",
    hunt: "dragon-lords-darashia",
    daysAgo: 18,
    durationMinutes: 70,
    xpPerHour: 365_000,
    balancePerHour: 52_000,
    visibility: "PRIVATE",
    imbuements: true,
    set: "paladin118",
    lootRule: "VALUABLES",
    notes: "Dragon Lords com bow novo. Loot estável e pouca necessidade de exura gran san.",
  },
  {
    email: "demo@huntledger.gg",
    character: "Lyra Swiftarrow",
    hunt: "hero-fortress-edron",
    daysAgo: 12,
    durationMinutes: 76,
    xpPerHour: 318_000,
    balancePerHour: 58_000,
    visibility: "PRIVATE",
    set: "paladin118",
    notes: "Hero Fortress exige cuidado com os corredores. Vale testar com quiver diferente.",
  },
  {
    email: "demo@huntledger.gg",
    character: "Mirella Frost",
    hunt: "glooth-bandits-oramond",
    daysAgo: 9,
    durationMinutes: 72,
    xpPerHour: 585_000,
    balancePerHour: 145_000,
    visibility: "PUBLIC",
    imbuements: true,
    set: "druid156",
    staminaPercent: 150,
    notes: "Glooth com green stamina. Balance excelente e XP consistente.",
  },
  {
    email: "demo@huntledger.gg",
    character: "Mirella Frost",
    hunt: "grim-reapers-drefia",
    daysAgo: 3,
    durationMinutes: 61,
    xpPerHour: 742_000,
    balancePerHour: -28_000,
    visibility: "PRIVATE",
    imbuements: true,
    set: "druid156",
    lootRule: "IMBUEMENT",
    notes: "Sessão de waste controlado para XP. Grim Reaper é punishing sem sio.",
  },

  // Comunidade — Mutated Tigers
  {
    email: "lucas@huntledger.gg", character: "Rook Slayer", hunt: "mutated-tigers-yalahar", daysAgo: 26,
    durationMinutes: 68, xpPerHour: 208_000, balancePerHour: 71_000, visibility: "PUBLIC", set: "knight55",
    source: "IMPORT", lootRule: "ALL", notes: "Primeira sessão com o set novo. Sem imbue ainda.",
  },
  {
    email: "caio@huntledger.gg", character: "Kazordoon Vanguard", hunt: "mutated-tigers-yalahar", daysAgo: 21,
    durationMinutes: 82, xpPerHour: 331_000, balancePerHour: 84_000, visibility: "PUBLIC", imbuements: true,
    set: "knight80", source: "IMPORT", notes: "Rota com exori mas desde o primeiro pack. Loot de sabretooth ajudou.",
  },
  {
    email: "ana@huntledger.gg", character: "Sylvanas Swift", hunt: "mutated-tigers-yalahar", daysAgo: 16,
    durationMinutes: 90, xpPerHour: 254_000, balancePerHour: 47_000, visibility: "PUBLIC", set: "paladin95",
    source: "IMPORT", lootRule: "VALUABLES", notes: "Paladin no respawn de tigers: XP menor, mas supplies baixos.",
  },
  {
    email: "marina@huntledger.gg", character: "Thalia Grove", hunt: "mutated-tigers-yalahar", daysAgo: 11,
    durationMinutes: 64, xpPerHour: 296_000, balancePerHour: 39_000, visibility: "PUBLIC", imbuements: true,
    set: "druid110", source: "IMPORT", notes: "Avalanche funciona bem, mas o waste sobe rápido.",
  },
  {
    email: "caio@huntledger.gg", character: "Kazordoon Vanguard", hunt: "mutated-tigers-yalahar", daysAgo: 4,
    durationMinutes: 60, xpPerHour: 612_000, balancePerHour: 88_000, visibility: "PUBLIC", imbuements: true,
    set: "knight80", source: "IMPORT", event: "double-xp", staminaPercent: 150,
    notes: "Double XP: mesmo respawn, foco total em uptime. Sessão de evento, não entra na média padrão.",
  },

  // Elves
  {
    email: "lucas@huntledger.gg", character: "Rook Slayer", hunt: "elves-shadowthorn", daysAgo: 38,
    durationMinutes: 52, xpPerHour: 161_000, balancePerHour: 36_000, visibility: "PUBLIC", set: "knight55",
    source: "IMPORT", notes: "Voltando a jogar: Shadowthorn é ótima para retomar o ritmo.",
  },
  {
    email: "marina@huntledger.gg", character: "Thalia Grove", hunt: "elves-shadowthorn", daysAgo: 15,
    durationMinutes: 44, xpPerHour: 143_000, balancePerHour: 21_000, visibility: "PUBLIC", set: "druid110",
    source: "MANUAL", notes: "Teste de rota em Shadowthorn. Não é a hunt mais eficiente no level, mas é barata.",
  },
  {
    email: "lucas@huntledger.gg", character: "Rook Slayer", hunt: "elves-shadowthorn", daysAgo: 2,
    durationMinutes: 58, xpPerHour: 184_000, balancePerHour: 78_000, visibility: "PUBLIC", set: "knight55",
    source: "IMPORT", event: "double-loot", notes: "Double Loot em Shadowthorn. Sessão de evento separada da média.",
  },

  // Ancient Scarabs
  {
    email: "caio@huntledger.gg", character: "Kazordoon Vanguard", hunt: "ancient-scarabs-ankrahmun", daysAgo: 29,
    durationMinutes: 74, xpPerHour: 301_000, balancePerHour: 42_000, visibility: "PUBLIC", imbuements: true,
    set: "knight80", source: "IMPORT", notes: "Scarabs com utito. Cuidado com bonebeast no corredor estreito.",
  },
  {
    email: "pedro@huntledger.gg", character: "Ignis Pyre", hunt: "ancient-scarabs-ankrahmun", daysAgo: 20,
    durationMinutes: 58, xpPerHour: 522_000, balancePerHour: -22_000, visibility: "PUBLIC", imbuements: true,
    set: "sorcerer140", source: "IMPORT", lootRule: "VALUABLES", notes: "XP alto, waste acima do planejado. Vale testar thunderstorm.",
  },
  {
    email: "marina@huntledger.gg", character: "Thalia Grove", hunt: "ancient-scarabs-ankrahmun", daysAgo: 8,
    durationMinutes: 66, xpPerHour: 411_000, balancePerHour: 6_000, visibility: "PUBLIC", imbuements: true,
    set: "druid110", source: "IMPORT", notes: "Quase zero waste. Boa referência para druid de level 110.",
  },
  {
    email: "marina@huntledger.gg", character: "Thalia Grove", hunt: "ancient-scarabs-ankrahmun", daysAgo: 1,
    durationMinutes: 60, xpPerHour: 564_000, balancePerHour: 34_000, visibility: "PUBLIC", imbuements: true,
    set: "druid110", source: "IMPORT", event: "rapid-respawn", notes: "Rapid respawn: spawn não parava. Sessão de evento.",
  },

  // Hero Fortress
  {
    email: "ogrim@huntledger.gg", character: "Ogrim Stoneheart", hunt: "hero-fortress-edron", daysAgo: 23,
    durationMinutes: 88, xpPerHour: 452_000, balancePerHour: 96_000, visibility: "PUBLIC", imbuements: true,
    set: "knight165", source: "IMPORT", notes: "Hero Fortress com set de 165. Loot de medal puxa o profit.",
  },
  {
    email: "ana@huntledger.gg", character: "Sylvanas Swift", hunt: "hero-fortress-edron", daysAgo: 13,
    durationMinutes: 72, xpPerHour: 309_000, balancePerHour: 54_000, visibility: "PUBLIC", set: "paladin95",
    source: "IMPORT", lootRule: "VALUABLES", notes: "Paladin 95 em Hero: seguro, mas o XP não é o foco.",
  },

  // Wailing Widows
  {
    email: "marina@huntledger.gg", character: "Thalia Grove", hunt: "wailing-widows-krailos", daysAgo: 27,
    durationMinutes: 56, xpPerHour: 384_000, balancePerHour: 29_000, visibility: "PUBLIC", imbuements: true,
    set: "druid110", source: "IMPORT", notes: "Widows com stone shower. Drops de veil mantêm o balance positivo.",
  },
  {
    email: "caio@huntledger.gg", character: "Kazordoon Vanguard", hunt: "wailing-widows-krailos", daysAgo: 6,
    durationMinutes: 62, xpPerHour: 287_000, balancePerHour: 64_000, visibility: "PUBLIC", imbuements: true,
    set: "knight80", source: "IMPORT", notes: "Knight em widows: XP menor, loot melhor que o esperado.",
  },

  // Werehyenas
  {
    email: "ogrim@huntledger.gg", character: "Ogrim Stoneheart", hunt: "werehyenas-darashia", daysAgo: 32,
    durationMinutes: 86, xpPerHour: 524_000, balancePerHour: 132_000, visibility: "PUBLIC", imbuements: true,
    set: "knight165", source: "IMPORT", notes: "Werehyenas com exori mas. Imbuement de life leech segura bem o shaman.",
  },
  {
    email: "pedro@huntledger.gg", character: "Ignis Pyre", hunt: "werehyenas-darashia", daysAgo: 17,
    durationMinutes: 68, xpPerHour: 607_000, balancePerHour: -18_000, visibility: "PUBLIC", imbuements: true,
    set: "sorcerer140", source: "IMPORT", lootRule: "IMBUEMENT", notes: "XP muito bom, waste controlado. Depende de não errar posição.",
  },
  {
    email: "ogrim@huntledger.gg", character: "Ogrim Stoneheart", hunt: "werehyenas-darashia", daysAgo: 0,
    durationMinutes: 60, xpPerHour: 912_000, balancePerHour: 128_000, visibility: "PUBLIC", imbuements: true,
    set: "knight165", source: "IMPORT", event: "double-xp", staminaPercent: 150,
    notes: "Double XP + green stamina. Não usar como média padrão de werehyenas.",
  },

  // Glooth Bandits
  {
    email: "ogrim@huntledger.gg", character: "Ogrim Stoneheart", hunt: "glooth-bandits-oramond", daysAgo: 19,
    durationMinutes: 94, xpPerHour: 641_000, balancePerHour: 188_000, visibility: "PUBLIC", imbuements: true,
    set: "knight165", source: "IMPORT", notes: "Glooth com rota completa. Profit consistente por bandit.",
  },
  {
    email: "pedro@huntledger.gg", character: "Ignis Pyre", hunt: "glooth-bandits-oramond", daysAgo: 10,
    durationMinutes: 63, xpPerHour: 719_000, balancePerHour: 91_000, visibility: "PUBLIC", imbuements: true,
    set: "sorcerer140", source: "IMPORT", notes: "Mage em glooth: XP superior, supplies também. Vale comparar com knight.",
  },

  // Grim Reapers
  {
    email: "nina@huntledger.gg", character: "Arcanist Nyx", hunt: "grim-reapers-drefia", daysAgo: 25,
    durationMinutes: 71, xpPerHour: 1_052_000, balancePerHour: -58_000, visibility: "PUBLIC", imbuements: true,
    set: "sorcerer210", source: "IMPORT", lootRule: "IMBUEMENT", notes: "XP puro. Waste alto é esperado; foco em não perder uptime.",
  },
  {
    email: "vesper@huntledger.gg", character: "Vesper Nightwind", hunt: "grim-reapers-drefia", daysAgo: 14,
    durationMinutes: 64, xpPerHour: 858_000, balancePerHour: -24_000, visibility: "PUBLIC", imbuements: true,
    set: "druid190", source: "IMPORT", lootRule: "IMBUEMENT", notes: "Grim com rod of mayhem. Dano em área melhor que o esperado.",
  },

  // Dragon Lords
  {
    email: "ana@huntledger.gg", character: "Sylvanas Swift", hunt: "dragon-lords-darashia", daysAgo: 22,
    durationMinutes: 61, xpPerHour: 329_000, balancePerHour: 44_000, visibility: "PUBLIC", set: "paladin95",
    source: "IMPORT", notes: "Dragon Lords com composite hornbow. Hunt clássica e estável.",
  },
  {
    email: "ogrim@huntledger.gg", character: "Ogrim Stoneheart", hunt: "dragon-lords-darashia", daysAgo: 7,
    durationMinutes: 67, xpPerHour: 398_000, balancePerHour: 73_000, visibility: "PUBLIC", imbuements: true,
    set: "knight165", source: "IMPORT", notes: "Teste de sword nova em Dragon Lords. Bom para profit, XP moderado.",
  },

  // Falcon Bastion
  {
    email: "rex@huntledger.gg", character: "Falconer Rex", hunt: "falcon-bastion-edron", daysAgo: 30,
    durationMinutes: 89, xpPerHour: 1_148_000, balancePerHour: 182_000, visibility: "PUBLIC", imbuements: true,
    set: "paladin250", source: "IMPORT", notes: "Endgame. Falcon crest é o drop que decide a sessão.",
  },
  {
    email: "nina@huntledger.gg", character: "Arcanist Nyx", hunt: "falcon-bastion-edron", daysAgo: 12,
    durationMinutes: 76, xpPerHour: 1_246_000, balancePerHour: 62_000, visibility: "PUBLIC", imbuements: true,
    set: "sorcerer210", source: "IMPORT", lootRule: "IMBUEMENT", notes: "Falcon como mage: XP absurdo, sustento depende de leech.",
  },
  {
    email: "rex@huntledger.gg", character: "Falconer Rex", hunt: "falcon-bastion-edron", daysAgo: 1,
    durationMinutes: 90, xpPerHour: 1_820_000, balancePerHour: 194_000, visibility: "PUBLIC", imbuements: true,
    set: "paladin250", source: "IMPORT", event: "double-xp", staminaPercent: 150,
    notes: "Double XP em Falcon. Sessão de evento, fora da média padrão.",
  },
];

// ─────────────────────────────────────────────
// Seed
// ─────────────────────────────────────────────

async function main() {
  console.log("Limpando banco...");
  await db.huntSession.deleteMany();
  await db.huntRoute.deleteMany();
  await db.waypoint.deleteMany();
  await db.mapRegion.deleteMany();
  await db.huntLocationCreature.deleteMany();
  await db.creatureDrop.deleteMany();
  await db.sessionCreature.deleteMany();
  await db.sessionItem.deleteMany();
  await db.sessionSupply.deleteMany();
  await db.huntSessionEvent.deleteMany();
  await db.gameEvent.deleteMany();
  await db.item.deleteMany();
  await db.creature.deleteMany();
  await db.huntLocation.deleteMany();
  await db.character.deleteMany();
  await db.authSession.deleteMany();
  await db.user.deleteMany();

  console.log("Criando itens...");
  const itemBySlug = new Map<string, { id: string; name: string; npcValue: number; marketValue: number | null }>();
  for (const item of ITEMS) {
    const created = await db.item.create({
      data: {
        slug: item.slug,
        name: item.name,
        category: item.category,
        npcValue: item.npcValue,
        marketValue: item.marketValue,
        imbuementTags: "imbuementTags" in item ? item.imbuementTags : "",
        isConsumable: "isConsumable" in item ? item.isConsumable : false,
        notes: "notes" in item ? item.notes : null,
      },
    });
    itemBySlug.set(created.slug, {
      id: created.id,
      name: created.name,
      npcValue: created.npcValue,
      marketValue: created.marketValue,
    });
  }

  console.log("Criando criaturas...");
  const creatureBySlug = new Map<string, { id: string; name: string; xp: number }>();
  for (const creature of CREATURES) {
    const created = await db.creature.create({
      data: {
        slug: creature.slug,
        name: creature.name,
        hp: creature.hp,
        xp: creature.xp,
        weaknessesJson: JSON.stringify(creature.weaknesses),
        immunitiesJson: "[]",
        notes:
          creature.slug === "mutated-tiger"
            ? "Dados de HP, experiência, resistência elemental e loot consultados em https://tibiamobile.com/wiki/monsters/mutated-tiger/. A página não informa versão/data; confirme no jogo antes de tratar como valor atual."
            : "Dados demonstrativos; atributos e loot ainda precisam de conferência em fonte atualizada.",
        drops: {
          create: creature.drops
            .filter((slug) => itemBySlug.has(slug))
            .map((slug) => ({ itemId: itemBySlug.get(slug)!.id })),
        },
      },
    });
    creatureBySlug.set(created.slug, { id: created.id, name: created.name, xp: created.xp });
  }

  console.log("Criando hunts...");
  const huntBySlug = new Map<
    string,
    { id: string; slug: string; name: string; killRates: readonly (readonly [string, number])[]; lootPool: readonly string[] }
  >();
  for (const hunt of HUNTS) {
    const created = await db.huntLocation.create({
      data: {
        slug: hunt.slug,
        name: hunt.name,
        city: hunt.city,
        region: hunt.region,
        minLevel: hunt.minLevel,
        maxLevel: hunt.maxLevel,
        description: hunt.description,
        difficulty: hunt.difficulty,
        tagsJson: JSON.stringify(hunt.tags),
        accent: hunt.accent,
        creatures: {
          create: hunt.creatures
            .filter((slug) => creatureBySlug.has(slug))
            .map((slug) => ({ creatureId: creatureBySlug.get(slug)!.id })),
        },
      },
    });
    huntBySlug.set(created.slug, {
      id: created.id,
      slug: created.slug,
      name: created.name,
      killRates: hunt.killRates,
      lootPool: hunt.lootPool,
    });
  }

  console.log("Criando eventos...");
  const eventBySlug = new Map<string, { id: string; name: string }>();
  for (const event of EVENTS) {
    const created = await db.gameEvent.create({
      data: {
        slug: event.slug,
        name: event.name,
        kind: event.kind,
        description: event.description,
        startsAt: daysAgo(2, 12, 0),
        endsAt: daysAgo(-2, 12, 0),
      },
    });
    eventBySlug.set(created.slug, { id: created.id, name: created.name });
  }

  console.log("Criando mapa (V3-ready)...");
  const mapRegions = [
    {
      slug: "yalahar",
      name: "Yalahar",
      city: "Yalahar",
      description: "Arena & Zoo Quarter de Yalahar — respawn de Mutated Tigers (coordenadas reais do mapa Tibia, superfície z=7).",
      waypoints: [
        { name: "Arena — entrada", x: 32803, y: 31234, z: 7, kind: "ENTRANCE", hunt: "mutated-tigers-yalahar" },
        { name: "Arena — corredor norte", x: 32818, y: 31222, z: 7, kind: "SPAWN", hunt: "mutated-tigers-yalahar" },
        { name: "Zoo — tigers", x: 32837, y: 31248, z: 7, kind: "SPAWN", hunt: "mutated-tigers-yalahar" },
      ],
    },
    {
      slug: "edron",
      name: "Edron",
      city: "Edron",
      description: "Mapa base para rotas de Hero Fortress e Falcon Bastion.",
      waypoints: [
        { name: "Hero Fortress — entrada", x: 33212, y: 31630, z: 12, kind: "ENTRANCE", hunt: "hero-fortress-edron" },
        { name: "Falcon Bastion — entrada", x: 33341, y: 31266, z: 14, kind: "ENTRANCE", hunt: "falcon-bastion-edron" },
      ],
    },
  ];
  for (const region of mapRegions) {
    const created = await db.mapRegion.create({
      data: {
        slug: region.slug,
        name: region.name,
        city: region.city,
        description: region.description,
        boundsJson: JSON.stringify({ minX: 32000, maxX: 34000, minY: 31000, maxY: 32600, minZ: 5, maxZ: 15 }),
        waypoints: {
          create: region.waypoints.map((waypoint) => ({
            name: waypoint.name,
            x: waypoint.x,
            y: waypoint.y,
            z: waypoint.z,
            kind: waypoint.kind,
            huntLocationId: huntBySlug.get(waypoint.hunt ?? "")?.id,
          })),
        },
      },
    });
    if (region.slug === "yalahar") {
      await db.huntRoute.create({
        data: {
          huntLocationId: huntBySlug.get("mutated-tigers-yalahar")!.id,
          name: "Rota principal — Tigers",
          description: "Rota circular pela Arena & Zoo Quarter de Yalahar (coordenadas reais, z=7).",
          waypointsJson: JSON.stringify([
            { x: 32803, y: 31234, z: 7, label: "Entrada" },
            { x: 32818, y: 31222, z: 7, label: "Corredor norte" },
            { x: 32837, y: 31248, z: 7, label: "Sala dos tigers" },
          ]),
        },
      });
    }
    void created;
  }

  console.log("Criando usuários e personagens...");
  const passwordHash = await hashPassword("demo1234");
  const userByEmail = new Map<string, { id: string; name: string }>();
  for (const user of USERS) {
    const created = await db.user.create({
      data: { email: user.email, name: user.name, bio: user.bio, passwordHash, isDemo: user.isDemo ?? false },
    });
    userByEmail.set(created.email, { id: created.id, name: created.name });
  }

  const characterByKey = new Map<
    string,
    { id: string; name: string; vocation: string; level: number; accountType: string; promoted: boolean }
  >();
  for (const character of CHARACTERS) {
    const owner = userByEmail.get(character.email);
    if (!owner) continue;
    const created = await db.character.create({
      data: {
        userId: owner.id,
        name: character.name,
        vocation: character.vocation,
        level: character.level,
        melee: character.melee,
        distance: character.distance,
        magicLevel: character.magicLevel,
        shielding: character.shielding,
        promoted: character.promoted,
        accountType: character.accountType,
        world: character.world,
      },
    });
    characterByKey.set(`${character.email}::${character.name}`, {
      id: created.id,
      name: created.name,
      vocation: created.vocation,
      level: created.level,
      accountType: created.accountType,
      promoted: created.promoted,
    });
  }

  console.log("Criando sessões...");
  const supplyPlans: Record<string, { slug: string; perHour: number }[]> = {
    KNIGHT: [
      { slug: "great-health-potion", perHour: 95 },
      { slug: "mana-potion", perHour: 170 },
    ],
    PALADIN: [
      { slug: "strong-mana-potion", perHour: 230 },
      { slug: "great-health-potion", perHour: 28 },
      { slug: "assassin-star", perHour: 95 },
    ],
    SORCERER: [
      { slug: "great-mana-potion", perHour: 340 },
      { slug: "ultimate-health-potion", perHour: 18 },
      { slug: "avalanche-rune", perHour: 38 },
    ],
    DRUID: [
      { slug: "great-mana-potion", perHour: 320 },
      { slug: "ultimate-health-potion", perHour: 16 },
      { slug: "stone-shower-rune", perHour: 34 },
    ],
  };

  const notesBySession = new Map<string, string>();

  for (let index = 0; index < SESSION_PLANS.length; index += 1) {
    const plan = SESSION_PLANS[index];
    const character = characterByKey.get(`${plan.email}::${plan.character}`);
    const owner = userByEmail.get(plan.email);
    const hunt = huntBySlug.get(plan.hunt);
    if (!character || !owner || !hunt) {
      console.warn(`Sessão ignorada: ${plan.character} / ${plan.hunt}`);
      continue;
    }

    const seed = hashString(`${plan.email}-${plan.character}-${plan.hunt}-${index}`);
    const random = mulberry32(seed);
    const hours = plan.durationMinutes / 60;
    const levelMultiplier = character.level >= 200 ? 2.3 : character.level >= 150 ? 1.75 : character.level >= 100 ? 1.3 : 1;
    const supplyFactor = (plan.supplyFactor ?? 1) * (0.92 + random() * 0.16) * levelMultiplier;
    const basePlan = supplyPlans[character.vocation] ?? supplyPlans.KNIGHT;

    const suppliesRows = basePlan.map((supply) => {
      const item = itemBySlug.get(supply.slug);
      const quantity = Math.max(1, Math.round(supply.perHour * hours * supplyFactor));
      const unit = item?.npcValue ?? 0;
      return {
        itemId: item?.id ?? null,
        name: item?.name ?? supply.slug,
        quantity,
        totalCost: Math.round(quantity * unit),
      };
    });
    const suppliesTotal = suppliesRows.reduce((total, row) => total + row.totalCost, 0);
    const maxWaste = (suppliesTotal / hours) * 0.55;
    const targetBalancePerHour = Math.max(plan.balancePerHour, -maxWaste);
    const lootTotal = Math.max(
      100,
      Math.round((suppliesTotal + targetBalancePerHour * hours) / 100) * 100,
    );
    const xpGained = Math.max(1000, Math.round((plan.xpPerHour * hours) / 1000) * 1000);
    const metrics = computeSessionMetrics({
      durationMinutes: plan.durationMinutes,
      xpGained,
      lootTotal,
      suppliesTotal,
    });

    // Itens de loot: 3 itens de valor + moedas preenchendo o restante.
    const lootRows: {
      itemId: string | null;
      name: string;
      quantity: number;
      unitValue: number;
      totalValue: number;
      valueType: string;
    }[] = [];
    const pool = hunt.lootPool
      .map((slug) => itemBySlug.get(slug))
      .filter((item): item is NonNullable<typeof item> => Boolean(item) && !item!.name.includes("Coin"));
    let remaining = lootTotal;
    const used = new Set<string>();
    for (let pickIndex = 0; pickIndex < Math.min(3, pool.length); pickIndex += 1) {
      let item = pool[Math.floor(random() * pool.length)];
      let guard = 0;
      while (used.has(item.name) && guard < 8) {
        item = pool[Math.floor(random() * pool.length)];
        guard += 1;
      }
      used.add(item.name);
      const unit = item.marketValue ?? item.npcValue;
      const maxByBudget = Math.max(1, Math.floor((lootTotal * 0.42) / Math.max(unit, 1)));
      const quantity = Math.max(1, Math.min(maxByBudget, 2 + Math.floor(random() * 9)));
      const totalValue = Math.round(unit * quantity);
      if (totalValue >= remaining) continue;
      lootRows.push({
        itemId: item.id,
        name: item.name,
        quantity,
        unitValue: unit,
        totalValue,
        valueType: item.marketValue ? "MARKET" : "NPC",
      });
      remaining -= totalValue;
    }

    const platinum = itemBySlug.get("platinum-coin")!;
    if (remaining >= 100) {
      const quantity = Math.floor(remaining / 100);
      const totalValue = quantity * 100;
      lootRows.push({
        itemId: platinum.id,
        name: platinum.name,
        quantity,
        unitValue: 100,
        totalValue,
        valueType: "NPC",
      });
      remaining -= totalValue;
    }
    const gold = itemBySlug.get("gold-coin")!;
    if (remaining > 0) {
      lootRows.push({
        itemId: gold.id,
        name: gold.name,
        quantity: remaining,
        unitValue: 1,
        totalValue: remaining,
        valueType: "NPC",
      });
    }

    // Kills
    const killRows = hunt.killRates.map(([slug, perHour]) => {
      const creature = creatureBySlug.get(slug);
      const quantity = Math.max(1, Math.round(perHour * hours * (0.9 + random() * 0.2)));
      return {
        creatureId: creature?.id ?? null,
        name: creature?.name ?? slug,
        quantity,
        xpEach: creature?.xp ?? null,
      };
    });

    const rotation = plan.rotation ?? [...ROTATIONS[character.vocation as keyof typeof ROTATIONS]];
    const imbuements = plan.imbuements
      ? IMBUEMENT_SETS[character.vocation as keyof typeof IMBUEMENT_SETS]
      : [];
    const event = plan.event ? eventBySlug.get(plan.event) : null;
    const startedAt = daysAgo(plan.daysAgo, plan.hour ?? 19 + (index % 4), 10 + (index % 5) * 7);
    const note = plan.notes ?? NOTES[index % NOTES.length];

    const session = await db.huntSession.create({
      data: {
        userId: owner.id,
        characterId: character.id,
        huntLocationId: hunt.id,
        title: plan.title ?? null,
        startedAt,
        durationMinutes: plan.durationMinutes,
        source: plan.source ?? "MANUAL",
        visibility: plan.visibility,
        xpGained,
        lootTotal,
        suppliesTotal,
        balance: metrics.balance,
        xpPerHour: metrics.xpPerHour,
        lootPerHour: metrics.lootPerHour,
        suppliesPerHour: metrics.suppliesPerHour,
        balancePerHour: metrics.balancePerHour,
        killsPerHour: metrics.killsPerHour ?? null,
        characterLevel: character.level,
        vocation: character.vocation,
        promoted: character.promoted,
        accountType: character.accountType,
        staminaPercent: plan.staminaPercent ?? 100,
        area: hunt.name,
        lootRule: plan.lootRule ?? "ALL",
        pullsStrategy: plan.pulls ?? PULLS[index % PULLS.length],
        rotationJson: JSON.stringify(rotation),
        equipmentJson: JSON.stringify(SETS[plan.set]),
        imbuementsJson: JSON.stringify(imbuements),
        consumablesJson: JSON.stringify([
          { name: "Ring of Healing", note: "Trocado a cada 20 minutos" },
          { name: "Food especial", note: "Bônus de regeneração" },
        ]),
        hasImbuements: imbuements.length > 0,
        notes: note,
        strategyNotes: plan.strategyNotes ?? null,
        isEvent: Boolean(event),
        events: event ? { create: [{ eventId: event.id }] } : undefined,
        kills: { create: killRows },
        drops: { create: lootRows },
        suppliesUsed: { create: suppliesRows },
      },
    });
    notesBySession.set(session.id, note);
  }

  const counts = {
    users: await db.user.count(),
    characters: await db.character.count(),
    hunts: await db.huntLocation.count(),
    creatures: await db.creature.count(),
    items: await db.item.count(),
    sessions: await db.huntSession.count(),
    publicSessions: await db.huntSession.count({ where: { visibility: "PUBLIC" } }),
    eventSessions: await db.huntSession.count({ where: { isEvent: true } }),
  };

  console.log("\nSeed concluído:");
  console.table(counts);
  console.log("\nLogin de demonstração: demo@huntledger.gg / demo1234");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
