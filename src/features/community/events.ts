import { db } from "@/lib/db";

export interface GameEventView {
  slug: string;
  name: string;
  kind: string;
  description: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  sessionCount: number;
}

const KIND_LABELS: Record<string, string> = {
  XP: "Double XP",
  LOOT: "Double Loot",
  RESPAWN: "Rapid Respawn",
  SEASONAL: "Sazonal",
  OTHER: "Outro",
};

export function eventKindLabel(kind: string): string {
  return KIND_LABELS[kind] ?? kind;
}

/** Eventos cadastrados (seed) com contagem de sessões públicas vinculadas. */
export async function getGameEvents(): Promise<GameEventView[]> {
  const events = await db.gameEvent.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { sessions: { where: { session: { visibility: "PUBLIC" } } } } },
    },
  });
  return events.map((event) => ({
    slug: event.slug,
    name: event.name,
    kind: event.kind,
    description: event.description,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    sessionCount: event._count.sessions,
  }));
}
