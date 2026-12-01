/**
 * Baixa os sprites apenas das criaturas/itens do banco que ainda não têm
 * arquivo local — usando o NOME real do banco para achar a página no TibiaWiki.
 *
 * Uso: npx tsx scripts/import-missing-targeted.ts [--kind creatures] [--delay 400]
 */
import { PrismaClient } from "@prisma/client";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, access, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(__dirname, "..");
const WIKI_API = "https://tibia.fandom.com/api.php";
const HEADERS = {
  "User-Agent": "HuntLedgerBot/1.0 (https://huntledger.gg; contact@huntledger.gg)",
  Accept: "application/json",
  Referer: "https://tibia.fandom.com/",
};

const args = process.argv.slice(2);
function argValue(flag: string, fallback: string): string {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : fallback;
}
const KIND = argValue("--kind", "creatures") === "items" ? "item" : "creature";
const DELAY_MS = Number.parseInt(argValue("--delay", "400"), 10);
const DIR = path.join(ROOT, "public", "images", KIND === "creature" ? "creatures" : "items");

const db = new PrismaClient();
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { "User-Agent": HEADERS["User-Agent"] } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function fileExists(p: string): Promise<boolean> {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function alreadyDownloaded(slug: string): Promise<boolean> {
  for (const ext of ["webp", "png", "gif"]) {
    if (await fileExists(path.join(DIR, `${slug}.${ext}`))) return true;
  }
  return false;
}

async function resolveUrl(title: string): Promise<string | null> {
  // 1) File:{title}.gif/png direto
  for (const ext of ["gif", "png", "webp"]) {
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
    if (page && page.missing === undefined && page.imageinfo?.[0]) return page.imageinfo[0].url;
  }
  // 2) thumbnail da própria página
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
  if (page?.thumbnail?.source && page.pageimage) {
    const expected = title.toLowerCase().replace(/\.[a-z]+$/i, "");
    const actual = page.pageimage.toLowerCase().replace(/\.[a-z]+$/i, "");
    if (actual === expected) return page.thumbnail.source;
  }
  return null;
}

async function download(slug: string, url: string): Promise<string | null> {
  await mkdir(DIR, { recursive: true });
  const tmpPath = path.join(DIR, `${slug}.tmp`);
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
    const { rename } = await import("node:fs/promises");
    await rename(tmpPath, path.join(DIR, `${slug}${ext}`));
    return ext;
  } catch {
    return null;
  }
}

async function main() {
  const manifest = JSON.parse(await readFile(path.join(ROOT, "public/images/manifest.json"), "utf8")) as {
    creatures: Record<string, string>;
    items: Record<string, string>;
  };
  const manifestKey = KIND === "creature" ? "creatures" : "items";

  const rows = await (KIND === "creature"
    ? db.creature.findMany({ select: { slug: true, name: true } })
    : db.item.findMany({ select: { slug: true, name: true } }));

  const missing: Array<{ slug: string; name: string }> = [];
  for (const row of rows) {
    if (manifest[manifestKey][row.slug]) continue;
    if (await alreadyDownloaded(row.slug)) continue;
    missing.push(row);
  }
  console.log(`${missing.length} ${KIND}s faltando sprite de ${rows.length} no banco`);

  let ok = 0;
  for (const row of missing) {
    const url = await resolveUrl(row.name);
    await sleep(DELAY_MS);
    if (!url) {
      console.log(`  ✗ ${row.slug} (${row.name}) — sem URL resolvida`);
      continue;
    }
    const ext = await download(row.slug, url);
    if (ext) {
      manifest[manifestKey][row.slug] = ext.replace(".", "");
      ok++;
      console.log(`  ✓ ${row.slug}${ext}`);
    } else {
      console.log(`  ✗ ${row.slug} — download falhou`);
    }
    await sleep(DELAY_MS);
  }

  await writeFile(path.join(ROOT, "public/images/manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(`\nConcluído: ${ok}/${missing.length} sprites baixados. manifest.json atualizado.`);
  await db.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
