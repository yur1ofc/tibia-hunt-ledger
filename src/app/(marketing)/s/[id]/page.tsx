import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicSession } from "@/features/sessions/queries";
import { SessionDetailView } from "@/components/sessions";
import { buttonStyles } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getPublicSession(id);
  if (!session) return { title: "Sessão" };
  return {
    title: `${session.title || session.hunt.name} · ${session.characterName}`,
    description: `Sessão pública em ${session.hunt.name}: ${Math.round(session.xpPerHour).toLocaleString("pt-BR")} xp/h.`,
  };
}

export default async function PublicSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getPublicSession(id);
  if (!session) notFound();

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href={`/hunts/${session.hunt.slug}`} className={buttonStyles("ghost", "sm")}>
          <Icon name="arrow-left" size={14} />
          {session.hunt.name}
        </Link>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-500">
          <Icon name="globe" size={12} />
          Sessão pública compartilhada pela comunidade
        </span>
      </div>
      <SessionDetailView
        session={session}
        backHref={`/hunts/${session.hunt.slug}`}
        backLabel="Voltar para a hunt"
      />
    </div>
  );
}
