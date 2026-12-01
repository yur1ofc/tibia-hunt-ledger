/**
 * Preenche com PNG transparente 256x256 os tiles faltantes dentro do
 * bounding box de cada andar — elimina os 404 de tiles do mapa para
 * coordenadas dentro da área coberta (fora dela o errorTileUrl assume).
 *
 * Uso: node scripts/fill-map-tiles.mjs
 */
import { readdir, mkdir, writeFile, copyFile } from "node:fs/promises";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TILES = path.join(ROOT, "public", "map-tiles");

// Gera um PNG 256x256 RGBA totalmente transparente (sem dependências).
function makeTransparentPng(size = 256) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) raw[y * (size * 4 + 1)] = 0; // filtro 0
  const idat = zlib.deflateSync(raw);
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const png = makeTransparentPng();
const tmpPng = path.join(ROOT, ".tmp-transparent-tile.png");
await writeFile(tmpPng, png);

let filled = 0;
for (let floor = 0; floor <= 15; floor++) {
  const dir = path.join(TILES, String(floor), "0");
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    continue; // andar sem tiles
  }
  const xs = [];
  const ys = [];
  const existing = new Set();
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const tx = Number(e.name);
    if (!Number.isInteger(tx)) continue;
    xs.push(tx);
    const files = await readdir(path.join(dir, e.name));
    for (const f of files) {
      const m = f.match(/^(-?\d+)\.png$/);
      if (!m) continue;
      const ty = Number(m[1]);
      ys.push(ty);
      existing.add(`${tx}/${ty}`);
    }
  }
  if (xs.length === 0) continue;
  // +1 tile de margem em volta do bbox real — cobre as bordas que o Leaflet
  // pede por causa do MAP_BOUNDS com margem e do keepBuffer.
  const MARGIN = 1;
  const minX = Math.min(...xs) - MARGIN, maxX = Math.max(...xs) + MARGIN;
  const minY = Math.min(...ys) - MARGIN, maxY = Math.max(...ys) + MARGIN;
  for (let tx = minX; tx <= maxX; tx++) {
    for (let ty = minY; ty <= maxY; ty++) {
      if (existing.has(`${tx}/${ty}`)) continue;
      const target = path.join(dir, String(tx), `${ty}.png`);
      await mkdir(path.dirname(target), { recursive: true });
      await copyFile(tmpPng, target);
      filled++;
    }
  }
  console.log(`z=${floor}: bbox x[${minX}..${maxX}] y[${minY}..${maxY}], ${existing.size} existentes`);
}
await import("node:fs/promises").then((fs) => fs.unlink(tmpPng).catch(() => {}));
console.log(`\nTotal preenchido: ${filled} tiles transparentes.`);
