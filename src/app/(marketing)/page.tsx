import Link from "next/link";
import { Badge, buttonStyles, Card, VocationBadge } from "@/components/ui/primitives";
import { Icon, LogoMark } from "@/components/ui/icons";
import { HuntCard, SeeAllLink } from "@/components/community";
import { BoostedCard } from "@/components/boosted-card";
import { getCommunityHighlights, getPlatformStats } from "@/features/community/queries";
import { formatCompact, formatGp, formatInt } from "@/lib/format";
import { VOCATIONS } from "@/lib/domain";
import { isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    icon: "upload" as const,
    title: "Importe o analyzer",
    body: "Cole o texto ou envie o JSON do Hunt Analyzer. O parser entende pt-BR e inglês, normaliza qualquer duração e mostra o que não conseguiu ler — sem inventar números.",
    accent: "#e8b056",
  },
  {
    icon: "chart" as const,
    title: "Veja o que realmente muda",
    body: "XP/h, loot/h, supplies/h e lucro líquido por hora. Seu histórico deixa de ser screenshot e vira série temporal comparável.",
    accent: "#4ec9a0",
  },
  {
    icon: "compare" as const,
    title: "Compare duas sessões",
    body: "Mesmo respawn, set ou rotação diferentes? Coloque lado a lado e veja deltas absolutos e percentuais em cada métrica.",
    accent: "#9b87f5",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Crie seu diário",
    body: "Cadastre personagens com vocação, level, skills e tipo de conta. Cada sessão guarda um snapshot do personagem.",
  },
  {
    step: "02",
    title: "Registre ou importe",
    body: "Cole o analyzer, ajuste o que faltar e preencha o contexto que o jogo não conta: set, imbuements, rotação, pulls e notas.",
  },
  {
    step: "03",
    title: "Aprenda com a comunidade",
    body: "Publique sessões e veja médias por faixa de level e vocação, sempre separando eventos como Double XP da média normal.",
  },
];

