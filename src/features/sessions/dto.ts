import type { Prisma } from "@prisma/client";
import type { AccountType, LootRule, LootValueType, SessionSource, Visibility, Vocation } from "@/lib/domain";
import { IMBUEMENT_TYPES, VOCATIONS } from "@/lib/domain";
import { equipmentFromJson, imbuementsFromJson, rotationFromJson, consumablesFromJson } from "@/lib/json";
import { xpPerHourAt100Stamina } from "@/lib/metrics";

export const sessionInclude = {
  character: true,
  huntLocation: true,
  user: { select: { id: true, name: true, email: true, isDemo: true } },
  events: { include: { event: true } },
  kills: true,
  drops: true,
  suppliesUsed: true,
} satisfies Prisma.HuntSessionInclude;

export type SessionRecord = Prisma.HuntSessionGetPayload<{ include: typeof sessionInclude }>;

export interface SessionView {
  id: string;
  title: string | null;
  startedAt: string;
  durationMinutes: number;
  visibility: Visibility;
  source: SessionSource;
  xpGained: number;
  lootTotal: number;
  suppliesTotal: number;
  balance: number;
  xpPerHour: number;
  lootPerHour: number;
  suppliesPerHour: number;
  balancePerHour: number;
  killsPerHour: number | null;
  xpAt100Stamina: number;
  characterLevel: number;
  vocation: Vocation;
  promoted: boolean;
  accountType: AccountType;
  world: string | null;
  staminaPercent: number;
  area: string | null;
  lootRule: LootRule;
  pullsStrategy: string | null;
  rotation: string[];
  equipment: ReturnType<typeof equipmentFromJson>;
  imbuements: ReturnType<typeof imbuementsFromJson>;
  consumables: ReturnType<typeof consumablesFromJson>;
  hasImbuements: boolean;
  notes: string | null;
  strategyNotes: string | null;
  isEvent: boolean;
  createdAt: string;
  characterName: string;
  authorName: string;
  authorId: string;
  authorIsDemo: boolean;
  hunt: {
    id: string;
    slug: string;
    name: string;
    city: string;
    region: string | null;
    accent: string;
    difficulty: string;
    minLevel: number;
    maxLevel: number;
  };
  events: Array<{ slug: string; name: string; kind: string }>;
  kills: Array<{ id: string; name: string; quantity: number; xpEach: number | null }>;
  drops: Array<{
    id: string;
    name: string;
    quantity: number;
    unitValue: number;
    totalValue: number;
    valueType: LootValueType;
  }>;
  suppliesUsed: Array<{ id: string; name: string; quantity: number; totalCost: number }>;
  totalKills: number;
  itemValueSum: number;
  supplyCostSum: number;
  lootUnaccounted: number;
  suppliesUnaccounted: number;
  imbuementLabels: string[];
}

export function toSessionView(record: SessionRecord): SessionView {
  const vocation = (VOCATIONS as readonly string[]).includes(record.vocation)
    ? (record.vocation as Vocation)
    : "KNIGHT";
  const imbuements = imbuementsFromJson(record.imbuementsJson);
  const itemValueSum = record.drops.reduce((total, drop) => total + drop.totalValue, 0);
  const supplyCostSum = record.suppliesUsed.reduce((total, supply) => total + supply.totalCost, 0);

  return {
    id: record.id,
    title: record.title,
    startedAt: record.startedAt.toISOString(),
    durationMinutes: record.durationMinutes,
    visibility: record.visibility as Visibility,
    source: record.source as SessionSource,
    xpGained: record.xpGained,
    lootTotal: record.lootTotal,
    suppliesTotal: record.suppliesTotal,
    balance: record.balance,
    xpPerHour: record.xpPerHour,
    lootPerHour: record.lootPerHour,
    suppliesPerHour: record.suppliesPerHour,
    balancePerHour: record.balancePerHour,
    killsPerHour: record.killsPerHour,
    xpAt100Stamina: xpPerHourAt100Stamina(record.xpPerHour, record.staminaPercent),
    characterLevel: record.characterLevel,
    vocation,
    promoted: record.promoted,
    accountType: record.accountType as AccountType,
    world: record.world,
    staminaPercent: record.staminaPercent,
    area: record.area,
    lootRule: record.lootRule as LootRule,
    pullsStrategy: record.pullsStrategy,
    rotation: rotationFromJson(record.rotationJson),
    equipment: equipmentFromJson(record.equipmentJson),
    imbuements,
    consumables: consumablesFromJson(record.consumablesJson),
    hasImbuements: record.hasImbuements,
    notes: record.notes,
    strategyNotes: record.strategyNotes,
    isEvent: record.isEvent,
    createdAt: record.createdAt.toISOString(),
    characterName: record.character.name,
    authorName: record.user.name,
    authorId: record.user.id,
    authorIsDemo: record.user.isDemo,
    hunt: {
      id: record.huntLocation.id,
      slug: record.huntLocation.slug,
      name: record.huntLocation.name,
      city: record.huntLocation.city,
      region: record.huntLocation.region,
      accent: record.huntLocation.accent,
      difficulty: record.huntLocation.difficulty,
      minLevel: record.huntLocation.minLevel,
      maxLevel: record.huntLocation.maxLevel,
    },
    events: record.events.map(({ event }) => ({ slug: event.slug, name: event.name, kind: event.kind })),
    kills: record.kills.map((kill) => ({
      id: kill.id,
      name: kill.name,
      quantity: kill.quantity,
      xpEach: kill.xpEach,
    })),
    drops: record.drops.map((drop) => ({
      id: drop.id,
      name: drop.name,
      quantity: drop.quantity,
      unitValue: drop.unitValue,
      totalValue: drop.totalValue,
      valueType: drop.valueType as LootValueType,
    })),
    suppliesUsed: record.suppliesUsed.map((supply) => ({
      id: supply.id,
      name: supply.name,
      quantity: supply.quantity,
      totalCost: supply.totalCost,
    })),
    totalKills: record.kills.reduce((total, kill) => total + kill.quantity, 0),
    itemValueSum,
    supplyCostSum,
    lootUnaccounted: Math.max(0, Math.round(record.lootTotal - itemValueSum)),
    suppliesUnaccounted: Math.max(0, Math.round(record.suppliesTotal - supplyCostSum)),
    imbuementLabels: imbuements.map((imbuement) => {
      const type = IMBUEMENT_TYPES.find((entry) => entry.id === imbuement.type);
      return `${type?.label ?? imbuement.type} ${imbuement.tier.toLowerCase()}`;
    }),
  };
}
