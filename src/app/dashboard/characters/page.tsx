import { requireUser } from "@/lib/auth";
import { getCharactersWithStats } from "@/lib/characters-store";
import { PageHeader, EmptyState } from "@/components/ui/primitives";
import { CharacterManager, type CharacterRecord } from "@/components/character-manager";
import { Icon } from "@/components/ui/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Personagens" };

export default async function CharactersPage() {
  const user = await requireUser("/dashboard/characters");

  const records = await getCharactersWithStats(user.id);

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
    sessionCount: character.sessionCount,
    avgXpPerHour: character.avgXpPerHour,
    totalHours: character.totalHours,
    lastSessionAt: character.lastSessionAt,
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
