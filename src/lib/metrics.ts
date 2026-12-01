import type { SessionMetrics } from "./json";

/** Arredonda para 2 casas, evitando -0. */
export function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  const result = Math.round((value + Number.EPSILON) * factor) / factor;
  return Object.is(result, -0) ? 0 : result;
}

export function safeDivide(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) return 0;
  return numerator / denominator;
}

export interface RawSessionNumbers {
  durationMinutes: number;
  xpGained: number;
  lootTotal: number;
  suppliesTotal: number;
  totalKills?: number;
}

/**
 * Normaliza qualquer duração para métricas por hora.
 * 15 minutos ou 2 horas produzem a mesma base de comparação.
 */
export function computeSessionMetrics(raw: RawSessionNumbers): SessionMetrics & { balance: number; killsPerHour?: number } {
  const duration = Math.max(raw.durationMinutes, 1);
  const hours = duration / 60;
  const balance = round(raw.lootTotal - raw.suppliesTotal, 2);
  const metrics: SessionMetrics & { balance: number; killsPerHour?: number } = {
    balance,
    xpPerHour: round(safeDivide(raw.xpGained, hours), 2),
    lootPerHour: round(safeDivide(raw.lootTotal, hours), 2),
    suppliesPerHour: round(safeDivide(raw.suppliesTotal, hours), 2),
    balancePerHour: round(safeDivide(balance, hours), 2),
  };
  if (typeof raw.totalKills === "number" && raw.totalKills > 0) {
    metrics.killsPerHour = round(safeDivide(raw.totalKills, hours), 2);
  }
  return metrics;
}

/** Remove o bônus de green stamina para comparar sessões em pé de igualdade. */
export function xpPerHourAt100Stamina(xpPerHour: number, staminaPercent: number): number {
  if (!staminaPercent || staminaPercent <= 0) return xpPerHour;
  return round(xpPerHour / (staminaPercent / 100), 2);
}

export function average(values: number[]): number {
  if (values.length === 0) return 0;
  return round(values.reduce((sum, value) => sum + value, 0) / values.length, 2);
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? round((sorted[middle - 1] + sorted[middle]) / 2, 2) : sorted[middle];
}

export function sum(values: number[]): number {
  return round(values.reduce((total, value) => total + value, 0), 2);
}

export function percentDelta(from: number, to: number): number | null {
  if (!Number.isFinite(from) || !Number.isFinite(to) || from === 0) return null;
  return round(((to - from) / Math.abs(from)) * 100, 1);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
