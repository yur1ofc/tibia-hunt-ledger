import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getSessionForUser } from "@/features/sessions/queries";
import { SessionDetailView } from "@/components/sessions";
import { SessionActions } from "@/components/session-actions";
import { buttonStyles } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: `Sessão ${id.slice(-6)}` };
}

export default async function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("/dashboard/sessions");
  const { id } = await params;
  const session = await getSessionForUser(id, user.id);
  if (!session) notFound();

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href={`/hunts/${session.hunt.slug}`} className={buttonStyles("ghost", "sm")}>
          <Icon name="compass" size={14} />
          Ver hunt no catálogo
        </Link>
        <SessionActions sessionId={session.id} visibility={session.visibility} />
      </div>
      <SessionDetailView session={session} backHref="/dashboard/sessions" backLabel="Voltar para o histórico" />
    </>
  );
}
