/**
 * Importador de sprites + catálogo do TibiaWiki (Fandom) em lotes.
 *
 * Estratégia por página:
 *   1. Tenta File:{Título}.gif via API imageinfo (sprite real do jogo)
 *   2. Se não existir, tenta File:{Título}.png
 *   3. Fallback: thumbnail do pageimages (artwork)
 *   Salva em public/images/{creatures,items}/{slug}.{ext}
 *
 *   SEMPRE faz upsert no banco (Prisma) usando a MESMA slug do arquivo salvo,
 *   garantindo slug do DB == nome do arquivo 100% das vezes.
 *   Use --no-db para pular o upsert (só baixar imagens).
 *
 * Uso:
 *   npx tsx scripts/import-tibiawiki.ts --kind creatures --limit 25 --delay 350
 *   npx tsx scripts/import-tibiawiki.ts --kind items --only-missing --limit 100 --delay 350
 *   npx tsx scripts/import-tibiawiki.ts --kind creatures --limit 50 --no-db
 */
import { mkdir, access } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const execFileAsync = promisify(execFile);

const WIKI_API = "https://tibia.fandom.com/api.php";
// O Fandom bloqueia requests sem cara de navegador — estes headers liberam o download.
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
  Referer: "https://tibia.fandom.com/",
};
const ROOT = path.resolve(__dirname, "..");
const IMG_DIR = {
  creature: path.join(ROOT, "public", "images", "creatures"),
  item: path.join(ROOT, "public", "images", "items"),
} as const;

const args = process.argv.slice(2);
function argValue(flag: string, fallback: string): string {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : fallback;
}
const LIMIT = Number.parseInt(argValue("--limit", "25"), 10);
const DELAY_MS = Number.parseInt(argValue("--delay", "700"), 10);
const ONLY_MISSING = args.includes("--only-missing");
const NO_DB = args.includes("--no-db");
const KIND = (argValue("--kind", "creatures") === "items" ? "item" : "creature") as keyof typeof IMG_DIR;

const db = new PrismaClient();

