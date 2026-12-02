import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { AuthForm } from "@/components/auth-form";
import { FirebaseAuthButtons } from "@/components/firebase-auth-buttons";
import { FirebaseAuthRedirect } from "@/components/firebase-auth-redirect";
import { Card } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";

export const metadata = { title: "Criar conta" };

const INCLUDED = [
  "Personagens ilimitados com snapshot por sessão",
  "Importador de analyzer em texto ou JSON",
  "Dashboard com gráficos de XP/h e lucro/h",
  "Comparador com deltas percentuais",
  "Catálogo público e filtros da comunidade",
];

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="grid w-full max-w-5xl gap-10 lg:grid-cols-[1fr_400px] lg:items-center">
      <FirebaseAuthRedirect nextPath="/dashboard" />
      <div className="hidden lg:block">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">Comece agora</p>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-tight tracking-wide text-ink-100">
          Um diário de caça
          <br />
          <span className="text-ember-300">digno de Tibia.</span>
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-400">
          Registre o que o analyzer não mostra: set, imbuements, rotação, pulls e a intenção por trás
          de cada sessão.
        </p>

        <ul className="mt-8 space-y-2.5">
          {INCLUDED.map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-[13px] text-ink-300">
              <Icon name="check" size={14} className="mt-0.5 shrink-0 text-emerald-accent" />
              {item}
            </li>
          ))}
        </ul>

        <div className="mt-8 grid max-w-md grid-cols-3 gap-3">
          {[
            { value: "4", label: "vocações" },
            { value: "6", label: "faixas de level" },
            { value: "3", label: "metas de hunt" },
          ].map((entry) => (
            <div key={entry.label} className="rounded-lg border border-white/[0.06] bg-ink-900/50 px-3 py-3 text-center">
              <p className="font-display text-lg font-semibold text-ember-300">{entry.value}</p>
              <p className="text-[10px] uppercase tracking-[0.1em] text-ink-500">{entry.label}</p>
            </div>
          ))}
        </div>
      </div>

      <Card className="p-6 sm:p-7">
        <h2 className="font-display text-xl font-semibold tracking-wide text-ink-100">Criar conta</h2>
        <p className="mt-1 text-xs text-ink-400">Leva menos de um minuto. Sem cartão.</p>
        <div className="mt-6">
          <AuthForm mode="register" showDemo={isDatabaseConfigured} />
        </div>
        <FirebaseAuthButtons mode="register" />
        {!isDatabaseConfigured ? (
          <p className="mt-4 flex items-start gap-2 rounded-lg border border-arcane-accent/25 bg-arcane-accent/[0.08] px-3 py-2.5 text-[11px] leading-relaxed text-ink-300">
            <Icon name="info" size={13} className="mt-0.5 shrink-0 text-arcane-accent" />
            Em produção, sua conta é criada com o login do Google (Firebase Auth) pelo botão acima — o
            cadastro por e-mail/senha funciona apenas no ambiente local com banco configurado.
          </p>
        ) : null}
        <p className="mt-6 text-[10px] leading-relaxed text-ink-600">
          {isDatabaseConfigured
            ? "Seus dados ficam no banco local do projeto. Este é um app independente, não afiliado à CipSoft."
            : "Seus dados ficam no Firebase do projeto. Este é um app independente, não afiliado à CipSoft."}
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
