const { PrismaClient } = require('@prisma/client');
const { createHash } = require('node:crypto');
const db = new PrismaClient();

async function main() {
  const sessions = await db.authSession.findMany();
  for (const s of sessions) {
    console.log('Session:', s.id, 'userId:', s.userId, 'tokenHash:', s.tokenHash, 'expiresAt:', s.expiresAt);
  }
  await db.$disconnect();
}

main();