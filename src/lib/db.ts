import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Camada de acesso a dados com FALLBACK SEGURO:
 * - com DATABASE_URL configurado (dev local), usa Prisma/SQLite normalmente;
 * - sem DATABASE_URL (ex.: produção na Vercel antes da migração completa),
 *   não estoura 500: as leituras devolvem resultado vazio e as páginas
 *   renderizam estados vazios; o compartilhamento público cai no Firestore
 *   (ver o fallback do GET /api/sessions e src/lib/characters-store.ts).
 */
export const isDatabaseConfigured = Boolean(process.env.DATABASE_URL);

function emptyResultFor(method: string): unknown {
  if (method === "findMany" || method === "groupBy" || method === "$transaction") return [];
  if (method === "count") return 0;
  if (method === "aggregate") return { _count: 0, _sum: {}, _avg: {}, _min: {}, _max: {} };
  if (method.startsWith("$queryRaw")) return [];
  return null; // findUnique, findFirst, create, upsert, ...
}

function modelFallback(): unknown {
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (typeof prop !== "string" || prop === "then") return undefined;
        return async () => emptyResultFor(prop);
      },
    },
  );
}

function createFallbackClient(): PrismaClient {
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (typeof prop !== "string") return undefined;
        if (prop === "then") return undefined;
        if (prop === "$connect" || prop === "$disconnect") return async () => {};
        if (prop.startsWith("$")) return async () => emptyResultFor(prop);
        return modelFallback();
      },
    },
  ) as unknown as PrismaClient;
}

const realClient = isDatabaseConfigured
  ? globalForPrisma.prisma ??
    new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    })
  : null;

if (realClient && process.env.NODE_ENV !== "production") globalForPrisma.prisma = realClient;

export const db: PrismaClient = realClient ?? createFallbackClient();
