"use client";

import type { TooltipProps } from "recharts";
import { formatDate, formatPercent, formatVnd } from "@/lib/format";
import type { PortfolioSeriesPoint } from "@/lib/types";

export function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0].payload as PortfolioSeriesPoint;
  const pnl = point.value - point.invested;
  const isProfit = pnl >= 0;

  return (
    <div className="rounded-xl border border-white/10 bg-[#0b1220] px-3.5 py-2.5 text-xs shadow-2xl">
      <p className="mb-1.5 text-white/45">{formatDate(point.date)}</p>
      <p className="text-white">
        Giá trị:{" "}
        <span className="font-semibold tabular-nums">
          {formatVnd(point.value)}
        </span>
      </p>
      <p className="text-white/60">
        Vốn: <span className="tabular-nums">{formatVnd(point.invested)}</span>
      </p>
      <p className={isProfit ? "text-emerald-300" : "text-rose-300"}>
        Lãi/lỗ:{" "}
        <span className="font-semibold tabular-nums">
          {isProfit ? "+" : ""}
          {formatVnd(pnl)} (
          {formatPercent(point.invested > 0 ? (pnl / point.invested) * 100 : 0)}
          )
        </span>
      </p>
    </div>
  );
}
