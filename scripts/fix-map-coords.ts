/**
 * Corrige as coordenadas reais dos waypoints/rotas do mapa no banco existente,
 * sem rodar o seed completo (que apagaria o catálogo importado do TibiaWiki).
 *
 * Uso: npx tsx scripts/fix-map-coords.ts
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

// Arena & Zoo Quarter de Yalahar — coordenadas reais (superfície z=7),
// antes apontavam para a região de Thais.
const WAYPOINT_FIXES: Record<string, { x: number; y: number }> = {
  "Arena — entrada": { x: 32803, y: 31234 },
  "Arena — corredor norte": { x: 32818, y: 31222 },
  "Zoo — tigers": { x: 32837, y: 31248 },
};

async function main() {
  for (const [name, coords] of Object.entries(WAYPOINT_FIXES)) {
    const wp = await db.waypoint.findFirst({ where: { name } });
    if (!wp) {
      console.log(`waypoint não encontrado: ${name}`);
      continue;
    }
    await db.waypoint.update({ where: { id: wp.id }, data: coords });
    console.log(`waypoint atualizado: ${name} -> x=${coords.x} y=${coords.y}`);
  }

  const route = await db.huntRoute.findFirst({ where: { name: { contains: "Tigers" } } });
  if (route) {
    await db.huntRoute.update({
      where: { id: route.id },
      data: {
        description: "Rota circular pela Arena & Zoo Quarter de Yalahar (coordenadas reais, z=7).",
        waypointsJson: JSON.stringify([
          { x: 32803, y: 31234, z: 7, label: "Entrada" },
          { x: 32818, y: 31222, z: 7, label: "Corredor norte" },
          { x: 32837, y: 31248, z: 7, label: "Sala dos tigers" },
        ]),
      },
    });
    console.log("rota atualizada: Rota principal — Tigers");
  }

  // Vínculo correto do waypoint da Falcon Bastion para a hunt falcon-bastion-edron
  const falconHunt = await db.huntLocation.findUnique({ where: { slug: "falcon-bastion-edron" } });
  const falconWp = await db.waypoint.findFirst({ where: { name: { contains: "Falcon Bastion" } } });
  if (falconHunt && falconWp && falconWp.huntLocationId !== falconHunt.id) {
    await db.waypoint.update({ where: { id: falconWp.id }, data: { huntLocationId: falconHunt.id } });
    console.log("waypoint Falcon Bastion vinculado a falcon-bastion-edron");
  }

  await db.mapRegion.update({
    where: { slug: "yalahar" },
    data: { description: "Arena & Zoo Quarter de Yalahar — respawn de Mutated Tigers (coordenadas reais do mapa Tibia, superfície z=7)." },
  });
  console.log("descrição da região Yalahar atualizada");

  await db.$disconnect();
  console.log("ok");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
