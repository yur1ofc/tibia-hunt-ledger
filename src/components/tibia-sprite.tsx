"use client";

import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

type SpriteKind = "creature" | "item";

const FALLBACK_ICON: Record<SpriteKind, IconName> = {
  creature: "paw",
  item: "gem",
};

interface Manifest {
  creatures: Record<string, string>;
  items: Record<string, string>;
}

// Manifesto gerado por scripts/audit-catalog.ts — evita requisições 404 para
// sprites que não existem localmente (o componente cai direto no fallback).
let manifestPromise: Promise<Manifest | null> | null = null;
function loadManifest(): Promise<Manifest | null> {
  if (!manifestPromise) {
    manifestPromise = fetch("/images/manifest.json")
      .then((response) => (response.ok ? (response.json() as Promise<Manifest>) : null))
      .catch(() => null);
  }
  return manifestPromise;
}

/**
 * Exibe o sprite local de uma criatura ou item.
 * Consulta /images/manifest.json (cache em módulo) para saber a extensão exata
 * do arquivo; se não houver sprite local, mostra o ícone temático sem fazer request.
 */
export function TibiaSprite({
  kind,
  slug,
  name,
  size = 32,
  className,
}: {
  kind: SpriteKind;
  slug: string;
  name: string;
  size?: number;
  className?: string;
}) {
  const [ext, setExt] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let alive = true;
    loadManifest().then((manifest) => {
      if (!alive) return;
      const found = manifest?.[kind === "creature" ? "creatures" : "items"]?.[slug] ?? null;
      setExt(found);
      setChecked(true);
    });
    return () => {
      alive = false;
    };
  }, [kind, slug]);

  if (checked && !ext) {
    return (
      <span
        role="img"
        aria-label={name}
        title={name}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-ink-800 text-ink-500",
          className,
        )}
        style={{ width: size, height: size }}
      >
        <Icon name={FALLBACK_ICON[kind]} size={Math.round(size * 0.55)} />
      </span>
    );
  }

  if (!ext) {
    // Manifesto ainda carregando — renderiza o espaço reservado neutro.
    return (
      <span
        className={cn("inline-block shrink-0 rounded-lg bg-ink-800/60", className)}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/images/${kind}s/${slug}.${ext}`}
      alt={name}
      title={name}
      width={size}
      height={size}
      loading="lazy"
      className={cn("shrink-0 object-contain [image-rendering:pixelated]", className)}
      style={{ width: size, height: size }}
    />
  );
}
