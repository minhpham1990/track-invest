"use client";

import { useState } from "react";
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
import {
  formatCompactVnd,
  formatPercent,
  formatVnd,
} from "@/lib/format";
import type { PortfolioSeriesPoint } from "@/lib/types";
import { ChartTooltip } from "./chart-tooltip";

type Category = "fund" | "gold" | "savings";

type CategoryStats = {
  invested: number;
  value: number;
  pnl: number;
  pnlPct: number;
};

type OverviewChartProps = {
  fundSeries: PortfolioSeriesPoint[];
  goldSeries: PortfolioSeriesPoint[];
  savingsSeries: PortfolioSeriesPoint[];
  fundStats: CategoryStats;
  goldStats: CategoryStats;
  savingsStats: CategoryStats;
  loading: boolean;
};

function shortDate(value: string): string {
  return `${value.slice(8, 10)}/${value.slice(5, 7)}`;
}

export function OverviewChart({
  fundSeries,
  goldSeries,
  savingsSeries,
  fundStats,
  goldStats,
  savingsStats,
  loading,
}: OverviewChartProps) {
  const [category, setCategory] = useState<Category>("fund");

  const isFund = category === "fund";
  const isGold = category === "gold";
  const isSavings = category === "savings";
  const series = isFund ? fundSeries : isGold ? goldSeries : savingsSeries;
  const stats = isFund ? fundStats : isGold ? goldStats : savingsStats;
  const accentColor = isFund ? "#34d399" : isGold ? "#fbbf24" : "#38bdf8";
  const accentDotClass = isFund
    ? "bg-emerald-400"
    : isGold
      ? "bg-amber-300"
      : "bg-sky-400";
  const fillId = isFund
    ? "overviewFundFill"
    : isGold
      ? "overviewGoldFill"
      : "overviewSavingsFill";
  const subtitle = isFund
    ? "Giá trị theo NAV so với vốn tích luỹ"
    : isGold
      ? "Giá trị theo giá vàng mua vào so với vốn tích luỹ"
      : "Gốc + lãi cộng dồn theo ngày so với vốn đã gửi";
  const isProfit = stats.pnl >= 0;

  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Hiệu suất từng danh mục
          </h2>
          <p className="mt-0.5 text-xs text-white/40">{subtitle}</p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            type="button"
            onClick={() => setCategory("fund")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              isFund
                ? "bg-emerald-400/15 text-emerald-200"
                : "text-white/45 hover:text-white"
            }`}
          >
            Chứng chỉ quỹ
          </button>
          <button
            type="button"
            onClick={() => setCategory("gold")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              isGold
                ? "bg-amber-300/15 text-amber-200"
                : "text-white/45 hover:text-white"
            }`}
          >
            Vàng
          </button>
          <button
            type="button"
            onClick={() => setCategory("savings")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              isSavings
                ? "bg-sky-400/15 text-sky-200"
                : "text-white/45 hover:text-white"
            }`}
          >
            Sổ tiết kiệm
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-4 text-[11px] text-white/50">
        <span className="flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${accentDotClass}`} />
          Giá trị
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0 w-3.5 border-t border-dashed border-white/35" />
          Vốn tích luỹ
        </span>
      </div>

      <div className="mt-2 h-64 w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center text-xs text-white/40">
            Đang tải dữ liệu...
          </div>
        ) : series.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
            <p className="text-sm text-white/50">Chưa có dữ liệu để vẽ biểu đồ</p>
            <p className="text-xs text-white/35">
              Thêm khoản đầu tư để xem hiệu suất theo thời gian.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={series}
              margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={accentColor}
                    stopOpacity={0.32}
                  />
                  <stop
                    offset="100%"
                    stopColor={accentColor}
                    stopOpacity={0.02}
                  />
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
                stroke={accentColor}
                strokeWidth={2}
                fill={`url(#${fillId})`}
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

      <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-3.5 sm:grid-cols-3">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-white/35">
            Vốn
          </p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-white/85">
            {formatVnd(stats.invested)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-white/35">
            Giá trị hiện tại
          </p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-white">
            {formatVnd(stats.value)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-white/35">
            Lãi / Lỗ
          </p>
          <p
            className={`mt-1 text-sm font-semibold tabular-nums ${
              isProfit ? "text-emerald-300" : "text-rose-300"
            }`}
          >
            {isProfit ? "+" : ""}
            {formatVnd(stats.pnl)}
            <span className="ml-1 text-[10px] font-normal text-white/40">
              {formatPercent(stats.pnlPct)}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
