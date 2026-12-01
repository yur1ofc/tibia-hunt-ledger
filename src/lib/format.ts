const integerFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const oneDecimalFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

export function formatInt(value: number): string {
  return integerFormatter.format(Math.round(value || 0));
}

export function formatDecimal(value: number, digits = 2): string {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(Number.isFinite(value) ? value : 0);
}

/** 1.234.567 → 1,23 mi. Ideal para cards e eixos de gráfico. */
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${oneDecimalFormatter.format(value / 1_000_000_000)} bi`;
  if (abs >= 1_000_000) return `${oneDecimalFormatter.format(value / 1_000_000)} mi`;
  if (abs >= 10_000) return `${oneDecimalFormatter.format(value / 1_000)} mil`;
  return formatInt(value);
}

export function formatGp(value: number, compact = false): string {
  return `${compact ? formatCompact(value) : formatInt(value)} gp`;
}

export function formatSignedGp(value: number, compact = false): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${formatGp(value, compact)}`;
}

export function formatXp(value: number, compact = false): string {
  return compact ? formatCompact(value) : formatInt(value);
}

export function formatPercent(value: number, digits = 1): string {
  return `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(value)}%`;
}

export function formatDelta(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${formatPercent(value)}`;
}

/** 95 → "1h 35min" */
export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours === 0) return `${mins}min`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${String(mins).padStart(2, "0")}min`;
}

export function formatDurationClock(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return dateFormatter.format(date).replace(".", "");
}

export function formatDateTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return dateTimeFormatter.format(date).replace(".", "");
}

export function formatRelative(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.round(diffMs / 86_400_000);
  if (diffDays <= 0) return "hoje";
  if (diffDays === 1) return "ontem";
  if (diffDays < 30) return `há ${diffDays} dias`;
  const diffMonths = Math.round(diffDays / 30);
  if (diffMonths < 12) return `há ${diffMonths} ${diffMonths === 1 ? "mês" : "meses"}`;
  const diffYears = Math.round(diffMonths / 12);
  return `há ${diffYears} ${diffYears === 1 ? "ano" : "anos"}`;
}

export function formatLevelRange(min: number, max: number): string {
  return `Lv ${formatInt(min)}–${formatInt(max)}`;
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function pluralize(count: number, singular: string, plural: string): string {
  return `${formatInt(count)} ${count === 1 ? singular : plural}`;
}
