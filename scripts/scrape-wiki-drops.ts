/**
 * Scraper de LOOT (drops + chance) do TibiaWiki (Fandom) para o catálogo local.
 *
 * Para cada criatura do banco:
 *   1. Baixa o HTML renderizado via API (action=parse&prop=text) — a tabela de
 *      loot renderizada traz a chance exata em % (ex.: Sabretooth 0.081%).
 *   2. Extrai as linhas da seção "Loot": item (link /wiki/...), count e chance.
 *   3. Casa o nome do item com o slug do nosso banco (normalização idêntica ao
 *      slugify usado nos outros scripts).
 *
 * Também baixa a página "Boosted Creature" e salva a criatura/boss impulsionadas
 * do dia em src/features/boosted/boosted.json.
 *
 * Saídas:
 *   - src/features/library/wiki-drops.json  { creatures: { slug: { itemSlug: "chance%" } } }
 *   - src/features/boosted/boosted.json     { fetchedAt, creatureSlug, bossSlug }
 *
 * Uso:
 *   npx tsx scripts/scrape-wiki-drops.ts --delay 500
 *   npx tsx scripts/scrape-wiki-drops.ts --only-boosted
 */
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const WIKI_API = "https://tibia.fandom.com/api.php";
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
};
const ROOT = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
function argValue(flag: string, fallback: string): string {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : fallback;
}
const DELAY_MS = Number.parseInt(argValue("--delay", "500"), 10);
const ONLY_BOOSTED = args.includes("--only-boosted");

const db = new PrismaClient();
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

async function fetchRenderedHtml(title: string): Promise<string | null> {
  const params = new URLSearchParams({
    action: "parse",
    page: title,
    prop: "text",
    format: "json",
    formatversion: "2",
  });
  const raw = await fetchText(`${WIKI_API}?${params}`);
  try {
    const data = JSON.parse(raw) as { parse?: { text?: string }; error?: { info?: string } };
    if (data.error || !data.parse?.text) return null;
    return data.parse.text;
  } catch {
    return null;
  }
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").trim();
}

interface WikiLootRow {
  itemName: string;
  count: string;
  chance: string;
}

