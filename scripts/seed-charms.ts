/**
 * Seed dos charms do bestiário de Tibia (nomes públicos, 알려진 pelo jogo).
 *
 * Apenas cria/atualiza nome e slug — pointsCost fica NULL até curadoria
 * externa (TibiaWiki lista o custo em charm points de cada charm); não
 * inventamos valores. Roda em cima do banco sem apagar nada (upsert por slug).
 *
 * Uso:
 *   npx tsx scripts/seed-charms.ts
 */
import { PrismaClient } from "@prisma/client";

// Nomes públicos dos charms de Tibia (12 charms desbloqueáveis do bestiário).
const CHARMS: Array<{ slug: string; name: string }> = [
  { slug: "wound", name: "Wound" },
  { slug: "enflame", name: "Enflame" },
  { slug: "poison", name: "Poison" },
  { slug: "freeze", name: "Freeze" },
  { slug: "zap", name: "Zap" },
  { slug: "curse", name: "Curse" },
  { slug: "cripple", name: "Cripple" },
  { slug: "parry", name: "Parry" },
  { slug: "dodge", name: "Dodge" },
  { slug: "adrenaline", name: "Adrenaline" },
  { slug: "berserk", name: "Berserk" },
  { slug: "sharpshooter", name: "Sharpshooter" },
];

async function main() {
  const db = new PrismaClient();
  let upserted = 0;
  for (const charm of CHARMS) {
    await db.charm.upsert({
      where: { slug: charm.slug },
      create: { slug: charm.slug, name: charm.name, pointsCost: null },
      // não sobrescreve pointsCost/description existentes (curadoria externa)
      update: { name: charm.name },
    });
    upserted += 1;
  }
  const total = await db.charm.count();
  console.log(`Charms upserted: ${upserted} · total na tabela Charm: ${total}`);
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
