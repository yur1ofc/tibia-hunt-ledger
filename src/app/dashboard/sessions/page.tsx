import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getUserHuntOptions, getUserSessions } from "@/features/sessions/queries";
import { buttonStyles, Card, EmptyState, PageHeader, Select, Input, Badge } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { SessionRow } from "@/components/sessions";
import { VOCATIONS } from "@/lib/domain";
import { formatCompact, formatDuration, formatGp } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sessões" };

export default async function SessionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser("/dashboard/sessions");
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] ?? "" : value ?? "");

  const filters = {
    q: first(params.q),
    hunt: first(params.hunt),
    vocation: first(params.vocation),
    visibility: first(params.visibility),
    event: first(params.event),
    character: first(params.character),
  };

  const [sessions, huntOptions] = await Promise.all([
    getUserSessions(user.id, filters),
    getUserHuntOptions(user.id),
  ]);

  const totalMinutes = sessions.reduce((total, session) => total + session.durationMinutes, 0);
  const totalXp = sessions.reduce((total, session) => total + session.xpGained, 0);
  const totalBalance = sessions.reduce((total, session) => total + session.balance, 0);
  const hasFilters = Boolean(
    filters.q || filters.hunt || filters.vocation || filters.visibility || filters.event || filters.character,
  );

  return (
    <>
      <PageHeader
        eyebrow="Meu diário"
        title="Histórico de sessões"
        description="Todas as hunts que você registrou, com métricas já normalizadas por hora. Filtre para achar o que precisa comparar."
        actions={
          <Link href="/dashboard/sessions/new" className={buttonStyles("primary")}>
            <Icon name="plus" size={16} />
            Nova sessão
          </Link>
        }
      />

      <Card className="p-4">
        <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_0.8fr_0.8fr_0.8fr_auto] lg:items-end">
          <div>
            <label htmlFor="q" className="hl-label">
              Buscar
            </label>
            <div className="relative">
              <Icon name="search" size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
              <Input id="q" name="q" defaultValue={filters.q} placeholder="Hunt, cidade, personagem..." className="pl-9" />
            </div>
          </div>
          <div>
            <label htmlFor="hunt" className="hl-label">
              Hunt
            </label>
            <Select id="hunt" name="hunt" defaultValue={filters.hunt}>
              <option value="">Todas</option>
              {huntOptions.map((hunt) => (
                <option key={hunt.slug} value={hunt.slug}>
                  {hunt.name} · {hunt.city}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="vocation" className="hl-label">
              Vocação
            </label>
            <Select id="vocation" name="vocation" defaultValue={filters.vocation}>
              <option value="">Todas</option>
              {VOCATIONS.map((vocation) => (
                <option key={vocation} value={vocation}>
                  {vocation.charAt(0) + vocation.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="visibility" className="hl-label">
              Visibilidade
            </label>
            <Select id="visibility" name="visibility" defaultValue={filters.visibility}>
              <option value="">Todas</option>
              <option value="PUBLIC">Públicas</option>
              <option value="PRIVATE">Privadas</option>
            </Select>
          </div>
          <div>
            <label htmlFor="event" className="hl-label">
              Tipo
            </label>
            <Select id="event" name="event" defaultValue={filters.event}>
              <option value="">Todas</option>
              <option value="normal">Fora de evento</option>
              <option value="events">Sessões de evento</option>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <button type="submit" className={buttonStyles("secondary", "md")}>
              <Icon name="filter" size={15} />
              Filtrar
            </button>
            {hasFilters ? (
              <Link href="/dashboard/sessions" className="inline-flex h-10 items-center px-2 text-xs text-ink-500 hover:text-ink-200">
                limpar
              </Link>
            ) : null}
          </div>
          {filters.character ? <input type="hidden" name="character" value={filters.character} /> : null}
        </form>

        {filters.character ? (
          <div className="mt-3 flex items-center gap-2">
            <span className="text-[11px] text-ink-500">Filtrando por personagem:</span>
            <Badge tone="gold" icon="user">
              {filters.character}
            </Badge>
          </div>
        ) : null}
      </Card>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-400">
          <span className="font-semibold text-ink-200">{sessions.length}</span>{" "}
          {sessions.length === 1 ? "sessão" : "sessões"} · {formatDuration(totalMinutes)} ·{" "}
          {formatCompact(totalXp)} xp · {formatGp(totalBalance, true)} de balance
        </p>
        <div className="flex items-center gap-3 text-[11px] text-ink-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-accent" /> públicas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-ink-500" /> privadas
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {sessions.length === 0 ? (
          <EmptyState
            icon="search"
            title={hasFilters ? "Nenhuma sessão com esses filtros" : "Nenhuma sessão registrada"}
            description={
              hasFilters
                ? "Ajuste os filtros ou limpe a busca para ver todo o histórico."
                : "Comece importando um analyzer ou registrando manualmente uma hunt."
            }
            action={
              hasFilters ? (
                <Link href="/dashboard/sessions" className={buttonStyles("secondary", "sm")}>
                  Limpar filtros
                </Link>
              ) : (
                <Link href="/dashboard/sessions/new" className={buttonStyles("primary", "sm")}>
                  Registrar primeira sessão
                </Link>
              )
            }
          />
        ) : (
          sessions.map((session) => <SessionRow key={session.id} session={session} />)
        )}
      </div>
    </>
  );
}
