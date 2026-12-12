"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipProps } from "recharts";
import {
  formatCompactVnd,
  formatDate,
  formatPercent,
  formatVnd,
} from "@/lib/format";
import type { PortfolioSeriesPoint } from "@/lib/types";

type PortfolioChartProps = {
  series: PortfolioSeriesPoint[];
  loading: boolean;
  title?: string;
  subtitle?: string;
  loadingText?: string;
};

function shortDate(value: string): string {
  return `${value.slice(8, 10)}/${value.slice(5, 7)}`;
}

function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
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

export function PortfolioChart({
  series,
  loading,
  title = "Hiệu suất danh mục",
  subtitle = "Giá trị theo NAV so với vốn đã bỏ vào",
  loadingText = "Đang tải dữ liệu...",
}: PortfolioChartProps) {
  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">{title}</h2>
          <p className="mt-0.5 text-xs text-white/40">{subtitle}</p>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-white/50">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Giá trị hiện tại
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-white/30" />
            Vốn đầu tư
          </span>
        </div>
      </div>

      <div className="mt-4 h-72 w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center text-xs text-white/40">
            {loadingText}
          </div>
        ) : series.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
            <p className="text-sm text-white/50">Chưa có dữ liệu để vẽ biểu đồ</p>
            <p className="text-xs text-white/35">
              Thêm khoản đầu tư đầu tiên để xem hiệu suất theo thời gian.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={series}
              margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="valueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.32} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="rgba(255,255,255,0.06)"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tickFormatter={(value: string) => shortDate(value)}
                tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={48}
              />
              <YAxis
                tickFormatter={(value: number) => formatCompactVnd(value)}
                tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={52}
              />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#34d399"
                strokeWidth={2}
                fill="url(#valueFill)"
              />
              <Line
                type="monotone"
                dataKey="invested"
                stroke="rgba(255,255,255,0.35)"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
