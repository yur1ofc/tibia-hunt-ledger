"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { Icon } from "./ui/icons";

export interface TrendPoint {
  label: string;
  value: number;
  meta?: string;
}

function buildPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i += 1) {
    const previous = points[i - 1];
    const current = points[i];
    const midX = (previous.x + current.x) / 2;
    path += ` C ${midX} ${previous.y}, ${midX} ${current.y}, ${current.x} ${current.y}`;
  }
  return path;
}

export function TrendChart({
  data,
  color = "#e8b056",
  valueFormatter,
  height = 220,
  zeroBaseline = true,
}: {
  data: TrendPoint[];
  color?: string;
  valueFormatter: (value: number) => string;
  height?: number;
  zeroBaseline?: boolean;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 720;
  const chartHeight = 240;
  const padding = { top: 16, right: 12, bottom: 14, left: 12 };

  const { points, min, max, areaPath, linePath, yTicks } = useMemo(() => {
    const values = data.map((point) => point.value);
    const rawMin = Math.min(...values, zeroBaseline ? 0 : Infinity);
    const rawMax = Math.max(...values, 0);
    const span = rawMax - rawMin || Math.abs(rawMax) || 1;
    const minValue = rawMin - span * 0.12;
    const maxValue = rawMax + span * 0.12;
    const usableWidth = width - padding.left - padding.right;
    const usableHeight = chartHeight - padding.top - padding.bottom;
    const points = data.map((point, index) => ({
      x: padding.left + (data.length > 1 ? (index / (data.length - 1)) * usableWidth : usableWidth / 2),
      y: padding.top + ((maxValue - point.value) / (maxValue - minValue)) * usableHeight,
    }));
    const linePath = buildPath(points);
    const baselineY =
      padding.top + ((maxValue - (zeroBaseline ? 0 : minValue)) / (maxValue - minValue)) * usableHeight;
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`
        : "";
    const yTicks = Array.from({ length: 4 }, (_, index) => {
      const value = maxValue - ((maxValue - minValue) / 3) * index;
      const y = padding.top + (index / 3) * usableHeight;
      return { value, y };
    });
    return { points, min: minValue, max: maxValue, areaPath, linePath, yTicks };
  }, [data, zeroBaseline]);

  if (data.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center rounded-xl border border-dashed border-white/10 text-sm text-ink-500">
        Sem dados suficientes para o gráfico.
      </div>
    );
  }

  const gradientId = `chart-gradient-${color.replace("#", "")}`;
  const active = hovered !== null ? data[hovered] : null;

  return (
    <div className="w-full">
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex flex-col justify-between py-3 text-[10px] text-ink-600">
          <span>{valueFormatter(max)}</span>
          <span>{valueFormatter((max + min) / 2)}</span>
          <span>{valueFormatter(min)}</span>
        </div>
        <svg
          viewBox={`0 0 ${width} ${chartHeight}`}
          style={{ height }}
          className="w-full overflow-visible pl-12"
          role="img"
          aria-label="Gráfico de evolução das sessões"
          onMouseLeave={() => setHovered(null)}
          onMouseMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
            setHovered(Math.round(ratio * (data.length - 1)));
          }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.32" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {yTicks.map((tick) => (
            <line
              key={tick.y}
              x1={padding.left}
              x2={width - padding.right}
              y1={tick.y}
              y2={tick.y}
              stroke="rgba(255,255,255,0.055)"
              strokeDasharray="3 6"
            />
          ))}
          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path d={linePath} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          {hovered !== null && points[hovered] ? (
            <>
              <line
                x1={points[hovered].x}
                x2={points[hovered].x}
                y1={padding.top}
                y2={chartHeight - padding.bottom}
                stroke="rgba(255,255,255,0.18)"
                strokeDasharray="4 5"
              />
              <circle cx={points[hovered].x} cy={points[hovered].y} r="5.5" fill="#08090c" stroke={color} strokeWidth="2.5" />
            </>
          ) : null}
        </svg>
        {active && hovered !== null ? (
          <div
            className="pointer-events-none absolute top-2 z-20 -translate-x-1/2 rounded-lg border border-white/10 bg-ink-800/95 px-3 py-2 shadow-xl backdrop-blur"
            style={{ left: `${Math.min(86, Math.max(14, (hovered / Math.max(1, data.length - 1)) * 100))}%` }}
          >
            <p className="text-[10px] uppercase tracking-wider text-ink-400">{active.label}</p>
            <p className="mt-0.5 whitespace-nowrap text-sm font-semibold" style={{ color }}>
              {valueFormatter(active.value)}
            </p>
            {active.meta ? <p className="text-[10px] text-ink-500">{active.meta}</p> : null}
          </div>
        ) : null}
      </div>
      <div className="mt-1 flex justify-between pl-12 text-[10px] text-ink-500">
        <span>{data[0]?.label}</span>
        {data.length > 2 ? <span className="hidden sm:inline">{data[Math.floor(data.length / 2)]?.label}</span> : null}
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
}

export interface SessionChartPoint {
  id: string;
  startedAt: string;
  hunt: string;
  xpPerHour: number;
  balancePerHour: number;
  suppliesPerHour: number;
}

const METRICS = [
  { id: "xpPerHour", label: "XP/h", color: "#e8b056" },
  { id: "balancePerHour", label: "Lucro/h", color: "#4ec9a0" },
  { id: "suppliesPerHour", label: "Supplies/h", color: "#9b87f5" },
] as const;

export function SessionTrendPanel({ sessions }: { sessions: SessionChartPoint[] }) {
  const [metric, setMetric] = useState<(typeof METRICS)[number]["id"]>("xpPerHour");
  const selected = METRICS.find((entry) => entry.id === metric) ?? METRICS[0];
  const data: TrendPoint[] = sessions.map((session) => ({
    label: formatDate(session.startedAt),
    value: session[metric],
    meta: session.hunt,
  }));
  const formatter = (value: number) =>
    `${Math.round(value).toLocaleString("pt-BR")} gp/h`.replace(" gp/h", metric === "xpPerHour" ? " xp/h" : " gp/h");

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg border border-white/10 bg-ink-900/60 p-1">
          {METRICS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setMetric(entry.id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                metric === entry.id ? "bg-white/10 text-ink-100" : "text-ink-400 hover:text-ink-200",
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>
        <p className="flex items-center gap-1.5 text-[11px] text-ink-500">
          <Icon name="activity" size={13} />
          últimas {sessions.length} sessões
        </p>
      </div>
      <TrendChart data={data} color={selected.color} valueFormatter={formatter} />
    </div>
  );
}