export default async function LandingPage() {
  const [stats, highlights] = await Promise.all([getPlatformStats(), getCommunityHighlights(3)]);
  const dbOn = isDatabaseConfigured;

  return (
    <>
      {/* ── Hero ─────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-white/[0.05]">
        <div className="pointer-events-none absolute inset-0 hl-grid-bg" />
        <div
          className={`relative mx-auto grid w-full max-w-7xl gap-14 px-4 pb-20 pt-16 sm:px-6 lg:items-center lg:pb-28 lg:pt-24 ${dbOn ? "lg:grid-cols-[1.15fr_0.85fr]" : ""}`}
        >
          <div className="animate-fade-up">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="gold" icon="sparkles">
                Diário + análise para Tibia
              </Badge>
              {dbOn ? <Badge tone="neutral">seed pronta para explorar</Badge> : null}
            </div>

            <h1 className="mt-6 font-display text-[2.6rem] font-semibold leading-[1.08] tracking-wide text-ink-100 sm:text-6xl">
              Cada hunt conta
              <br />
              uma história.
              <span className="block bg-gradient-to-r from-ember-300 via-ember-400 to-ember-600 bg-clip-text text-transparent">
                Os números contam o resto.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-ink-300">
              Hunt Ledger registra suas sessões, importa analyzers e transforma XP, loot e supplies em
              decisões. Descubra o que funciona no seu level — e o que a comunidade está fazendo melhor.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/register" className={buttonStyles("primary", "lg")}>
                Começar meu diário
                <Icon name="arrow-right" size={17} />
              </Link>
              <Link href="/hunts" className={buttonStyles("secondary", "lg")}>
                <Icon name="compass" size={16} />
                Explorar hunts
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-ink-500">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" size={12} className="text-emerald-accent" />
                Grátis, sem cartão
              </span>
              {dbOn ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="check" size={12} className="text-emerald-accent" />
                    Dados locais (SQLite)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="check" size={12} className="text-emerald-accent" />
                    Conta demo pronta
                  </span>
                </>
              ) : null}
            </div>

            {dbOn ? (
              <Card className="mt-8 inline-flex flex-wrap items-center gap-x-4 gap-y-1.5 border-ember-400/20 bg-ember-400/[0.05] px-4 py-3 text-[12px]">
                <span className="font-semibold text-ember-200">Conta de demonstração</span>
                <span className="font-mono text-ink-300">demo@huntledger.gg</span>
                <span className="font-mono text-ink-300">demo1234</span>
              </Card>
            ) : null}
          </div>

          {/* Dashboard preview (mock — só com banco local/SQLite) */}
          {dbOn ? (
          <div className="relative animate-fade-up lg:justify-self-end">
            <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-tr from-ember-400/15 via-transparent to-arcane-accent/15 blur-2xl" />
            <Card className="w-full max-w-md overflow-hidden p-0">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
                <div className="flex items-center gap-2">
                  <LogoMark size={26} />
                  <span className="font-display text-[13px] font-semibold tracking-[0.08em] text-ink-100">
                    HUNT<span className="text-ember-400">LEDGER</span>
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-accent/25 bg-emerald-accent/10 px-2 py-0.5 text-[10px] text-emerald-accent">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-accent" />
                  ao vivo
                </span>
              </div>

              <div className="p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-500">
                  Última sessão · Mutated Tigers
                </p>
                <div className="mt-2 flex items-end justify-between">
                  <p className="font-display text-3xl font-semibold text-ember-300">
                    384<span className="text-base text-ink-400">k xp/h</span>
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-accent/10 px-2 py-1 text-[11px] font-semibold text-emerald-accent">
                    <Icon name="trend-up" size={12} /> +43,3%
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    { label: "Loot/h", value: "312k", tone: "text-ink-100" },
                    { label: "Supplies/h", value: "216k", tone: "text-ink-200" },
                    { label: "Lucro/h", value: "96k", tone: "text-emerald-accent" },
                  ].map((entry) => (
                    <div key={entry.label} className="rounded-lg border border-white/[0.05] bg-ink-900/70 p-2.5">
                      <p className="text-[9px] uppercase tracking-[0.12em] text-ink-500">{entry.label}</p>
                      <p className={`mt-0.5 font-display text-sm font-semibold ${entry.tone}`}>{entry.value}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-lg border border-white/[0.05] bg-ink-900/70 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-ink-500">XP/h nas últimas 8 sessões</p>
                    <span className="text-[10px] text-ink-600">Borin Ironfoot</span>
                  </div>
                  <svg viewBox="0 0 300 78" className="mt-2 w-full" aria-hidden="true">
                    <defs>
                      <linearGradient id="hero-spark" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#e8b056" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#e8b056" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M4 62 44 55 84 58 124 42 164 47 204 30 244 34 292 14"
                      fill="none"
                      stroke="#e8b056"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M4 62 44 55 84 58 124 42 164 47 204 30 244 34 292 14V78H4Z"
                      fill="url(#hero-spark)"
                    />
                    <circle cx="292" cy="14" r="3.5" fill="#08090c" stroke="#e8b056" strokeWidth="2" />
                  </svg>
                </div>

                <div className="mt-3 flex items-center gap-1.5">
                  {VOCATIONS.map((vocation) => (
                    <VocationBadge key={vocation} vocation={vocation} short />
                  ))}
                  <span className="ml-auto text-[10px] text-ink-600">4 vocações</span>
                </div>
              </div>
            </Card>
          </div>
          ) : null}
        </div>
      </section>

      {/* ── Stats strip ──────────────────────── */}
      <section className="border-b border-white/[0.05] bg-ink-950/50">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-px px-4 sm:px-6 md:grid-cols-4">
          {[
            { label: "Sessões registradas", value: formatInt(stats.sessions) },
            { label: "Sessões públicas", value: formatInt(stats.publicSessions) },
            { label: "XP/h médio (público)", value: formatCompact(stats.avgXpPerHour) },
            { label: "Lucro/h médio", value: formatGp(stats.avgProfitPerHour, true) },
          ].map((entry) => (
            <div key={entry.label} className="px-2 py-6 text-center md:py-7">
              <p className="font-display text-2xl font-semibold text-ink-100">{entry.value}</p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-500">
                {entry.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Boosted do dia ───────────────────── */}
      <section className="mx-auto w-full max-w-7xl px-4 pt-10 sm:px-6">
        <BoostedCard />
      </section>

      {/* ── Features ─────────────────────────── */}
      <section className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">
            Feito para decidir, não só registrar
          </p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-wide text-ink-100">
            Menos achismo. Mais hunt.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-400">
            Um analyzer responde &ldquo;quanto&rdquo;. O Hunt Ledger responde &ldquo;por quê&rdquo; e
            &ldquo;o que mudar na próxima&rdquo;.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <Card key={feature.title} className="relative overflow-hidden p-6">
              <span
                className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-[0.12] blur-2xl"
                style={{ backgroundColor: feature.accent }}
              />
              <span
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border"
                style={{
                  color: feature.accent,
                  borderColor: `${feature.accent}33`,
                  backgroundColor: `${feature.accent}12`,
                }}
              >
                <Icon name={feature.icon} size={19} />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-ink-100">{feature.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-400">{feature.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* ── Highlights ───────────────────────── */}
      <section className="border-y border-white/[0.05] bg-ink-950/40">
        <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">
                Observatório da comunidade
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-wide text-ink-100">
                O que está funcionando agora
              </h2>
              <p className="mt-2 max-w-xl text-sm text-ink-400">
                Médias calculadas apenas com sessões públicas fora de eventos. Números reais de quem
                registrou a hunt.
              </p>
            </div>
            <SeeAllLink href="/hunts" label="Ver catálogo completo" />
          </div>

          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {highlights.map((hunt) => (
              <HuntCard key={hunt.slug} hunt={hunt} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Steps + importer ─────────────────── */}
      <section className="mx-auto grid w-full max-w-7xl gap-14 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">Como funciona</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-wide text-ink-100">
            Do analyzer ao insight em três passos
          </h2>
          <div className="mt-8 space-y-6">
            {STEPS.map((step) => (
              <div key={step.step} className="flex gap-4">
                <span className="font-display text-sm font-semibold text-ember-400/70">{step.step}</span>
                <div className="border-l border-white/[0.07] pl-4">
                  <h3 className="text-sm font-semibold text-ink-100">{step.title}</h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-400">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Card className="overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
            <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
              <Icon name="file" size={13} /> analyzer.txt
            </span>
            <span className="rounded border border-emerald-accent/25 bg-emerald-accent/10 px-1.5 py-0.5 text-[10px] text-emerald-accent">
              reconhecido
            </span>
          </div>
          <pre className="overflow-x-auto px-5 py-5 font-mono text-[11.5px] leading-relaxed text-ink-300">
            <code>{`Hunt Analyzer
Session data: From 2026-11-21, 19:04 to 2026-11-21, 20:36
Session: 01:32h
XP Gained: 1,248,000
Loot: 486,300
Supplies: 132,400
Balance: 353,900

Killed Creatures:
Mutated Tiger   312   110
Mutated Rat      96    85

Loot:
Sabretooth       18   320
Mutated Tiger Skin 9  150

Supplies used:
Great Health Potion 208  41,600
Mana Potion         518  25,900`}</code>
          </pre>
          <div className="grid grid-cols-3 gap-px border-t border-white/[0.06] bg-white/[0.04]">
            {[
              { label: "XP/h", value: "813.913" },
              { label: "Lucro/h", value: "230.804" },
              { label: "Duração", value: "1h 32min" },
            ].map((entry) => (
              <div key={entry.label} className="bg-ink-900/80 px-3 py-3 text-center">
                <p className="text-[9px] uppercase tracking-[0.14em] text-ink-500">{entry.label}</p>
                <p className="mt-0.5 font-display text-sm font-semibold text-ember-300">{entry.value}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* ── Final CTA ────────────────────────── */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6">
        <Card className="relative overflow-hidden border-ember-400/20 px-6 py-12 text-center sm:px-12">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-ember-400/[0.08] via-transparent to-arcane-accent/[0.08]" />
          <div className="relative">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-ember-400/30 bg-ember-400/10 text-ember-300">
              <Icon name="flame" size={22} />
            </span>
            <h2 className="mt-5 font-display text-3xl font-semibold tracking-wide text-ink-100">
              Sua próxima hunt pode ser a melhor.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-ink-400">
              Crie sua conta, importe uma sessão e veja o que muda quando o setup, a rotação ou a
              stamina mudam. Leva menos de um minuto.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href="/register" className={buttonStyles("primary", "lg")}>
                Criar conta grátis
                <Icon name="arrow-right" size={17} />
              </Link>
              <Link href="/login" className={buttonStyles("secondary", "lg")}>
                {dbOn ? "Entrar com a demo" : "Entrar"}
              </Link>
            </div>
            {dbOn ? (
              <p className="mt-5 text-[11px] text-ink-600">
                demo@huntledger.gg · demo1234 — histórico completo já populado
              </p>
            ) : null}
          </div>
        </Card>
      </section>
    </>
  );
}
