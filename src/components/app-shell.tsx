"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { SessionUser } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { Avatar, buttonStyles } from "@/components/ui/primitives";
import { Icon, LogoMark, type IconName } from "@/components/ui/icons";

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  exact?: boolean;
}

const PRIMARY_NAV: NavItem[] = [
  { href: "/dashboard", label: "Visão geral", icon: "dashboard", exact: true },
  { href: "/dashboard/sessions", label: "Sessões", icon: "swords" },
  { href: "/dashboard/compare", label: "Comparador", icon: "compare" },
  { href: "/dashboard/characters", label: "Personagens", icon: "user" },
];

const COMMUNITY_NAV: NavItem[] = [
  { href: "/hunts", label: "Catálogo de hunts", icon: "compass" },
  { href: "/map", label: "Mapa", icon: "map" },
  { href: "/library/creatures", label: "Criaturas", icon: "paw" },
  { href: "/library/items", label: "Itens", icon: "gem" },
];

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={loading}
      className={cn(
        "flex items-center gap-2 text-sm text-ink-400 transition-colors hover:text-crimson-accent disabled:opacity-50",
        compact && "justify-center",
      )}
      aria-label="Sair da conta"
    >
      <Icon name="logout" size={16} />
      {!compact ? (loading ? "Saindo..." : "Sair") : null}
    </button>
  );
}

function NavLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = isActive(pathname, item);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "group flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-all",
        active
          ? "bg-ember-400/[0.09] font-medium text-ember-200 shadow-[inset_2px_0_0_#e8b056]"
          : "text-ink-400 hover:bg-white/[0.04] hover:text-ink-100",
      )}
    >
      <Icon name={item.icon} size={17} className={active ? "text-ember-300" : "text-ink-500 group-hover:text-ink-300"} />
      {item.label}
    </Link>
  );
}

export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-white/[0.06] bg-ink-950/70 backdrop-blur-xl lg:flex">
        <div className="px-5 pb-4 pt-5">
          <Link href="/" className="flex items-center gap-3 no-tap-highlight">
            <LogoMark size={32} />
            <span className="font-display text-base font-semibold tracking-[0.08em] text-ink-100">
              HUNT<span className="text-ember-400">LEDGER</span>
            </span>
          </Link>
        </div>

        <div className="px-4">
          <Link href="/dashboard/sessions/new" className={buttonStyles("primary", "md", "w-full")}>
            <Icon name="plus" size={16} />
            Nova sessão
          </Link>
        </div>

        <nav className="mt-7 flex-1 overflow-y-auto px-3 pb-4" aria-label="Menu do dashboard">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-600">Meu diário</p>
          <div className="space-y-0.5">
            {PRIMARY_NAV.map((item) => (
              <NavLink key={item.href} item={item} />
            ))}
          </div>

          <p className="mb-2 mt-7 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-600">Comunidade</p>
          <div className="space-y-0.5">
            {COMMUNITY_NAV.map((item) => (
              <NavLink key={item.href} item={item} />
            ))}
          </div>

          <div className="mx-3 mt-6 rounded-xl border border-white/[0.06] bg-gradient-to-br from-ember-400/[0.08] to-transparent p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ember-300">
              <Icon name="sparkles" size={13} />
              Dica de análise
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink-400">
              Compare sessões com a mesma stamina. Green stamina distorce o XP/h em até 50%.
            </p>
          </div>
        </nav>

        <div className="border-t border-white/[0.06] p-4 pb-16">
          <Link href="/dashboard/characters" className="flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-white/[0.04]">
            <Avatar name={user.name} size={34} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-ink-100">{user.name}</span>
              <span className="block truncate text-[11px] text-ink-500">{user.email}</span>
            </span>
          </Link>
          <div className="mt-2 flex items-center justify-between px-1.5">
            <LogoutButton />
            <Link href="/hunts" className="text-[11px] text-ink-500 hover:text-ink-300">
              Explorar
            </Link>
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/[0.06] bg-ink-950/85 px-4 backdrop-blur-xl lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2">
          <LogoMark size={28} />
          <span className="font-display text-sm font-semibold tracking-[0.08em] text-ink-100">
            HUNT<span className="text-ember-400">LEDGER</span>
          </span>
        </Link>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-300 hover:bg-white/[0.05]"
            aria-label="Abrir menu"
            aria-expanded={mobileOpen}
          >
            <Icon name={mobileOpen ? "close" : "menu"} size={19} />
          </button>
        </div>
      </header>

      {mobileOpen ? (
        <div className="fixed inset-x-0 top-14 z-30 max-h-[calc(100vh-3.5rem)] overflow-y-auto border-b border-white/10 bg-ink-900/98 p-4 backdrop-blur-xl lg:hidden">
          <div className="space-y-0.5">
            {PRIMARY_NAV.map((item) => (
              <NavLink key={item.href} item={item} onNavigate={() => setMobileOpen(false)} />
            ))}
          </div>
          <div className="my-3 h-px bg-white/10" />
          <div className="space-y-0.5">
            {COMMUNITY_NAV.map((item) => (
              <NavLink key={item.href} item={item} onNavigate={() => setMobileOpen(false)} />
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between rounded-lg border border-white/10 p-3">
            <div className="flex items-center gap-2">
              <Avatar name={user.name} size={30} />
              <span className="text-sm text-ink-200">{user.name}</span>
            </div>
            <LogoutButton />
          </div>
        </div>
      ) : null}

      <main className="pb-24 lg:pb-10 lg:pl-[248px]">
        <div className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">{children}</div>
      </main>

      {/* Mobile bottom nav */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/10 bg-ink-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
        aria-label="Navegação rápida"
      >
        <MobileTab href="/dashboard" icon="dashboard" label="Início" exact />
        <MobileTab href="/dashboard/sessions" icon="swords" label="Sessões" />
        <Link
          href="/dashboard/sessions/new"
          className="flex flex-col items-center justify-center gap-0.5 py-2.5 text-ember-300"
          aria-label="Nova sessão"
        >
          <span className="-mt-4 flex h-11 w-11 items-center justify-center rounded-full border border-ember-300/50 bg-ember-400 text-ink-950 shadow-glow">
            <Icon name="plus" size={20} />
          </span>
          <span className="text-[10px] font-medium">Nova</span>
        </Link>
        <MobileTab href="/dashboard/compare" icon="compare" label="Comparar" />
        <MobileTab href="/hunts" icon="compass" label="Hunts" />
      </nav>
    </div>
  );
}

function MobileTab({
  href,
  icon,
  label,
  exact,
}: {
  href: string;
  icon: IconName;
  label: string;
  exact?: boolean;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col items-center justify-center gap-0.5 py-2.5 text-[10px]",
        active ? "text-ember-300" : "text-ink-400",
      )}
    >
      <Icon name={icon} size={18} />
      {label}
    </Link>
  );
}
