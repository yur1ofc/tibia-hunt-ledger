"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Badge } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";

export function SessionActions({
  sessionId,
  visibility,
}: {
  sessionId: string;
  visibility: "PUBLIC" | "PRIVATE";
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(visibility);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleVisibility() {
    const next = current === "PUBLIC" ? "PRIVATE" : "PUBLIC";
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: next }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Não foi possível alterar a visibilidade.");
        setPending(false);
        return;
      }
      setCurrent(next);
      setPending(false);
      router.refresh();
    } catch {
      setError("Falha de conexão.");
      setPending(false);
    }
  }

  async function remove() {
    if (!window.confirm("Apagar esta sessão permanentemente? Essa ação não pode ser desfeita.")) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/sessions/${sessionId}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Não foi possível apagar a sessão.");
        setPending(false);
        return;
      }
      router.push("/dashboard/sessions");
      router.refresh();
    } catch {
      setError("Falha de conexão.");
      setPending(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {current === "PUBLIC" ? (
        <a
          href={`/s/${sessionId}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs text-ink-200 hover:bg-white/[0.07]"
        >
          <Icon name="external" size={13} />
          Ver público
        </a>
      ) : (
        <Badge tone="neutral" icon="lock">
          Privada
        </Badge>
      )}
      <Button type="button" variant="secondary" size="sm" onClick={toggleVisibility} disabled={pending}>
        <Icon name={current === "PUBLIC" ? "lock" : "globe"} size={13} />
        {current === "PUBLIC" ? "Tornar privada" : "Publicar"}
      </Button>
      <Button type="button" variant="danger" size="sm" onClick={remove} disabled={pending}>
        <Icon name="trash" size={13} />
        Apagar
      </Button>
      {error ? <p className="w-full text-[11px] text-crimson-accent">{error}</p> : null}
    </div>
  );
}
