"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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
 * dashboard via app-shell): mesmo botão hambúrguer, mesmo painel full-width
 * fixo abaixo do header (h-14), fechamento automático ao navegar.
 */
export function MobileMenu({
  sections,
  actions,
}: {
  sections: MobileNavSection[];
  actions?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // fecha o menu sempre que a rota muda
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  function isActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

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

      {open ? (
        <div className="fixed inset-x-0 top-14 z-30 max-h-[calc(100vh-3.5rem)] overflow-y-auto border-b border-white/10 bg-ink-900/98 p-4 shadow-2xl backdrop-blur-xl md:hidden">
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
          {actions ? (
            <>
              <div className="my-3 h-px bg-white/10" />
              {actions}
            </>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
