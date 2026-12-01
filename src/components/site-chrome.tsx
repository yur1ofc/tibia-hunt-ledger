import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Avatar, buttonStyles } from "@/components/ui/primitives";
import { Icon, LogoMark } from "@/components/ui/icons";

const NAV = [
  { href: "/hunts", label: "Hunts" },
  { href: "/bestiary", label: "Bestiary" },
  { href: "/bosstiary", label: "Bosstiary" },
  { href: "/charms", label: "Charms" },
  { href: "/library/creatures", label: "Criaturas" },
  { href: "/library/items", label: "Itens" },
  { href: "/events", label: "Eventos" },
  { href: "/tools", label: "Ferramentas" },
];

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3 no-tap-highlight">
          <LogoMark size={34} />
          <span className="font-display text-lg font-semibold tracking-[0.08em] text-ink-100">
            HUNT<span className="text-ember-400">LEDGER</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navegação principal">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm text-ink-300 transition-colors hover:bg-white/[0.04] hover:text-ink-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Link href="/dashboard/sessions/new" className={buttonStyles("secondary", "sm")}>
                <Icon name="plus" size={14} />
                Nova hunt
              </Link>
              <Link href="/dashboard" className={buttonStyles("primary", "sm")}>
                <Avatar name={user.name} size={20} />
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonStyles("ghost", "sm")}>
                Entrar
              </Link>
              <Link href="/register" className={buttonStyles("primary", "sm")}>
                Criar conta
              </Link>
            </>
          )}
        </div>

        <details className="relative md:hidden">
          <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-ink-200 [&::-webkit-details-marker]:hidden">
            <Icon name="menu" size={18} />
          </summary>
          <div className="absolute right-0 top-11 w-60 rounded-xl border border-white/10 bg-ink-850 p-2 shadow-2xl">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-lg px-3 py-2.5 text-sm text-ink-200 hover:bg-white/[0.05]"
              >
                {item.label}
              </Link>
            ))}
            <div className="my-2 h-px bg-white/10" />
            {user ? (
              <Link
                href="/dashboard"
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-ember-300 hover:bg-white/[0.05]"
              >
                <Avatar name={user.name} size={22} />
                Meu dashboard
              </Link>
            ) : (
              <div className="grid gap-2 p-1">
                <Link href="/login" className={buttonStyles("secondary", "sm")}>
                  Entrar
                </Link>
                <Link href="/register" className={buttonStyles("primary", "sm")}>
                  Criar conta
                </Link>
              </div>
            )}
          </div>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-white/[0.06] bg-ink-950/60">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <LogoMark size={30} />
            <span className="font-display text-base font-semibold tracking-[0.08em] text-ink-100">
              HUNT<span className="text-ember-400">LEDGER</span>
            </span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-400">
            Um diário de caça moderno para Tibia. Registre, normalize e compare suas sessões — ou
            aprenda com o que a comunidade está fazendo.
          </p>
          <p className="mt-4 text-[11px] leading-relaxed text-ink-600">
            Projeto independente, não afiliado à CipSoft GmbH. Tibia é uma marca registrada da
            CipSoft. Dados de criaturas e itens são referências aproximadas para demonstração.
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500">Seu diário</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-300">
            <li><Link className="hover:text-ember-300" href="/dashboard">Dashboard</Link></li>
            <li><Link className="hover:text-ember-300" href="/dashboard/sessions/new">Registrar sessão</Link></li>
            <li><Link className="hover:text-ember-300" href="/dashboard/compare">Comparador</Link></li>
            <li><Link className="hover:text-ember-300" href="/dashboard/characters">Personagens</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500">Comunidade</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-300">
            <li><Link className="hover:text-ember-300" href="/hunts">Catálogo de hunts</Link></li>
            <li><Link className="hover:text-ember-300" href="/library/creatures">Criaturas</Link></li>
            <li><Link className="hover:text-ember-300" href="/library/items">Itens</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/[0.04] px-4 py-5 text-center text-[11px] text-ink-600">
        Hunt Ledger · feito para quem gosta de números tanto quanto de caçar.
      </div>
    </footer>
  );
}
