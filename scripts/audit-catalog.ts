/**
 * Audita o catálogo (Creature/Item) contra o TibiaWiki:
 *  - valida que cada página tem a infobox correta (Infobox Creature / Infobox Item)
 *    → remove do banco (e apaga o sprite local) as entradas inválidas (listas, artikels, etc.)
 *  - extrai HP/XP reais da infobox das criaturas e atualiza no banco
 *  - gera public/images/manifest.json com slug→ext para o TibiaSprite não dar 404
 *
 * Uso:
 *   npx tsx scripts/audit-catalog.ts --delay 350
 *   npx tsx scripts/audit-catalog.ts --only manifest
 */
import { readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const WIKI_API = "https://tibia.fandom.com/api.php";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const ROOT = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
const DELAY_MS = Number.parseInt(args[args.indexOf("--delay") + 1] ?? "350", 10);
const ONLY = args[args.indexOf("--only") + 1] ?? "";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const db = new PrismaClient();

async function fetchJson(url: string): Promise<any> {
  const response = await fetch(url, { headers: { "User-Agent": UA } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function titleFromSlug(slug: string): string {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** Busca a página do wiki pelo título e retorna o wikitext + se tem a infobox esperada. */
async function inspectPage(title: string, infobox: string): Promise<{ wikitext: string | null; hasInfobox: boolean }> {
  const params = new URLSearchParams({
    action: "query",
    titles: title,
    prop: "revisions",
    rvprop: "content",
    rvslots: "main",
    format: "json",
  });
  const data = await fetchJson(`${WIKI_API}?${params}`);
  const page = Object.values(data.query?.pages ?? {})[0] as any;
  if (!page || page.missing !== undefined) return { wikitext: null, hasInfobox: false };
  const wikitext: string = page.revisions?.[0]?.slots?.main?.["*"] ?? "";
  // Confere no próprio wikitext: a infobox é a primeira coisa da página real.
  const hasInfobox = new RegExp(`\\{\\{\\s*${infobox.replace(/ /g, "[ _]")}\\b`, "i").test(wikitext);
  return { wikitext, hasInfobox };
}

function parseInfoboxNumber(wikitext: string, keys: string[]): number | null {
  for (const key of keys) {
    const match = wikitext.match(new RegExp(`\\|\\s*${key}\\s*=\\s*([\\d.,]+)`, "i"));
    if (match) {
      const value = Number.parseInt(match[1].replace(/[.,]/g, ""), 10);
      if (Number.isFinite(value)) return value;
    }
  }
  return null;
}

async function buildManifest(): Promise<void> {
  const manifest: Record<string, Record<string, string>> = { creatures: {}, items: {} };
  for (const kind of ["creatures", "items"] as const) {
    const dir = path.join(ROOT, "public", "images", kind);
    try {
      for (const file of await readdir(dir)) {
        const match = file.match(/^(.+)\.(webp|png|gif)$/);
        if (match) manifest[kind][match[1]] = match[2];
      }
    } catch { /* dir ausente */ }
  }
  await writeFile(path.join(ROOT, "public", "images", "manifest.json"), JSON.stringify(manifest));
  console.log(`manifest.json: ${Object.keys(manifest.creatures).length} criaturas, ${Object.keys(manifest.items).length} itens`);
}

async function main() {
  if (ONLY === "manifest" || ONLY === "") await buildManifest();
  if (ONLY === "manifest") return;

  // ── Criaturas ──
  const creatures = await db.creature.findMany({ select: { id: true, slug: true, name: true, hp: true, xp: true } });
  let removed = 0, updated = 0, kept = 0;
  for (const creature of creatures) {
    const title = creature.name;
    try {
      const { wikitext, hasInfobox } = await inspectPage(title, "Infobox Creature");
      await sleep(DELAY_MS);
      if (!wikitext || !hasInfobox) {
        await db.creature.delete({ where: { id: creature.id } });
        for (const ext of ["webp", "png", "gif"]) {
          try { await unlink(path.join(ROOT, "public", "images", "creatures", `${creature.slug}.${ext}`)); } catch { /* */ }
        }
        removed++;
        console.log(`  ✗ removida (não é criatura): ${title}`);
        continue;
      }
      const hp = parseInfoboxNumber(wikitext, ["hitpoints", "hp"]);
      const xp = parseInfoboxNumber(wikitext, ["experience", "exp", "xp"]);
      if ((hp !== null && hp !== creature.hp) || (xp !== null && xp !== creature.xp)) {
        await db.creature.update({ where: { id: creature.id }, data: { hp: hp ?? creature.hp, xp: xp ?? creature.xp } });
        updated++;
        console.log(`  ↻ ${title}: hp ${creature.hp}→${hp ?? creature.hp}, xp ${creature.xp}→${xp ?? creature.xp}`);
      } else {
        kept++;
      }
    } catch (error) {
      console.log(`  ? ${title}: erro (${(error as Error).message}) — mant kept`);
      kept++;
    }
  }
  console.log(`\nCriaturas: ${kept} mantidas, ${updated} com hp/xp atualizados, ${removed} removidas.`);

  // ── Itens ──
  const items = await db.item.findMany({ select: { id: true, slug: true, name: true } });
  let iRemoved = 0, iKept = 0;
  for (const item of items) {
    try {
      const { hasInfobox } = await inspectPage(item.name, "Infobox Object");
      await sleep(DELAY_MS);
      if (!hasInfobox) {
        await db.item.delete({ where: { id: item.id } });
        for (const ext of ["webp", "png", "gif"]) {
          try { await unlink(path.join(ROOT, "public", "images", "items", `${item.slug}.${ext}`)); } catch { /* */ }
        }
        iRemoved++;
        console.log(`  ✗ removido (não é item): ${item.name}`);
      } else {
        iKept++;
      }
    } catch {
      iKept++;
    }
  }
  console.log(`Itens: ${iKept} mantidos, ${iRemoved} removidos.`);

  await buildManifest();
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
