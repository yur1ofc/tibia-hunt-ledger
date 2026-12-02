"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFirebaseAuth } from "@/components/firebase-auth-provider";
import { buttonStyles, Input } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";

function friendlyAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? "";
  if (code.includes("popup-closed")) return "Login com Google cancelado.";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found"))
    return "E-mail ou senha incorretos.";
  if (code.includes("email-already-in-use")) return "Este e-mail já está cadastrado. Faça login.";
  if (code.includes("weak-password")) return "Senha muito fraca — use pelo menos 6 caracteres.";
  if (code.includes("unauthorized-domain"))
    return "Domínio não autorizado no Firebase Auth (adicione-o em Authentication → Settings → Authorized domains).";
  return "Não foi possível entrar agora. Tente novamente.";
}

/**
 * Login/registro via Firebase (Google + e-mail/senha).
 * Se o Firebase não estiver configurado (sem NEXT_PUBLIC_FIREBASE_*), não renderiza
 * nada — o fluxo local (cookie) da AuthForm continua funcionando como fallback.
 */
export function FirebaseAuthButtons({ mode, nextPath }: { mode: "login" | "register"; nextPath?: string }) {
  const auth = useFirebaseAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!auth.configured) return null;

  const finish = async () => {
    // Garante o cookie de sessão server-side ANTES de navegar para rotas protegidas.
    await auth.syncServerSession();
    router.replace(nextPath ?? "/dashboard");
    router.refresh();
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      await finish();
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-white/[0.08]" />
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-500">ou</span>
        <span className="h-px flex-1 bg-white/[0.08]" />
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => run(() => auth.signInWithGoogle())}
        className={`${buttonStyles("secondary", "md")} mt-4 w-full justify-center disabled:opacity-60`}
      >
        <Icon name="sparkles" size={15} />
        Continuar com Google
      </button>
      <div className="mt-4 space-y-2">
        {mode === "register" ? (
          <Input
            id="firebase-name"
            type="text"
            placeholder="Nome de exibição (opcional)"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        ) : null}
        <Input
          id="firebase-email"
          type="email"
          autoComplete="email"
          placeholder="E-mail"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Input
          id="firebase-password"
          type="password"
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          placeholder="Senha"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button
          type="button"
          disabled={busy || !email || !password}
          onClick={() =>
            run(() =>
              mode === "register"
                ? auth.signUpWithEmail(email, password, name || undefined)
                : auth.signInWithEmail(email, password),
            )
          }
          className={`${buttonStyles("primary", "md")} w-full justify-center disabled:opacity-60`}
        >
          {mode === "register" ? "Criar conta com e-mail" : "Entrar com e-mail"}
        </button>
      </div>
      {error ? <p className="mt-3 text-[11px] text-crimson-accent">{error}</p> : null}
    </div>
  );
}
