import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  ACCOUNT_TYPE_META,
  IMBUEMENT_TIER_META,
  VOCATION_META,
  type AccountType,
  type ImbuementTier,
  type Visibility,
  type Vocation,
} from "@/lib/domain";
import { Icon, type IconName } from "./icons";

// ── Button ───────────────────────────────────

type Variant = "primary" | "secondary" | "ghost" | "danger" | "gold-outline";
type Size = "sm" | "md" | "lg" | "icon";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-ember-400 text-ink-950 hover:bg-ember-300 border border-ember-300/40 shadow-[0_8px_30px_-12px_rgba(232,176,86,0.65)]",
  secondary:
    "bg-white/[0.04] text-ink-100 hover:bg-white/[0.07] border border-white/10",
  ghost: "text-ink-300 hover:text-ink-100 hover:bg-white/[0.05] border border-transparent",
  danger: "bg-crimson-accent/10 text-crimson-accent hover:bg-crimson-accent/15 border border-crimson-accent/25",
  "gold-outline": "bg-transparent text-ember-300 hover:bg-ember-400/10 border border-ember-400/35",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-5 text-sm gap-2",
  icon: "h-9 w-9",
};

export function buttonStyles(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "no-tap-highlight inline-flex items-center justify-center rounded-lg font-semibold transition-all duration-150 disabled:pointer-events-none disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return (
    <button className={buttonStyles(variant, size, className)} {...props}>
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return (
    <Link href={href} className={buttonStyles(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}

// ── Badges ───────────────────────────────────

type Tone = "neutral" | "gold" | "emerald" | "crimson" | "arcane" | "sky" | "orange";

const TONES: Record<Tone, string> = {
  neutral: "border-white/10 bg-white/[0.04] text-ink-300",
  gold: "border-ember-400/30 bg-ember-400/10 text-ember-300",
  emerald: "border-emerald-accent/25 bg-emerald-accent/10 text-emerald-accent",
  crimson: "border-crimson-accent/25 bg-crimson-accent/10 text-crimson-accent",
  arcane: "border-arcane-accent/25 bg-arcane-accent/10 text-arcane-accent",
  sky: "border-sky-400/25 bg-sky-400/10 text-sky-300",
  orange: "border-orange-400/25 bg-orange-400/10 text-orange-300",
};

export function Badge({
  children,
  tone = "neutral",
  className,
  icon,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
  icon?: IconName;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5",
        TONES[tone],
        className,
      )}
    >
      {icon ? <Icon name={icon} size={12} /> : null}
      {children}
    </span>
  );
}

export function VocationBadge({ vocation, short = false }: { vocation: Vocation; short?: boolean }) {
  const meta = VOCATION_META[vocation];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-5"
      style={{
        color: meta.color,
        borderColor: `${meta.color}40`,
        backgroundColor: `${meta.color}14`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {short ? meta.short : meta.label}
    </span>
  );
}

export function AccountBadge({ accountType }: { accountType: AccountType }) {
  return (
    <Badge tone={accountType === "PREMIUM" ? "gold" : "neutral"} icon={accountType === "PREMIUM" ? "sparkles" : "lock"}>
      {ACCOUNT_TYPE_META[accountType].short}
    </Badge>
  );
}

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  return visibility === "PUBLIC" ? (
    <Badge tone="emerald" icon="globe">
      Pública
    </Badge>
  ) : (
    <Badge tone="neutral" icon="lock">
      Privada
    </Badge>
  );
}

export function EventBadge({ name }: { name: string }) {
  return (
    <Badge tone="arcane" icon="sparkles">
      {name}
    </Badge>
  );
}

export function DemoBadge() {
  return (
    <Badge tone="sky" icon="info">
      Demo
    </Badge>
  );
}

export function ImbuementTierBadge({ tier }: { tier: ImbuementTier }) {
  const meta = IMBUEMENT_TIER_META[tier];
  return (
    <span className={cn("rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide", meta.className)}>
      {meta.label}
    </span>
  );
}

// ── Surfaces ─────────────────────────────────

export function Card({ className, children, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("hl-card", className)} {...props}>
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div>
        <h2 className="font-display text-xl font-semibold tracking-wide text-ink-100">{title}</h2>
        {description ? <p className="mt-1 text-sm text-ink-400">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-8">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0">
          {eyebrow ? (
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-ember-400/90">{eyebrow}</p>
          ) : null}
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-wide text-ink-100 sm:text-[2.1rem]">
            {title}
          </h1>
          {description ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-400">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </header>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "gold",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: IconName;
  tone?: Tone;
  className?: string;
}) {
  const iconClass =
    tone === "emerald"
      ? "bg-emerald-accent/10 text-emerald-accent border-emerald-accent/20"
      : tone === "crimson"
        ? "bg-crimson-accent/10 text-crimson-accent border-crimson-accent/20"
        : tone === "arcane"
          ? "bg-arcane-accent/10 text-arcane-accent border-arcane-accent/20"
          : "bg-ember-400/10 text-ember-300 border-ember-400/20";
  return (
    <Card className={cn("p-4 sm:p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-400">{label}</p>
        {icon ? (
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg border", iconClass)}>
            <Icon name={icon} size={15} />
          </span>
        ) : null}
      </div>
      <p className="mt-3 font-display text-2xl font-semibold tracking-wide text-ink-100">{value}</p>
      {hint ? <div className="mt-1.5 text-xs text-ink-400">{hint}</div> : null}
    </Card>
  );
}

export function Avatar({ name, size = 34 }: { name: string; size?: number }) {
  const palette = ["#e8b056", "#4ec9a0", "#9b87f5", "#e08358", "#6fb3e0", "#d98ab0"];
  const index = name.split("").reduce((total, char) => total + char.charCodeAt(0), 0) % palette.length;
  const color = palette[index];
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full border text-[11px] font-bold"
      style={{
        width: size,
        height: size,
        color,
        borderColor: `${color}40`,
        backgroundColor: `${color}18`,
      }}
      aria-hidden="true"
    >
      {initials || "?"}
    </span>
  );
}

export function EmptyState({
  icon = "scroll",
  title,
  description,
  action,
}: {
  icon?: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-ink-900/40 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-ember-400/20 bg-ember-400/[0.07] text-ember-300">
        <Icon name={icon} size={22} />
      </span>
      <h3 className="mt-4 font-display text-lg font-semibold text-ink-100">{title}</h3>
      {description ? <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-400">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

// ── Form ─────────────────────────────────────

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
}: {
  label?: string;
  hint?: ReactNode;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {label ? (
        <label htmlFor={htmlFor} className="hl-label">
          {label}
        </label>
      ) : null}
      {children}
      {error ? <p className="mt-1.5 text-xs text-crimson-accent">{error}</p> : null}
      {!error && hint ? <p className="mt-1.5 text-[11px] leading-relaxed text-ink-500">{hint}</p> : null}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn("hl-input", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn("hl-select", className)} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn("hl-input min-h-[92px] resize-y leading-relaxed", className)} {...props} />;
}

export function Checkbox({
  label,
  checked,
  onChange,
  className,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}) {
  return (
    <label className={cn("flex cursor-pointer items-center gap-2 text-sm text-ink-200", className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-white/20 bg-ink-900 accent-ember-400"
      />
      {label}
    </label>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn("hl-divider", className)} />;
}

export function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink-200">{children}</dd>
    </div>
  );
}

export function Meter({ value, color = "#e8b056" }: { value: number; color?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, backgroundColor: color }}
      />
    </div>
  );
}
