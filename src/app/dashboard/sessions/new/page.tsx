import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, buttonStyles, EmptyState } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { SessionForm } from "@/components/session-form";
import { SAMPLE_ANALYZER_TEXT } from "@/lib/analyzer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nova sessão" };

export default async function NewSessionPage() {
  const user = await requireUser("/dashboard/sessions/new");

  const [characters, hunts, items, events] = await Promise.all([
    db.character.findMany({
      where: { userId: user.id },
      orderBy: { level: "desc" },
      select: { id: true, name: true, vocation: true, level: true, accountType: true },
    }),
    db.huntLocation.findMany({
      orderBy: { name: "asc" },
      include: {
        creatures: {
          include: { creature: { select: { id: true, name: true, xp: true } } },
        },
      },
    }),
    db.item.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, npcValue: true, marketValue: true, category: true, isConsumable: true },
    }),
    db.gameEvent.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, kind: true } }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Registrar"
        title="Nova sessão de hunt"
        description="Importe o analyzer para preencher os números e adicione o contexto que só você sabe: set, imbuements, rotação e pulls."
        actions={
          <Link href="/dashboard/sessions" className={buttonStyles("secondary")}>
            <Icon name="arrow-left" size={15} />
            Voltar
          </Link>
        }
      />

      {characters.length === 0 ? (
        <EmptyState
          icon="user"
          title="Você precisa de um personagem"
          description="Cadastre um personagem com vocação, level e skills antes de registrar a primeira sessão."
          action={
            <Link href="/dashboard/characters" className={buttonStyles("primary")}>
              <Icon name="plus" size={15} />
              Cadastrar personagem
            </Link>
          }
        />
      ) : (
        <SessionForm
          characters={characters}
          hunts={hunts.map((hunt) => ({
            id: hunt.id,
            slug: hunt.slug,
            name: hunt.name,
            city: hunt.city,
            minLevel: hunt.minLevel,
            maxLevel: hunt.maxLevel,
            creatures: hunt.creatures.map((entry) => ({
              id: entry.creature.id,
              name: entry.creature.name,
              xp: entry.creature.xp,
            })),
          }))}
          items={items}
          events={events}
          sampleAnalyzer={SAMPLE_ANALYZER_TEXT}
        />
      )}
    </>
  );
}
