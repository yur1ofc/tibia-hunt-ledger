/**
 * Lista criaturas/itens do banco sem sprite local nem entrada no manifest.
 * Uso: npx tsx scripts/check-missing-sprites.ts
 */
import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";
import path from "node:path";

const db = new PrismaClient();
const ROOT = path.resolve(__dirname, "..");

async function main() {
  const manifest = JSON.parse(await readFile(path.join(ROOT, "public/images/manifest.json"), "utf8")) as {
    creatures: Record<string, string>;
    items: Record<string, string>;
  };

  const creatures = await db.creature.findMany({ select: { slug: true, name: true } });
  const items = await db.item.findMany({ select: { slug: true, name: true } });

  const missingCreatures = creatures.filter((c) => !manifest.creatures[c.slug]);
  const missingItems = items.filter((i) => !manifest.items[i.slug]);

  console.log(JSON.stringify({
    creaturesTotal: creatures.length,
    creaturesMissingSprite: missingCreatures.length,
    itemsTotal: items.length,
    itemsMissingSprite: missingItems.length,
    sampleMissingCreatures: missingCreatures.slice(0, 25).map((c) => c.slug),
    sampleMissingItems: missingItems.slice(0, 25).map((i) => i.slug),
  }, null, 2));

  await db.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
