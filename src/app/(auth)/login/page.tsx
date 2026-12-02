import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { AuthForm } from "@/components/auth-form";
import { FirebaseAuthButtons } from "@/components/firebase-auth-buttons";
import { FirebaseAuthRedirect } from "@/components/firebase-auth-redirect";
import { Card } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";

export const metadata = { title: "Entrar" };

const HIGHLIGHTS = [
  { icon: "chart" as const, text: "Histórico de XP/h, loot/h e lucro/h em uma linha do tempo." },
  { icon: "compare" as const, text: "Comparador lado a lado com deltas absolutos e percentuais." },
  { icon: "users" as const, text: "Médias da comunidade por faixa de level e vocação." },
  { icon: "upload" as const, text: "Importação tolerante do Hunt Analyzer em texto ou JSON." },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  const params = await searchParams;
  const nextValue = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath = nextValue?.startsWith("/") ? nextValue : undefined;

  return (
    <div className="grid w-full max-w-5xl gap-10 lg:grid-cols-[1fr_400px] lg:items-center">
      <FirebaseAuthRedirect nextPath={nextPath} />
      <div className="hidden lg:block">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">Bem-vindo de volta</p>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-tight tracking-wide text-ink-100">
          O diário está aberto.
          <br />
          <span className="text-ember-300">A hunt continua.</span>
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-400">
          Entre para revisar suas sessões, comparar resultados e publicar o que funcionou para a
          comunidade.
        </p>

        <ul className="mt-8 space-y-3">
          {HIGHLIGHTS.map((item) => (
            <li key={item.text} className="flex items-start gap-2.5 text-[13px] text-ink-300">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-ember-400/20 bg-ember-400/[0.07] text-ember-300">
                <Icon name={item.icon} size={13} />
              </span>
              {item.text}
            </li>
          ))}
        </ul>

        {isDatabaseConfigured ? (
          <div className="mt-8 flex items-center gap-2 rounded-lg border border-white/[0.06] bg-ink-900/50 px-3.5 py-3 text-xs text-ink-400">
            <Icon name="info" size={14} className="shrink-0 text-ink-500" />
            A conta demo já vem com personagens, hunts e comparações prontas.
          </div>
        ) : (
          <div className="mt-8 flex items-center gap-2 rounded-lg border border-arcane-accent/25 bg-arcane-accent/[0.08] px-3.5 py-3 text-xs text-ink-300">
            <Icon name="info" size={14} className="shrink-0 text-arcane-accent" />
            Em produção, o acesso é feito com sua conta Google (Firebase Auth) — use o botão abaixo.
          </div>
        )}
      </div>

      <Card className="p-6 sm:p-7">
        <h2 className="font-display text-xl font-semibold tracking-wide text-ink-100">Entrar</h2>
        <p className="mt-1 text-xs text-ink-400">
          {isDatabaseConfigured ? "Use sua conta ou a demo para explorar o app." : "Entre com sua conta Google para acessar seu diário."}
        </p>
        <div className="mt-6">
          <AuthForm mode="login" nextPath={nextPath} showDemo={isDatabaseConfigured} />
        </div>
        <FirebaseAuthButtons mode="login" nextPath={nextPath} />
        <p className="mt-6 text-[10px] leading-relaxed text-ink-600">
          Ao entrar, você concorda que este é um projeto independente e sem vínculo com a CipSoft.
        </p>
        <div className="mt-4 border-t border-white/[0.06] pt-4">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-ink-500 hover:text-ink-300">
            <Icon name="arrow-left" size={13} />
            Voltar para a página inicial
          </Link>
        </div>
      </Card>
    </div>
  );
}
