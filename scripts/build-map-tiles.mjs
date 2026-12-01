/**
 * Monta a pirâmide de tiles do mapa real do Tibia em public/map-tiles/{floor}/{x}/{y}.png
 * a partir dos tiles extraídos do tibiamaps.io (dados não confiáveis — mantenha em dir própria).
 *
 * Uso:
 *   node scripts/build-map-tiles.mjs <caminho-da-pasta-com-os-PNGs-extraídos> [destino]
 *
 * Entrada esperada: arquivos Minimap_Color_{x}_{y}_{z}.png (x,y em coordenadas de mapa, z = andar 0..15).
 * Saída: public/map-tiles/{z}/{tx}/{ty}.png onde tx = x/256, ty = y/256 (tiles 256px, zoom 0 no CRS.Simple).
 */
import { readdir, mkdir, copyFile } from "node:fs/promises";
import path from "node:path";

const srcDir = process.argv[2];
const outRoot = process.argv[3] ?? path.resolve(process.cwd(), "public", "map-tiles");

if (!srcDir) {
  console.error("Uso: node scripts/build-map-tiles.mjs <pasta-extraida> [destino]");
  process.exit(1);
}

const TILE = 256;
const files = (await readdir(srcDir)).filter((f) => /^Minimap_Color_\d+_\d+_\d+\.png$/.test(f));
let copied = 0;
const floors = new Set();

for (const file of files) {
  const [, x, y, z] = file.match(/^Minimap_Color_(\d+)_(\d+)_(\d+)\.png$/);
  const tx = Math.floor(Number(x) / TILE);
  const ty = Math.floor(Number(y) / TILE);
  const floor = Number(z);
  floors.add(floor);
  // Estrutura /map-tiles/{andar}/{zoom}/{x}/{y}.png — zoom 0 é a resolução nativa
  // dos tiles 256px (1 tile = 256 coordenadas de jogo).
  const dir = path.join(outRoot, String(floor), "0", String(tx));
  await mkdir(dir, { recursive: true });
  await copyFile(path.join(srcDir, file), path.join(dir, `${ty}.png`));
  copied++;
}

console.log(`Copiados ${copied} tiles para ${outRoot}`);
console.log(`Andares presentes: ${[...floors].sort((a, b) => a - b).join(", ")}`);
