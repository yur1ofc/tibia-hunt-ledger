import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getUserDashboard } from "@/features/sessions/queries";
import { SessionTrendPanel } from "@/components/charts";
import {
  Avatar,
  Badge,
  buttonStyles,
  Card,
  EmptyState,
  PageHeader,
  StatCard,
  VocationBadge,
} from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { BalanceValue, SessionRow } from "@/components/sessions";
import { formatCompact, formatDuration, formatGp, formatInt, formatPercent } from "@/lib/format";
import type { Vocation } from "@/lib/domain";

export const dynamic = "force-dynamic";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  const data = await getUserDashboard(user.id);
  const { stats, recentSessions, huntBreakdown, characters, sessions } = data;

  const trendSessions = sessions.slice(-10).map((session) => ({
    id: session.id,
    startedAt: session.startedAt,
    hunt: session.hunt.name,
    xpPerHour: session.xpPerHour,
    balancePerHour: session.balancePerHour,
    suppliesPerHour: session.suppliesPerHour,
  }));

  if (stats.totalSessions === 0) {
    return (
      <>
        <PageHeader
          eyebrow="Visão geral"
          title={`Bem-vindo, ${user.name.split(" ")[0]}.`}
          description="Seu diário está vazio. Registre a primeira sessão para começar a enxergar padrões."
          actions={
            <Link href="/dashboard/sessions/new" className={buttonStyles("primary")}>
              <Icon name="plus" size={16} />
              Registrar sessão
            </Link>
          }
        />
        <EmptyState
          icon="swords"
          title="Nenhuma hunt registrada ainda"
          description="Importe um analyzer ou preencha os números manualmente. Em menos de um minuto você tem sua primeira linha no histórico."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link href="/dashboard/sessions/new" className={buttonStyles("primary", "md")}>
                <Icon name="upload" size={15} />
                Importar analyzer
              </Link>
              <Link href="/hunts" className={buttonStyles("secondary", "md")}>
                Explorar hunts
              </Link>
            </div>
          }
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Visão geral"
        title={`Bem-vindo, ${user.name.split(" ")[0]}.`}
        description={`${formatInt(stats.totalSessions)} sessões registradas, ${formatDuration(stats.totalHours * 60)} de hunt. Aqui está o retrato do seu diário.`}
        actions={
          <>
            <Link href="/dashboard/compare" className={buttonStyles("secondary")}>
              <Icon name="compare" size={15} />
              Comparar
            </Link>
            <Link href="/dashboard/sessions/new" className={buttonStyles("primary")}>
              <Icon name="plus" size={16} />
              Nova sessão
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="XP/h consolidado"
          value={formatCompact(stats.xpPerHour)}
          hint={
            stats.recentXpDelta !== null ? (
              <span className="inline-flex items-center gap-1">
                <Icon
                  name={stats.recentXpDelta >= 0 ? "trend-up" : "trend-down"}
                  size={12}
                  className={stats.recentXpDelta >= 0 ? "text-emerald-accent" : "text-crimson-accent"}
                />
                {formatPercent(stats.recentXpDelta)} vs. 7 sessões anteriores
              </span>
            ) : (
              "Média de todas as suas sessões"
            )
          }
          icon="chart"
        />
        <StatCard
          label="Lucro/h consolidado"
          value={<BalanceValue value={stats.balancePerHour} compact />}
          hint={
            stats.recentBalanceDelta !== null ? (
              <span className="inline-flex items-center gap-1">
                <Icon
                  name={stats.recentBalanceDelta >= 0 ? "trend-up" : "trend-down"}
                  size={12}
                  className={stats.recentBalanceDelta >= 0 ? "text-emerald-accent" : "text-crimson-accent"}
                />
                {formatPercent(stats.recentBalanceDelta)} vs. período anterior
              </span>
            ) : (
              `Supplies médios: ${formatGp(stats.avgSuppliesPerHour, true)}/h`
            )
          }
          icon="coins"
          tone={stats.balancePerHour >= 0 ? "emerald" : "crimson"}
        />
        <StatCard
          label="XP acumulado"
          value={formatCompact(stats.totalXp)}
          hint={`${formatInt(stats.totalSessions)} sessões · ${stats.publicSessions} públicas`}
          icon="sparkles"
          tone="arcane"
        />
        <StatCard
          label="Horas de hunt"
          value={`${formatInt(stats.totalHours)}h`}
          hint={`${formatGp(stats.totalBalance, true)} de balance acumulado`}
          icon="clock"
          tone={stats.totalBalance >= 0 ? "emerald" : "crimson"}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink-100">Evolução recente</h2>
              <p className="mt-0.5 text-xs text-ink-400">Normalizado por hora — qualquer duração é comparável.</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2 py-1 text-[10px] text-ink-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-accent" />
              {formatDuration(stats.totalHours * 60)} registradas
            </span>
          </div>
          <div className="mt-5">
            <SessionTrendPanel sessions={trendSessions} />
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink-100">Por hunt</h2>
              <Link href="/dashboard/sessions" className="text-[11px] text-ink-500 hover:text-ink-300">
                ver histórico
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {huntBreakdown.map((entry) => {
                const max = Math.max(...huntBreakdown.map((item) => item.xpPerHour), 1);
                return (
                  <div key={entry.slug}>
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="flex items-center gap-2 text-ink-200">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.accent }} />
                        {entry.name}
                        <span className="text-[10px] text-ink-600">{entry.count}x</span>
                      </span>
                      <span className="font-display text-[12px] text-ember-300">{formatCompact(entry.xpPerHour)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${(entry.xpPerHour / max) * 100}%`, backgroundColor: entry.accent }}
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-ink-600">{formatGp(entry.balancePerHour, true)}/h de lucro</p>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink-100">Personagens</h2>
              <Link href="/dashboard/characters" className="text-[11px] text-ink-500 hover:text-ink-300">
                gerenciar
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {characters.slice(0, 4).map((character) => (
                <Link
                  key={character.id}
                  href={`/dashboard/sessions?character=${encodeURIComponent(character.name)}`}
                  className="flex items-center gap-2.5 rounded-lg border border-white/[0.04] bg-ink-900/40 px-2.5 py-2 transition-colors hover:border-white/[0.1]"
                >
                  <Avatar name={character.name} size={30} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-medium text-ink-100">{character.name}</span>
                    <span className="block text-[10px] text-ink-500">
                      Lv {character.level} · {character.sessionCount} sessões
                    </span>
                  </span>
                  <VocationBadge vocation={character.vocation as Vocation} short />
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink-100">Sessões recentes</h2>
            <p className="mt-0.5 text-xs text-ink-400">As últimas hunts registradas no seu diário.</p>
          </div>
          <Link href="/dashboard/sessions" className={buttonStyles("ghost", "sm")}>
            Ver todas
            <Icon name="arrow-right" size={13} />
          </Link>
        </div>
        <div className="space-y-2">
          {recentSessions.map((session) => (
            <SessionRow key={session.id} session={session} />
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ember-400/15 bg-ember-400/[0.04] px-4 py-3.5">
        <p className="flex items-center gap-2 text-xs text-ink-300">
          <Icon name="sparkles" size={15} className="text-ember-300" />
          Quer comparar duas sessões do mesmo respawn? O comparador calcula deltas absolutos e percentuais.
        </p>
        <Link href="/dashboard/compare" className={buttonStyles("gold-outline", "sm")}>
          Abrir comparador
        </Link>
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-[10px] text-ink-600">
        <Icon name="info" size={11} />
        XP/h é normalizado pela duração; use o indicador de stamina para comparar sessões em condições iguais.
      </p>
    </>
  );
}
