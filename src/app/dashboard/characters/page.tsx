import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, EmptyState } from "@/components/ui/primitives";
import { CharacterManager, type CharacterRecord } from "@/components/character-manager";
import { average } from "@/lib/metrics";
import { Icon } from "@/components/ui/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Personagens" };

export default async function CharactersPage() {
  const user = await requireUser("/dashboard/characters");

  const records = await db.character.findMany({
    where: { userId: user.id },
    orderBy: { level: "desc" },
    include: {
      huntSessions: {
        select: { xpPerHour: true, durationMinutes: true, startedAt: true },
        orderBy: { startedAt: "desc" },
      },
    },
  });

  const characters: CharacterRecord[] = records.map((character) => ({
    id: character.id,
    name: character.name,
    vocation: character.vocation,
    level: character.level,
    melee: character.melee,
    distance: character.distance,
    magicLevel: character.magicLevel,
    shielding: character.shielding,
    promoted: character.promoted,
    accountType: character.accountType,
    world: character.world,
    sessionCount: character.huntSessions.length,
    avgXpPerHour: average(character.huntSessions.map((session) => session.xpPerHour)),
    totalHours: character.huntSessions.reduce((total, session) => total + session.durationMinutes, 0) / 60,
    lastSessionAt: character.huntSessions[0]?.startedAt.toISOString() ?? null,
  }));

  return (
    <>
      <PageHeader
        eyebrow="Meu diário"
        title="Personagens"
        description="Cada sessão guarda um snapshot de level, vocação e conta. Assim o histórico continua fiel mesmo depois de você subir de level."
      />

      {characters.length === 0 ? (
        <EmptyState
          icon="user"
          title="Nenhum personagem cadastrado"
          description="Crie o primeiro personagem para começar a registrar sessões e comparar resultados por vocação e level."
          action={
            <p className="flex items-center gap-1.5 text-xs text-ink-400">
              <Icon name="info" size={13} />
              Use o botão “Novo personagem” acima para começar.
            </p>
          }
        />
      ) : null}

      <CharacterManager characters={characters} />
    </>
  );
}
