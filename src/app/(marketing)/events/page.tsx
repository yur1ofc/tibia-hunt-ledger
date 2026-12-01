import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { eventKindLabel, getGameEvents } from "@/features/community/events";
import { formatDate, formatInt } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Eventos",
  description: "Eventos do jogo cadastrados no Hunt Ledger e quantas sessões públicas foram registradas neles.",
};

export default async function EventsPage() {
  const events = await getGameEvents();
  const now = new Date();
  const active = events.filter((event) => (!event.endsAt || event.endsAt >= now) && (!event.startsAt || event.startsAt <= now));

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.05]">
        <div className="pointer-events-none absolute inset-0 hl-grid-bg" />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">
            Calendário do jogo
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-wide text-ink-100">Eventos</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-400">
            Double XP, Rapid Respawn e eventos sazonais cadastrados. Sessões feitas durante eventos ficam
            separadas das médias padrão do catálogo de hunts.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="calendar" size={12} /> {formatInt(active.length)} ativos agora
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="sparkles" size={12} /> {formatInt(events.length)} eventos cadastrados
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        {events.length === 0 ? (
          <EmptyState icon="calendar" title="Nenhum evento cadastrado" description="Os eventos aparecem aqui conforme são registrados." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {events.map((event) => {
              const isActive = active.some((entry) => entry.slug === event.slug);
              return (
                <Card key={event.slug} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-lg font-semibold tracking-wide text-ink-100">{event.name}</h2>
                    <Badge tone={isActive ? "gold" : "neutral"}>{isActive ? "ativo" : eventKindLabel(event.kind)}</Badge>
                  </div>
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-500">
                    {eventKindLabel(event.kind)}
                  </p>
                  {event.description ? (
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-400">{event.description}</p>
                  ) : null}
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-500">
                    {event.startsAt ? <span>início: {formatDate(event.startsAt)}</span> : null}
                    {event.endsAt ? <span>fim: {formatDate(event.endsAt)}</span> : null}
                    <span className="inline-flex items-center gap-1">
                      <Icon name="swords" size={11} /> {formatInt(event.sessionCount)} sessões públicas
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
