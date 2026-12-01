import { requireUser } from "@/lib/auth";
import { getUserSessions } from "@/features/sessions/queries";
import { PageHeader } from "@/components/ui/primitives";
import { CompareView, type CompareSession } from "@/components/compare-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Comparador" };

export default async function ComparePage() {
  const user = await requireUser("/dashboard/compare");
  const sessions = await getUserSessions(user.id);

  const compareSessions: CompareSession[] = sessions.map((session) => ({
    id: session.id,
    title: session.title,
    huntName: session.hunt.name,
    huntSlug: session.hunt.slug,
    startedAt: session.startedAt,
    characterName: session.characterName,
    level: session.characterLevel,
    vocation: session.vocation,
    staminaPercent: session.staminaPercent,
    durationMinutes: session.durationMinutes,
    xpGained: session.xpGained,
    lootTotal: session.lootTotal,
    suppliesTotal: session.suppliesTotal,
    balance: session.balance,
    xpPerHour: session.xpPerHour,
    lootPerHour: session.lootPerHour,
    suppliesPerHour: session.suppliesPerHour,
    balancePerHour: session.balancePerHour,
    hasImbuements: session.hasImbuements,
    visibility: session.visibility,
    rotation: session.rotation,
    pullsStrategy: session.pullsStrategy,
    notes: session.notes,
    equipment: Object.fromEntries(Object.entries(session.equipment).filter(([, value]) => Boolean(value))) as Record<
      string,
      string
    >,
  }));

  return (
    <>
      <PageHeader
        eyebrow="Meu diário"
        title="Comparador de sessões"
        description="Coloque duas sessões lado a lado. O comparador normaliza tudo por hora e mostra deltas absolutos e percentuais — mesmo que as durações sejam diferentes."
      />
      <CompareView sessions={compareSessions} />
    </>
  );
}
