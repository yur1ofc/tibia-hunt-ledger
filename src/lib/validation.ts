import { z } from "zod";
import {
  ACCOUNT_TYPES,
  EQUIPMENT_SLOTS,
  IMBUEMENT_TIERS,
  IMBUEMENT_TYPES,
  LOOT_RULES,
  LOOT_VALUE_TYPES,
  SESSION_SOURCES,
  VISIBILITIES,
  VOCATIONS,
} from "./domain";

const equipmentSlotIds = EQUIPMENT_SLOTS.map((slot) => slot.id) as [string, ...string[]];
const imbuementTypeIds = IMBUEMENT_TYPES.map((type) => type.id) as [string, ...string[]];

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(40, "Máximo de 40 caracteres."),
  email: z.string().trim().toLowerCase().email("E-mail inválido."),
  password: z.string().min(8, "A senha precisa ter ao menos 8 caracteres.").max(120),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido."),
  password: z.string().min(1, "Informe sua senha."),
});

export const characterSchema = z.object({
  name: z.string().trim().min(2, "Nome muito curto.").max(40, "Máximo de 40 caracteres."),
  vocation: z.enum(VOCATIONS),
  level: z.coerce.number().int().min(1, "Level mínimo 1.").max(3000, "Level inválido."),
  melee: z.coerce.number().int().min(0).max(200).default(0),
  distance: z.coerce.number().int().min(0).max(200).default(0),
  magicLevel: z.coerce.number().int().min(0).max(200).default(0),
  shielding: z.coerce.number().int().min(0).max(200).default(0),
  promoted: z.boolean().default(false),
  accountType: z.enum(ACCOUNT_TYPES).default("PREMIUM"),
  // Mundo é obrigatório: da lista de mundos reais ou texto livre (mundo novo/específico).
  world: z
    .string()
    .trim()
    .min(1, "Informe o mundo do personagem.")
    .max(40, "Máximo de 40 caracteres."),
});

export const equipmentSchema = z.record(z.string(), z.string().trim().max(80));

export const imbuementSchema = z.object({
  slot: z.enum(equipmentSlotIds as [string, ...string[]]),
  type: z.enum(imbuementTypeIds as [string, ...string[]]),
  tier: z.enum(IMBUEMENT_TIERS),
});

export const creatureKillSchema = z.object({
  creatureId: z.string().optional().nullable(),
  name: z.string().trim().min(1).max(80),
  quantity: z.coerce.number().int().min(1).max(1000000),
  xpEach: z.coerce.number().min(0).max(10000000).optional().nullable(),
});

export const lootItemSchema = z.object({
  itemId: z.string().optional().nullable(),
  name: z.string().trim().min(1).max(80),
  quantity: z.coerce.number().int().min(1).max(1000000),
  unitValue: z.coerce.number().min(0).max(1_000_000_000).default(0),
  totalValue: z.coerce.number().min(0).max(1_000_000_000_000).optional(),
  valueType: z.enum(LOOT_VALUE_TYPES).default("NPC"),
});

export const supplyUsedSchema = z.object({
  itemId: z.string().optional().nullable(),
  name: z.string().trim().min(1).max(80),
  quantity: z.coerce.number().int().min(1).max(1000000),
  totalCost: z.coerce.number().min(0).max(1_000_000_000_000).default(0),
});

export const huntSessionSchema = z.object({
  characterId: z.string().min(1, "Selecione um personagem."),
  huntLocationId: z.string().min(1, "Selecione o local da hunt."),
  title: z.string().trim().max(80).optional().nullable(),
  startedAt: z.string().min(1, "Informe a data da sessão."),
  durationMinutes: z.coerce.number().int().min(1, "Duração mínima de 1 minuto.").max(2880, "Duração máxima de 48h."),
  visibility: z.enum(VISIBILITIES).default("PRIVATE"),
  source: z.enum(SESSION_SOURCES).default("MANUAL"),
  xpGained: z.coerce.number().min(0).max(1_000_000_000_000),
  lootTotal: z.coerce.number().min(0).max(1_000_000_000_000),
  suppliesTotal: z.coerce.number().min(0).max(1_000_000_000_000),
  staminaPercent: z.coerce.number().int().refine((value) => [50, 75, 100, 150].includes(value), "Stamina inválida.").default(100),
  area: z.string().trim().max(80).optional().nullable(),
  lootRule: z.enum(LOOT_RULES).default("ALL"),
  pullsStrategy: z.string().trim().max(600).optional().nullable(),
  rotation: z.array(z.string().trim().min(1).max(40)).max(40).default([]),
  equipment: equipmentSchema.default({}),
  imbuements: z.array(imbuementSchema).max(24).default([]),
  consumables: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        note: z.string().trim().max(80).optional(),
      }),
    )
    .max(20)
    .default([]),
  notes: z.string().trim().max(3000).optional().nullable(),
  strategyNotes: z.string().trim().max(3000).optional().nullable(),
  eventIds: z.array(z.string()).max(10).default([]),
  kills: z.array(creatureKillSchema).max(80).default([]),
  items: z.array(lootItemSchema).max(200).default([]),
  suppliesUsed: z.array(supplyUsedSchema).max(80).default([]),
});

export const sessionVisibilitySchema = z.object({
  visibility: z.enum(VISIBILITIES),
});

export const analyzerRequestSchema = z.object({
  input: z.string().min(1, "Cole ou envie o conteúdo do analyzer.").max(500_000),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CharacterInput = z.infer<typeof characterSchema>;
export type HuntSessionInput = z.infer<typeof huntSessionSchema>;

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const output: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".") || "form";
    if (!output[path]) output[path] = issue.message;
  }
  return output;
}
