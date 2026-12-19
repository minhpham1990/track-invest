"use client";

import { formatNumber, formatPercent, formatVnd } from "@/lib/format";

type OverviewAllocationProps = {
  fundValue: number;
  goldValue: number;
  savingsValue: number;
  totalValue: number;
  fundPnl: number;
  goldPnl: number;
  savingsPnl: number;
  totalPnl: number;
  totalPnlPct: number;
};

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function compactVnd(value: number): string {
  if (value >= 1_000_000_000) return `${formatNumber(value / 1_000_000_000, 2)} tỷ`;
  if (value >= 1_000_000) return `${formatNumber(value / 1_000_000, 1)}tr`;
  return formatVnd(value);
}

export function OverviewAllocation({
  fundValue,
  goldValue,
  savingsValue,
  totalValue,
  fundPnl,
  goldPnl,
  savingsPnl,
  totalPnl,
  totalPnlPct,
}: OverviewAllocationProps) {
  const fundShare = totalValue > 0 ? (fundValue / totalValue) * 100 : 0;
  const goldShare = totalValue > 0 ? (goldValue / totalValue) * 100 : 0;
  const savingsShare =
    totalValue > 0 ? (savingsValue / totalValue) * 100 : 0;
  const fundDash = (fundShare / 100) * CIRCUMFERENCE;
  const goldDash = (goldShare / 100) * CIRCUMFERENCE;
  const savingsDash = (savingsShare / 100) * CIRCUMFERENCE;
  const isProfit = totalPnl >= 0;

  return (
    <section className="card p-5">
      <div>
        <h2 className="text-sm font-semibold text-white">Phân bổ tài sản</h2>
        <p className="mt-0.5 text-xs text-white/40">Theo giá trị hiện tại</p>
      </div>

      <div className="flex justify-center py-4">
        <svg
          viewBox="0 0 140 140"
          className="h-44 w-44"
          role="img"
          aria-label="Tỷ trọng quỹ, vàng và tiết kiệm"
        >
          <circle
            cx="70"
            cy="70"
            r={RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="15"
          />
          {fundDash > 0 ? (
            <circle
              cx="70"
              cy="70"
              r={RADIUS}
              fill="none"
              stroke="#34d399"
              strokeWidth="15"
              strokeDasharray={`${fundDash} ${CIRCUMFERENCE}`}
              transform="rotate(-90 70 70)"
            />
          ) : null}
          {goldDash > 0 ? (
            <circle
              cx="70"
              cy="70"
              r={RADIUS}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="15"
              strokeDasharray={`${goldDash} ${CIRCUMFERENCE}`}
              strokeDashoffset={-fundDash}
              transform="rotate(-90 70 70)"
            />
          ) : null}
          {savingsDash > 0 ? (
            <circle
              cx="70"
              cy="70"
              r={RADIUS}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="15"
              strokeDasharray={`${savingsDash} ${CIRCUMFERENCE}`}
              strokeDashoffset={-(fundDash + goldDash)}
              transform="rotate(-90 70 70)"
            />
          ) : null}
          <text
            x="70"
            y="67"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="19"
            fontWeight="650"
            className="tabular-nums"
          >
            {compactVnd(totalValue)}
          </text>
          <text
            x="70"
            y="84"
            textAnchor="middle"
            fill="rgba(255,255,255,0.35)"
            fontSize="8"
            letterSpacing="1.2"
          >
            TỔNG TÀI SẢN
          </text>
        </svg>
      </div>

      <div className="grid gap-2.5">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="flex items-center gap-2 text-white/65">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Chứng chỉ quỹ
          </span>
          <span className="flex items-baseline gap-2 tabular-nums">
            <b className="font-semibold">{compactVnd(fundValue)}</b>
            <em className="text-[10.5px] not-italic text-white/30">
              {formatNumber(fundShare, 1)}%
            </em>
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="flex items-center gap-2 text-white/65">
            <span className="h-2 w-2 rounded-full bg-amber-300" />
            Vàng
          </span>
          <span className="flex items-baseline gap-2 tabular-nums">
            <b className="font-semibold">{compactVnd(goldValue)}</b>
            <em className="text-[10.5px] not-italic text-white/30">
              {formatNumber(goldShare, 1)}%
            </em>
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="flex items-center gap-2 text-white/65">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            Sổ tiết kiệm
          </span>
          <span className="flex items-baseline gap-2 tabular-nums">
            <b className="font-semibold">{compactVnd(savingsValue)}</b>
            <em className="text-[10.5px] not-italic text-white/30">
              {formatNumber(savingsShare, 1)}%
            </em>
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-2 border-t border-white/8 pt-3.5 text-[11px]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-white/35">Lãi quỹ</span>
          <b
            className={`font-semibold tabular-nums ${
              fundPnl >= 0 ? "text-emerald-300" : "text-rose-300"
            }`}
          >
            {fundPnl >= 0 ? "+" : ""}
            {formatVnd(fundPnl)}
          </b>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-white/35">Lãi vàng</span>
          <b
            className={`font-semibold tabular-nums ${
              goldPnl >= 0 ? "text-emerald-300" : "text-rose-300"
            }`}
          >
            {goldPnl >= 0 ? "+" : ""}
            {formatVnd(goldPnl)}
          </b>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-white/35">Lãi tiết kiệm</span>
          <b
            className={`font-semibold tabular-nums ${
              savingsPnl >= 0 ? "text-emerald-300" : "text-rose-300"
            }`}
          >
            {savingsPnl >= 0 ? "+" : ""}
            {formatVnd(savingsPnl)}
          </b>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-white/35">Tổng lãi</span>
          <b
            className={`font-semibold tabular-nums ${
              isProfit ? "text-emerald-300" : "text-rose-300"
            }`}
          >
            {isProfit ? "+" : ""}
            {formatVnd(totalPnl)}
            <span className="ml-1 text-[10px] font-normal text-white/35">
              {formatPercent(totalPnlPct)}
            </span>
          </b>
        </div>
      </div>
    </section>
  );
}