/** Extrai a seção "Loot" do HTML renderizado e devolve as linhas da tabela. */
function parseLootSection(html: string): WikiLootRow[] {
  const start = html.indexOf('id="Loot"');
  if (start < 0) return [];
  const rest = html.slice(start);
  const nextHeading = rest.indexOf("<h2", 10);
  const section = nextHeading > 0 ? rest.slice(0, nextHeading) : rest;

  const rows: WikiLootRow[] = [];
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/g;
  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowRegex.exec(section)) !== null) {
    const cells = [...rowMatch[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => stripTags(m[1]));
    const linkMatch = rowMatch[1].match(/<a[^>]+href="\/wiki\/([^"?#]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!linkMatch) continue;
    const itemName = stripTags(linkMatch[2]) || decodeURIComponent(linkMatch[1]).replace(/_/g, " ");
    // Células numéricas no fim da linha: count (ex.: "1-176", "1") e chance (ex.: "0.081").
    const numeric = cells.filter((cell) => /^[\d][\d.,\-\s]*$/.test(cell));
    if (numeric.length < 2) continue;
    const chance = numeric[numeric.length - 1].replace(",", ".");
    const count = numeric[numeric.length - 2];
    if (!/^\d+(\.\d+)?$/.test(chance)) continue;
    rows.push({ itemName, count, chance });
  }
  return rows;
}

/** Tenta extrair criatura/boss impulsionadas do dia da página Boosted Creature. */
async function scrapeBoosted(knownSlugs?: Set<string>): Promise<{ creatureSlug: string | null; bossSlug: string | null }> {
  const html = await fetchRenderedHtml("Boosted Creature");
  if (!html) return { creatureSlug: null, bossSlug: null };
  const strip = (s: string) => stripTags(s);
  // A página tem seções como "Today's Boosted Creature" e "Today's Boosted Boss".
  const creatureSection = html.slice(html.indexOf('id="Boosted_Creature"') >= 0 ? html.indexOf('id="Boosted_Creature"') : 0);
  const bossIndex = html.indexOf('id="Boosted_Boss"');
  const bossSection = bossIndex >= 0 ? html.slice(bossIndex) : "";
  const creaturePart = bossIndex >= 0 ? creatureSection.slice(0, bossIndex) : creatureSection;

  // Percorre TODOS os links /wiki/ da seção e devolve o primeiro slug que seja
  // um nome de criatura válido: rejeita IDs numéricos (ex.: "12-00-7695"),
  // páginas especiais ("User:...", "File:..."), textos vazios/"boosted" e,
  // quando possível, valida contra o catálogo do banco.
  const pickCreatureLink = (section: string): string | null => {
    const linkRegex = /<a[^>]+href="\/wiki\/([^"?#]+)"[^>]*>([\s\S]*?)<\/a>/g;
    let match: RegExpExecArray | null;
    while ((match = linkRegex.exec(section)) !== null) {
      const href = decodeURIComponent(match[1]);
      const name = strip(match[2]);
      if (!name || /boosted/i.test(name)) continue;
      if (href.includes(":")) continue; // página especial (File:, User:, etc.)
      const slug = slugify(name);
      if (!slug || /^\d/.test(slug)) continue; // ID numérico não é criatura
      if (knownSlugs && !knownSlugs.has(slug)) continue;
      return slug;
    }
    return null;
  };
  return {
    creatureSlug: pickCreatureLink(creaturePart),
    bossSlug: pickCreatureLink(bossSection),
  };
}

async function main() {
  if (ONLY_BOOSTED) {
    const known = new Set((await db.creature.findMany({ select: { slug: true } })).map((c) => c.slug));
    const boosted = await scrapeBoosted(known);
    const outDir = path.join(ROOT, "src", "features", "boosted");
    await mkdir(outDir, { recursive: true });
    const payload = { source: WIKI_API, fetchedAt: new Date().toISOString(), ...boosted };
    await writeFile(path.join(outDir, "boosted.json"), JSON.stringify(payload, null, 2) + "\n");
    console.log("boosted.json →", JSON.stringify(payload));
    await db.$disconnect();
    return;
  }

  const [creatures, items] = await Promise.all([
    db.creature.findMany({ select: { slug: true, name: true }, orderBy: { name: "asc" } }),
    db.item.findMany({ select: { slug: true, name: true } }),
  ]);
  const itemSlugByNorm = new Map(items.map((item) => [slugify(item.name), item.slug]));

  const result: Record<string, Record<string, string>> = {};
  let matched = 0;
  let unmatched = 0;
  for (const creature of creatures) {
    try {
      const html = await fetchRenderedHtml(creature.name);
      await sleep(DELAY_MS);
      if (!html) {
        console.log(`  ✗ ${creature.name} — página não encontrada`);
        continue;
      }
      const rows = parseLootSection(html);
      const drops: Record<string, string> = {};
      for (const row of rows) {
        const itemSlug = itemSlugByNorm.get(slugify(row.itemName));
        if (!itemSlug) continue;
        drops[itemSlug] = row.chance;
        matched++;
      }
      if (Object.keys(drops).length > 0) {
        result[creature.slug] = drops;
        console.log(`  ✓ ${creature.slug} — ${Object.keys(drops).length} drops com chance`);
      } else {
        unmatched++;
        console.log(`  · ${creature.slug} — nenhum drop casado com o catálogo (${rows.length} linhas na wiki)`);
      }
    } catch (error) {
      console.log(`  ✗ ${creature.name} — erro: ${(error as Error).message}`);
    }
  }

  const payload = {
    source: "https://tibia.fandom.com (API action=parse, tabela de loot renderizada)",
    fetchedAt: new Date().toISOString(),
    note: "chance em % por kill, conforme exibido na tabela de loot da TibiaWiki.",
    creatures: result,
  };
  const outDir = path.join(ROOT, "src", "features", "library");
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, "wiki-drops.json"), JSON.stringify(payload, null, 2) + "\n");
  console.log(`\nConcluído: ${creatures.length} criaturas, ${matched} pares casados, ${unmatched} sem casamento. → src/features/library/wiki-drops.json`);

  // Também atualiza o boosted junto, se deu certo.
  try {
    const boosted = await scrapeBoosted(new Set(creatures.map((c) => c.slug)));
    const boostedDir = path.join(ROOT, "src", "features", "boosted");
    await mkdir(boostedDir, { recursive: true });
    const boostedPayload = { source: WIKI_API, fetchedAt: new Date().toISOString(), ...boosted };
    await writeFile(path.join(boostedDir, "boosted.json"), JSON.stringify(boostedPayload, null, 2) + "\n");
    console.log("boosted.json →", JSON.stringify(boostedPayload));
  } catch (error) {
    console.log(`  · boosted não atualizado: ${(error as Error).message}`);
  }

  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
