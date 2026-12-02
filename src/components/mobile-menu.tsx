"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "@/components/ui/icons";

export interface MobileNavItem {
  href: string;
  label: string;
  icon?: IconName;
}

export interface MobileNavSection {
  label?: string;
  items: MobileNavItem[];
}

/**
 * Menu mobile unificado usado por TODAS as páginas (marketing via site-chrome e
 * dashboard via app-shell). O painel é renderizado via Portal para document.body,
 * com fundo totalmente sólido (bg-[#0b0d12]), z-[9999] e drawer fixed
 * (inset-x-0 top-14 bottom-0) — independente de backdrop-filter/transform do
 * header, que criavam um containing block pro position:fixed e quebravam o
 * posicionamento. Bloqueia o scroll do fundo (body) enquanto estiver aberto.
 */
export function MobileMenu({
  sections,
  actions,
}: {
  sections: MobileNavSection[];
  actions?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
  }, []);

  // fecha o menu sempre que a rota muda
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // scroll lock no body enquanto aberto
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const isActive = (href: string): boolean => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const drawer = (
    <div className="fixed inset-x-0 top-14 bottom-0 z-[9999] flex flex-col bg-[#0b0d12] md:hidden">
      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-8">
        {sections.map((section, sectionIndex) => (
          <div key={section.label ?? sectionIndex}>
            {sectionIndex > 0 ? <div className="my-3 h-px bg-white/10" /> : null}
            {section.label ? (
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-600">
                {section.label}
              </p>
            ) : null}
            <nav className="space-y-0.5" aria-label={section.label ?? "Menu"}>
              {section.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-colors",
                      active
                        ? "bg-ember-400/[0.09] font-medium text-ember-200"
                        : "text-ink-200 hover:bg-white/[0.05]",
                    )}
                  >
                    {item.icon ? (
                      <Icon name={item.icon} size={17} className={active ? "text-ember-300" : "text-ink-500"} />
                    ) : null}
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>
      {actions ? (
        <>
          <div className="h-px bg-white/10" />
          <div className="px-4 pb-4 pt-2">{actions}</div>
        </>
      ) : null}
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-ink-200 md:hidden"
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        aria-expanded={open}
      >
        <Icon name={open ? "close" : "menu"} size={18} />
      </button>
      {open && mounted ? createPortal(drawer, document.body) : null}
    </>
  );
}
