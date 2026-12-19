"use client";

import { Coins, Layers, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { formatNumber, formatPercent, formatVnd } from "@/lib/format";
import type { PortfolioSummary } from "@/lib/types";

type SummaryCardsProps = {
  summary: PortfolioSummary | null;
  transactionCount: number;
  unitsLabel?: string;
  unitsHint?: string;
  valueHint?: string;
  unitsDigits?: number;
};

export function SummaryCards({
  summary,
  transactionCount,
  unitsLabel = "Tổng CCQ",
  unitsHint = "chứng chỉ quỹ đang nắm giữ",
  valueHint = "Theo NAV gần nhất",
  unitsDigits = 2,
}: SummaryCardsProps) {
  const isProfit = (summary?.pnl ?? 0) >= 0;
  const PnlIcon = isProfit ? TrendingUp : TrendingDown;

  const cards = [
    {
      label: "Vốn đã đầu tư",
      value: summary ? formatVnd(summary.totalInvested) : "—",
      hint: `${transactionCount} lần đầu tư`,
      icon: Wallet,
      tone: "text-sky-300",
    },
    {
      label: "Giá trị hiện tại",
      value: summary ? formatVnd(summary.currentValue) : "—",
      hint: valueHint,
      icon: Coins,
      tone: "text-white",
    },
    {
      label: "Lãi / Lỗ",
      value: summary
        ? `${isProfit ? "+" : ""}${formatVnd(summary.pnl)}`
        : "—",
      hint: summary ? formatPercent(summary.pnlPct) : "—",
      icon: PnlIcon,
      tone: isProfit ? "text-emerald-300" : "text-rose-300",
    },
    {
      label: unitsLabel,
      value: summary ? formatNumber(summary.totalUnits, unitsDigits) : "—",
      hint: unitsHint,
      icon: Layers,
      tone: "text-amber-200",
    },
  ];

  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">
                {card.label}
              </p>
              <Icon size={16} className="text-white/25" />
            </div>
            <p
              className={`mt-3 text-xl font-semibold tabular-nums sm:text-2xl ${card.tone}`}
            >
              {card.value}
            </p>
            <p className="mt-1 text-xs text-white/40">{card.hint}</p>
          </div>
        );
      })}
    </div>
  );
}
