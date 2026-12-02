"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, Input } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";

type Mode = "login" | "register";

interface ApiError {
  error?: string;
  errors?: Record<string, string>;
}

export function AuthForm({
  mode,
  nextPath,
  showDemo = true,
}: {
  mode: Mode;
  nextPath?: string;
  /** false em produção (sem banco local): esconde o atalho da conta demo. */
  showDemo?: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(mode === "login" ? "" : "");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setFieldErrors({});

    const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
    const payload = mode === "login" ? { email, password } : { name, email, password };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as ApiError;

      if (!response.ok) {
        setError(data.error ?? "Não foi possível concluir. Tente novamente.");
        setFieldErrors(data.errors ?? {});
        setPending(false);
        return;
      }

      router.push(nextPath && nextPath.startsWith("/") ? nextPath : "/dashboard");
      router.refresh();
    } catch {
      setError("Falha de conexão. Verifique se o servidor está rodando.");
      setPending(false);
    }
  }

  function fillDemo() {
    setEmail("demo@huntledger.gg");
    setPassword("demo1234");
    setError(null);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {mode === "register" ? (
        <Field label="Nome" htmlFor="name" error={fieldErrors.name}>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            placeholder="Como devemos te chamar?"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </Field>
      ) : null}

      <Field label="E-mail" htmlFor="email" error={fieldErrors.email}>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </Field>

      <Field
        label="Senha"
        htmlFor="password"
        error={fieldErrors.password}
        hint={mode === "register" ? "Mínimo de 8 caracteres." : undefined}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          placeholder={mode === "login" ? "Sua senha" : "Crie uma senha"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={mode === "register" ? 8 : undefined}
        />
      </Field>

      {error ? (
        <div className="flex items-start gap-2 rounded-lg border border-crimson-accent/25 bg-crimson-accent/[0.08] px-3 py-2.5 text-xs text-crimson-accent">
          <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
          {error}
        </div>
      ) : null}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar conta"}
        {!pending ? <Icon name="arrow-right" size={16} /> : null}
      </Button>

      {mode === "login" ? (
        <>
          {showDemo ? (
            <button
              type="button"
              onClick={fillDemo}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-ember-400/25 px-3 py-2.5 text-xs text-ember-200/90 transition-colors hover:bg-ember-400/[0.06]"
            >
              <Icon name="sparkles" size={14} />
              Preencher com a conta demo
            </button>
          ) : null}
          <p className="text-center text-xs text-ink-500">
            Ainda não tem conta?{" "}
            <Link href="/register" className="font-medium text-ember-300 hover:text-ember-200">
              Criar agora
            </Link>
          </p>
        </>
      ) : (
        <p className="text-center text-xs text-ink-500">
          Já tem conta?{" "}
          <Link href="/login" className="font-medium text-ember-300 hover:text-ember-200">
            Entrar
          </Link>
        </p>
      )}
    </form>
  );
}
