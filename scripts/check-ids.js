const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

async function main() {
  const characters = await db.character.findMany({
    where: { userId: 'cmwwycbzg002ffnk0soq6szud' },
    select: { id: true, name: true, vocation: true, level: true }
  });
  console.log('Characters:', characters);
  
  const hunts = await db.huntLocation.findMany({
    select: { id: true, name: true, city: true }
  });
  console.log('Hunts:', hunts);
  
  await db.$disconnect();
}

main();