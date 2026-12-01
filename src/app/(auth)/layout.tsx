import Link from "next/link";
import { LogoMark } from "@/components/ui/icons";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <header className="border-b border-white/[0.06]">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <LogoMark size={32} />
            <span className="font-display text-base font-semibold tracking-[0.08em] text-ink-100">
              HUNT<span className="text-ember-400">LEDGER</span>
            </span>
          </Link>
          <Link href="/hunts" className="text-xs text-ink-400 hover:text-ink-200">
            Explorar hunts
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">{children}</main>
      <footer className="border-t border-white/[0.05] py-5 text-center text-[11px] text-ink-600">
        Hunt Ledger · projeto independente, não afiliado à CipSoft.
      </footer>
    </div>
  );
}
