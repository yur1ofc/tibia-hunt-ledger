/**
 * Importa os drops raspados da TibiaWiki (src/features/library/wiki-drops.json)
 * para a tabela CreatureDrop, cruzando os slugs com o catálogo local (Creature/Item).
 *
 * Uso:
 *   npx tsx scripts/import-wiki-drops.ts            # importa tudo
 *   npx tsx scripts/import-wiki-drops.ts --dry-run  # só mostra o que casaria
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const ROOT = path.resolve(__dirname, "..");
const DRY_RUN = process.argv.includes("--dry-run");

interface WikiDrops {
  creatures: Record<string, Record<string, string>>;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function main() {
  const db = new PrismaClient();
  const raw = await readFile(path.join(ROOT, "src", "features", "library", "wiki-drops.json"), "utf8");
  const data = JSON.parse(raw) as WikiDrops;

  const creatures = await db.creature.findMany({ select: { id: true, slug: true, name: true } });
  const items = await db.item.findMany({ select: { id: true, slug: true, name: true } });

  const creatureBySlug = new Map(creatures.map((c) => [c.slug, c]));
  // índice também por nome slugificado, para casar variações ("Book of Prayers" etc.)
  const creatureByName = new Map(creatures.map((c) => [slugify(c.name), c]));
  const itemBySlug = new Map(items.map((i) => [i.slug, i]));
  const itemByName = new Map(items.map((i) => [slugify(i.name), i]));

  let inserted = 0;
  let skippedCreature = 0;
  let skippedItem = 0;
  const missingCreatures = new Set<string>();
  const missingItems = new Set<string>();

  for (const [creatureSlug, drops] of Object.entries(data.creatures)) {
    const creature = creatureBySlug.get(creatureSlug) ?? creatureByName.get(creatureSlug);
    if (!creature) {
      skippedCreature++;
      missingCreatures.add(creatureSlug);
      continue;
    }
    for (const [itemSlug, chance] of Object.entries(drops)) {
      const item = itemBySlug.get(itemSlug) ?? itemByName.get(itemSlug);
      if (!item) {
        skippedItem++;
        missingItems.add(itemSlug);
        continue;
      }
      if (!DRY_RUN) {
        await db.creatureDrop.upsert({
          where: { creatureId_itemId: { creatureId: creature.id, itemId: item.id } },
          create: { creatureId: creature.id, itemId: item.id, chance },
          update: { chance },
        });
      }
      inserted++;
    }
  }

  console.log(`CreatureDrop: ${inserted} pares ${DRY_RUN ? "(dry-run) " : ""}gravados`);
  console.log(`criaturas não encontradas no catálogo: ${skippedCreature}`, [...missingCreatures].slice(0, 20));
  console.log(`itens não encontrados no catálogo: ${skippedItem}`, [...missingItems].slice(0, 30));

  await db.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