/** Categoria heurística para itens do TibiaWiki. */
function itemCategory(title: string): string {
  const t = title.toLowerCase();
  if (/(potion|rune|scroll|food|bread|fish|meat|fruit|drink|cask|keg)$/.test(t) || t.includes("potion") || t.includes("rune")) return "CONSUMABLE";
  if (/(ring|amulet|necklace|helmet|armor|legs|boots|shield|sword|axe|club|bow|wand|rod|quiver|weapon)/.test(t)) return "EQUIPMENT";
  if (/(essence|piece|root|horn|fang|feather|scale|sac|organ|eye|ear|blood|bone|slime|gelatin|sliver|shard|gem|pearl|crystal|sapphire|emerald|ruby|topaz|amethyst|opal|diamond|prism|token|seal|figurine|artifact)/.test(t)) return "IMBUEMENT";
  return "VALUABLE";
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { "User-Agent": HEADERS["User-Agent"] } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function listCategory(category: string, limit: number): Promise<string[]> {
  // Usa search com incategory: para pegar só páginas de criatura/item,
  // pulando subcategorias e páginas de lista ("List of ...", "Bestiary/...").
  const titles: string[] = [];
  let sroffset = 0;
  while (titles.length < limit) {
    const params = new URLSearchParams({
      action: "query",
      list: "search",
      srsearch: `incategory:"${category}"`,
      srnamespace: "0",
      srlimit: "50",
      sroffset: String(sroffset),
      format: "json",
    });
    const data = (await fetchJson(`${WIKI_API}?${params}`)) as {
      query?: { search?: Array<{ title: string }>; searchinfo?: { totalhits: number } };
    };
    const batch = (data.query?.search ?? []).map((entry) => entry.title);
    if (batch.length === 0) break;
    for (const title of batch) {
      if (/\/|^(List of|Bestiary|Category)/i.test(title)) continue;
      titles.push(title);
    }
    sroffset += batch.length;
    if (batch.length < 50) break;
    await sleep(DELAY_MS);
  }
  return titles.slice(0, limit);
}

/** Resolve a URL direta de File:{title}.{ext} via imageinfo. Retorna null se o arquivo não existe. */
async function resolveFileUrl(title: string, ext: string): Promise<string | null> {
  const params = new URLSearchParams({
    action: "query",
    titles: `File:${title}.${ext}`,
    prop: "imageinfo",
    iiprop: "url",
    format: "json",
  });
  const data = (await fetchJson(`${WIKI_API}?${params}`)) as {
    query?: { pages?: Record<string, { imageinfo?: Array<{ url: string }>; missing?: string }> };
  };
  const page = Object.values(data.query?.pages ?? {})[0];
  if (!page || page.missing !== undefined || !page.imageinfo?.[0]) return null;
  return page.imageinfo[0].url;
}

/** Fallback: thumbnail oficial da página — só aceita se o arquivo for da própria página. */
async function resolvePageThumbnail(title: string): Promise<string | null> {
  const params = new URLSearchParams({
    action: "query",
    titles: title,
    prop: "pageimages",
    piprop: "thumbnail|name",
    pithumbsize: "64",
    format: "json",
  });
  const data = (await fetchJson(`${WIKI_API}?${params}`)) as {
    query?: { pages?: Record<string, { thumbnail?: { source: string }; pageimage?: string }> };
  };
  const page = Object.values(data.query?.pages ?? {})[0];
  if (!page?.thumbnail?.source || !page.pageimage) return null;
  // Garante que a imagem pertence à página certa (evita artwork de outra entrada).
  const expected = title.toLowerCase().replace(/\.[a-z]+$/i, "");
  const actual = page.pageimage.toLowerCase().replace(/\.[a-z]+$/i, "");
  if (actual !== expected) return null;
  return page.thumbnail.source;
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function alreadyDownloaded(kind: keyof typeof IMG_DIR, slug: string): Promise<boolean> {
  for (const ext of ["webp", "png", "gif"]) {
    if (await fileExists(path.join(IMG_DIR[kind], `${slug}.${ext}`))) return true;
  }
  return false;
}

async function download(kind: keyof typeof IMG_DIR, slug: string, url: string): Promise<string | null> {
  const dir = IMG_DIR[kind];
  await mkdir(dir, { recursive: true });
  // O CDN do wikia bloqueia o TLS fingerprint do Node (undici) com 403 — usa curl,
  // que passa pelos headers de navegador. Detecta a extensão real pelo content-type.
  const tmpPath = path.join(dir, `${slug}.tmp`);
  try {
    const { stdout } = await execFileAsync("curl", [
      "-s", "-L", "-o", tmpPath, "-w", "%{http_code} %{content_type}",
      "-A", HEADERS["User-Agent"],
      "-H", `Accept: ${HEADERS.Accept}`,
      "-H", `Referer: ${HEADERS.Referer}`,
      url,
    ]);
    const [status, contentType] = stdout.trim().split(" ");
    if (status !== "200") return null;
    const ext = contentType.includes("webp") ? ".webp" : contentType.includes("png") ? ".png" : ".gif";
    const filePath = path.join(dir, `${slug}${ext}`);
    const { rename } = await import("node:fs/promises");
    await rename(tmpPath, filePath);
    return `${slug}${ext}`;
  } catch {
    return null;
  }
}

/**
 * Upsert no banco usando a MESMA slug do arquivo salvo — assim o slug do DB
 * é sempre idêntico ao nome base do arquivo em public/images/... .
 */
async function upsertDb(kind: keyof typeof IMG_DIR, slug: string, title: string): Promise<void> {
  if (NO_DB) return;
  if (kind === "creature") {
    await db.creature.upsert({
      where: { slug },
      update: { name: title },
      create: { slug, name: title, hp: 0, xp: 0 },
    });
  } else {
    await db.item.upsert({
      where: { slug },
      update: { name: title },
      create: { slug, name: title, category: itemCategory(title) },
    });
  }
}

async function main() {
  const category = KIND === "creature" ? "Creatures" : "Items";
  console.log(`→ Listando até ${LIMIT} páginas da categoria ${category}...`);
  const titles = await listCategory(category, LIMIT);
  console.log(`→ ${titles.length} títulos. Resolvendo sprites (gif → png → thumbnail)...`);

  let downloaded = 0;
  let skipped = 0;
  let upserted = 0;
  for (const title of titles) {
    const slug = slugify(title);
    if (ONLY_MISSING && (await alreadyDownloaded(KIND, slug))) {
      // Mesmo pulando o download, garante o registro no banco com a mesma slug.
      await upsertDb(KIND, slug, title);
      upserted++;
      skipped++;
      continue;
    }
    const url = (await resolveFileUrl(title, "gif")) ?? (await resolveFileUrl(title, "png")) ?? (await resolvePageThumbnail(title));
    await sleep(DELAY_MS);
    if (!url) {
      console.log(`  ✗ ${title} — sem URL resolvida`);
      skipped++;
      continue;
    }
    const file = await download(KIND, slug, url);
    if (file) {
      downloaded++;
      console.log(`  ✓ ${slug} → ${file}`);
    } else {
      console.log(`  ✗ ${title} — download falhou (${url.slice(0, 70)})`);
      skipped++;
    }
    // Upsert sempre com a mesma slug usada no nome do arquivo.
    await upsertDb(KIND, slug, title);
    if (!NO_DB) upserted++;
    await sleep(DELAY_MS);
  }
  console.log(`\nConcluído: ${downloaded} baixados, ${upserted} upserts no banco, ${skipped} ignorados.`);
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
