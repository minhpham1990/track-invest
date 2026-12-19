"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, TrendingDown, TrendingUp } from "lucide-react";
import { ErrorBanner } from "./error-banner";
import { OverviewAllocation } from "./overview-allocation";
import { OverviewChart } from "./overview-chart";
import {
  OverviewPositions,
  type OverviewPositionRow,
} from "./overview-positions";
import {
  formatDate,
  formatNumber,
  formatPercent,
  formatVnd,
  todayIso,
} from "@/lib/format";
import { FUND_OPTIONS } from "@/lib/funds";
import { GOLD_OPTIONS } from "@/lib/gold-options";
import { buildCodedSeries } from "@/lib/portfolio";
import {
  buildSavingsSeries,
  getAccruedInterest,
  getDepositStatus,
  getMaturityDate,
  todayIsoVn,
} from "@/lib/savings";
import { getSupabase } from "@/lib/supabase";
import type {
  GoldPriceResponse,
  GoldTransaction,
  NavPoint,
  NavResponse,
  SavingsDeposit,
  Transaction,
} from "@/lib/types";

type BaseRow = Omit<OverviewPositionRow, "share">;

function sumRows(rows: BaseRow[]) {
  return rows.reduce(
    (acc, row) => {
      acc.amount += row.amount;
      acc.value += row.value;
      acc.pnl += row.pnl;
      return acc;
    },
    { amount: 0, value: 0, pnl: 0 },
  );
}

export function OverviewTracker() {
  const [fundNav, setFundNav] = useState<Record<string, NavResponse>>({});
  const [goldPrices, setGoldPrices] = useState<Record<string, GoldPriceResponse>>(
    {},
  );
  const [fundTransactions, setFundTransactions] = useState<Transaction[]>([]);
  const [goldTransactions, setGoldTransactions] = useState<GoldTransaction[]>(
    [],
  );
  const [savingsDeposits, setSavingsDeposits] = useState<SavingsDeposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const load = useCallback(async () => {
    setError(null);

    try {
      const [fundEntries, goldEntries] = await Promise.all([
        Promise.all(
          FUND_OPTIONS.map(async (fund) => {
            const response = await fetch(
              `/api/nav?code=${encodeURIComponent(fund.code)}`,
              { cache: "no-store" },
            );
            const payload = (await response.json()) as NavResponse & {
              error?: string;
            };
            if (!response.ok || payload.error) {
              throw new Error(
                payload.error ?? `Không tải được NAV ${fund.code}`,
              );
            }
            return [fund.code, payload] as const;
          }),
        ),
        Promise.all(
          GOLD_OPTIONS.map(async (option) => {
            const response = await fetch(
              `/api/gold-prices?code=${encodeURIComponent(option.code)}`,
              { cache: "no-store" },
            );
            const payload = (await response.json()) as GoldPriceResponse & {
              error?: string;
            };
            if (!response.ok || payload.error) {
              throw new Error(
                payload.error ?? `Không tải được giá vàng ${option.code}`,
              );
            }
            return [option.code, payload] as const;
          }),
        ),
      ]);

      setFundNav(Object.fromEntries(fundEntries));
      setGoldPrices(Object.fromEntries(goldEntries));

      const db = getSupabase();
      if (!db) {
        setFundTransactions([]);
        setGoldTransactions([]);
        return;
      }

      const [fundResult, goldResult, savingsResult] = await Promise.all([
        db
          .from("transactions")
          .select("*")
          .in(
            "fund_code",
            FUND_OPTIONS.map((fund) => fund.code),
          ),
        db
          .from("gold_transactions")
          .select("*")
          .in(
            "gold_code",
            GOLD_OPTIONS.map((option) => option.code),
          ),
        db.from("savings_deposits").select("*"),
      ]);

      if (fundResult.error) throw new Error(fundResult.error.message);
      if (goldResult.error) {
        throw new Error(
          `${goldResult.error.message} — đã chạy supabase/gold.sql chưa?`,
        );
      }
      if (savingsResult.error) {
        throw new Error(
          `${savingsResult.error.message} — đã chạy supabase/savings.sql chưa?`,
        );
      }

      setFundTransactions((fundResult.data ?? []) as Transaction[]);
      setGoldTransactions((goldResult.data ?? []) as GoldTransaction[]);
      setSavingsDeposits((savingsResult.data ?? []) as SavingsDeposit[]);
      setNowMs(Date.now());
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Không tải được dữ liệu tổng quan",
      );
    }
  }, []);

  useEffect(() => {
    void load().finally(() => setLoading(false));
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  async function handleRefresh() {
    setRefreshing(true);
    setNowMs(Date.now());
    await load();
    setRefreshing(false);
  }

  const fundRows = useMemo<BaseRow[]>(() => {
    return FUND_OPTIONS.flatMap((fund) => {
      const nav = fundNav[fund.code];
      if (!nav) return [];

      const transactions = fundTransactions.filter(
        (tx) => tx.fund_code === fund.code,
      );
      if (transactions.length === 0) return [];

      const amount = transactions.reduce(
        (sum, tx) => sum + Number(tx.amount),
        0,
      );
      const units = transactions.reduce(
        (sum, tx) => sum + Number(tx.units),
        0,
      );
      const value = Math.round(units * nav.currentNav);
      const pnl = value - amount;

      return [
        {
          key: `fund-${fund.code}`,
          type: "fund" as const,
          code: fund.code,
          detail: `${nav.name} · NAV ${formatVnd(nav.currentNav)}`,
          quantity: `${formatNumber(units, 2)} CCQ`,
          amount,
          value,
          pnl,
          pnlPct: amount > 0 ? (pnl / amount) * 100 : 0,
        },
      ];
    }).sort((a, b) => b.value - a.value);
  }, [fundNav, fundTransactions]);

  const goldRows = useMemo<BaseRow[]>(() => {
    return GOLD_OPTIONS.flatMap((option) => {
      const data = goldPrices[option.code];
      if (!data) return [];

      const transactions = goldTransactions.filter(
        (tx) => tx.gold_code === option.code,
      );
      if (transactions.length === 0) return [];

      const amount = transactions.reduce(
        (sum, tx) => sum + Number(tx.amount),
        0,
      );
      const quantity = transactions.reduce(
        (sum, tx) => sum + Number(tx.quantity),
        0,
      );
      const value = Math.round(quantity * data.currentBuy);
      const pnl = value - amount;

      return [
        {
          key: `gold-${option.code}`,
          type: "gold" as const,
          code: option.code,
          detail: `${data.name} · ${formatNumber(quantity * 10, 2)} chỉ`,
          quantity: `${formatNumber(quantity, 4)} lượng`,
          amount,
          value,
          pnl,
          pnlPct: amount > 0 ? (pnl / amount) * 100 : 0,
        },
      ];
    }).sort((a, b) => b.value - a.value);
  }, [goldPrices, goldTransactions]);

  const savingsRows = useMemo<BaseRow[]>(() => {
    return savingsDeposits
      .map((deposit) => {
        const principal = Number(deposit.principal);
        const interest = getAccruedInterest(deposit, nowMs);
        const value = principal + interest;
        const status = getDepositStatus(deposit, nowMs);
        const maturity = getMaturityDate(deposit);
        const statusText =
          status.kind === "active"
            ? `${deposit.term_months} tháng · còn ${status.remainingDays} ngày`
            : status.kind === "matures_today"
              ? `${deposit.term_months} tháng · đáo hạn hôm nay`
              : `${deposit.term_months} tháng · đã đáo hạn`;

        return {
          key: `savings-${deposit.id}`,
          type: "savings" as const,
          code: deposit.bank_name,
          detail: `${formatNumber(Number(deposit.interest_rate), 1)}%/năm · kỳ hạn ${deposit.term_months} tháng · đáo hạn ${formatDate(maturity)}`,
          quantity: statusText,
          amount: principal,
          value,
          pnl: interest,
          pnlPct: principal > 0 ? (interest / principal) * 100 : 0,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [savingsDeposits, nowMs]);

  const fundTotals = useMemo(() => sumRows(fundRows), [fundRows]);
  const goldTotals = useMemo(() => sumRows(goldRows), [goldRows]);
  const savingsTotals = useMemo(() => sumRows(savingsRows), [savingsRows]);

  const totalInvested =
    fundTotals.amount + goldTotals.amount + savingsTotals.amount;
  const totalValue =
    fundTotals.value + goldTotals.value + savingsTotals.value;
  const totalPnl = totalValue - totalInvested;
  const totalPnlPct = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;
  const isProfit = totalPnl >= 0;

  const fundPnlPct =
    fundTotals.amount > 0 ? (fundTotals.pnl / fundTotals.amount) * 100 : 0;
  const goldPnlPct =
    goldTotals.amount > 0 ? (goldTotals.pnl / goldTotals.amount) * 100 : 0;
  const savingsPnlPct =
    savingsTotals.amount > 0
      ? (savingsTotals.pnl / savingsTotals.amount) * 100
      : 0;

  const allRows = useMemo<OverviewPositionRow[]>(() => {
    return [...fundRows, ...goldRows, ...savingsRows]
      .sort((a, b) => b.value - a.value)
      .map((row) => ({
        ...row,
        share: totalValue > 0 ? (row.value / totalValue) * 100 : 0,
      }));
  }, [fundRows, goldRows, savingsRows, totalValue]);

  const fundSeries = useMemo(() => {
    const histories: Record<string, NavPoint[]> = {};
    for (const [code, data] of Object.entries(fundNav)) {
      histories[code] = data.history;
    }

    return buildCodedSeries(
      fundTransactions.map((tx) => ({
        code: tx.fund_code,
        trade_date: tx.trade_date,
        amount: Number(tx.amount),
        units: Number(tx.units),
      })),
      histories,
    );
  }, [fundNav, fundTransactions]);

  const goldSeries = useMemo(() => {
    const histories: Record<string, NavPoint[]> = {};
    for (const [code, data] of Object.entries(goldPrices)) {
      histories[code] = data.history.map((point) => ({
        date: point.date,
        nav: point.buy,
      }));
    }

    return buildCodedSeries(
      goldTransactions.map((tx) => ({
        code: tx.gold_code,
        trade_date: tx.trade_date,
        amount: Number(tx.amount),
        units: Number(tx.quantity),
      })),
      histories,
    );
  }, [goldPrices, goldTransactions]);

  const savingsSeries = useMemo(
    () => buildSavingsSeries(savingsDeposits, nowMs),
    [savingsDeposits, nowMs],
  );

  const updatedDate = useMemo(() => {
    const dates = [
      ...Object.values(fundNav).map((data) => data.currentNavDate),
      ...Object.values(goldPrices).map((data) => data.currentDate),
      ...(savingsDeposits.length > 0 ? [todayIsoVn(nowMs)] : []),
    ]
      .filter(Boolean)
      .sort();

    return dates.length > 0 ? dates[dates.length - 1] : todayIso();
  }, [fundNav, goldPrices, savingsDeposits, nowMs]);

  const hasData = Object.keys(fundNav).length > 0;

  return (
    <>
      {error ? <ErrorBanner message={error} /> : null}

      {loading && !hasData ? (
        <div className="card mt-6 p-10 text-center text-xs text-white/40">
          Đang tải tổng quan danh mục...
        </div>
      ) : (
        <>
          <section className="card relative mt-6 overflow-hidden p-6 sm:p-7">
            <div className="pointer-events-none absolute -bottom-24 -right-20 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(52,211,153,0.14),transparent_65%)]" />
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-white/35">
                  Tổng tài sản
                </p>
                <p className="mt-2 text-4xl font-semibold tracking-tight tabular-nums text-white sm:text-5xl">
                  {formatVnd(totalValue)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/40">
                  <span>Cập nhật {formatDate(updatedDate)}</span>
                  <span>·</span>
                  <span>{allRows.length} vị thế đang nắm giữ · Quỹ + Vàng + Tiết kiệm</span>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="ml-1 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-white/50 transition hover:border-white/20 hover:text-white disabled:opacity-50"
                  >
                    <RefreshCw
                      size={11}
                      className={refreshing ? "animate-spin" : ""}
                    />
                    Làm mới
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-end gap-4">
                <div
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold tabular-nums ${
                    isProfit
                      ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
                      : "border-rose-400/25 bg-rose-400/10 text-rose-300"
                  }`}
                >
                  {isProfit ? (
                    <TrendingUp size={14} />
                  ) : (
                    <TrendingDown size={14} />
                  )}
                  {isProfit ? "+" : ""}
                  {formatVnd(totalPnl)}
                  <span className="text-xs font-normal text-white/50">
                    {formatPercent(totalPnlPct)}
                  </span>
                </div>
                <div className="flex flex-wrap justify-end gap-6 text-right">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-white/30">
                      Vốn đầu tư
                    </p>
                    <p className="mt-0.5 text-[13px] font-semibold tabular-nums text-white/85">
                      {formatVnd(totalInvested)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-white/30">
                      Quỹ
                    </p>
                    <p className="mt-0.5 text-[13px] font-semibold tabular-nums text-white/85">
                      {formatVnd(fundTotals.value)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-white/30">
                      Vàng
                    </p>
                    <p className="mt-0.5 text-[13px] font-semibold tabular-nums text-white/85">
                      {formatVnd(goldTotals.value)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-white/30">
                      Tiết kiệm
                    </p>
                    <p className="mt-0.5 text-[13px] font-semibold tabular-nums text-white/85">
                      {formatVnd(savingsTotals.value)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-wide text-white/35">
                  Chứng chỉ quỹ
                </p>
                <span className="rounded-md border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-emerald-300">
                  {fundRows.length} QUỸ
                </span>
              </div>
              <p className="mt-3 text-xl font-semibold tabular-nums text-white sm:text-2xl">
                {formatVnd(fundTotals.value)}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/40">
                <span>
                  Vốn{" "}
                  <span className="text-white/70">
                    {formatVnd(fundTotals.amount)}
                  </span>
                </span>
                <span
                  className={
                    fundTotals.pnl >= 0 ? "text-emerald-300" : "text-rose-300"
                  }
                >
                  {fundTotals.pnl >= 0 ? "+" : ""}
                  {formatVnd(fundTotals.pnl)} ({formatPercent(fundPnlPct)})
                </span>
              </div>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-wide text-white/35">
                  Vàng
                </p>
                <span className="rounded-md border border-amber-300/25 bg-amber-300/10 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-amber-200">
                  {formatNumber(
                    goldTransactions.reduce(
                      (sum, tx) => sum + Number(tx.quantity),
                      0,
                    ) * 10,
                    2,
                  )}{" "}
                  CHỈ
                </span>
              </div>
              <p className="mt-3 text-xl font-semibold tabular-nums text-white sm:text-2xl">
                {formatVnd(goldTotals.value)}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/40">
                <span>
                  Vốn{" "}
                  <span className="text-white/70">
                    {formatVnd(goldTotals.amount)}
                  </span>
                </span>
                <span
                  className={
                    goldTotals.pnl >= 0 ? "text-emerald-300" : "text-rose-300"
                  }
                >
                  {goldTotals.pnl >= 0 ? "+" : ""}
                  {formatVnd(goldTotals.pnl)} ({formatPercent(goldPnlPct)})
                </span>
              </div>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-wide text-white/35">
                  Sổ tiết kiệm
                </p>
                <span className="rounded-md border border-sky-400/25 bg-sky-400/10 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-sky-300">
                  {savingsDeposits.length} SỔ
                </span>
              </div>
              <p className="mt-3 text-xl font-semibold tabular-nums text-white sm:text-2xl">
                {formatVnd(savingsTotals.value)}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/40">
                <span>
                  Vốn{" "}
                  <span className="text-white/70">
                    {formatVnd(savingsTotals.amount)}
                  </span>
                </span>
                <span
                  className={
                    savingsTotals.pnl >= 0
                      ? "text-emerald-300"
                      : "text-rose-300"
                  }
                >
                  {savingsTotals.pnl >= 0 ? "+" : ""}
                  {formatVnd(savingsTotals.pnl)} ({formatPercent(savingsPnlPct)})
                </span>
              </div>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-wide text-white/35">
                  Tổng lợi nhuận
                </p>
                {isProfit ? (
                  <TrendingUp size={15} className="text-white/25" />
                ) : (
                  <TrendingDown size={15} className="text-white/25" />
                )}
              </div>
              <p
                className={`mt-3 text-xl font-semibold tabular-nums sm:text-2xl ${
                  isProfit ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {isProfit ? "+" : ""}
                {formatVnd(totalPnl)}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/40">
                <span>
                  Quỹ{" "}
                  <span
                    className={
                      fundTotals.pnl >= 0
                        ? "text-emerald-300"
                        : "text-rose-300"
                    }
                  >
                    {fundTotals.pnl >= 0 ? "+" : ""}
                    {formatVnd(fundTotals.pnl)}
                  </span>
                </span>
                <span>
                  Vàng{" "}
                  <span
                    className={
                      goldTotals.pnl >= 0
                        ? "text-emerald-300"
                        : "text-rose-300"
                    }
                  >
                    {goldTotals.pnl >= 0 ? "+" : ""}
                    {formatVnd(goldTotals.pnl)}
                  </span>
                </span>
                <span>
                  Tiết kiệm{" "}
                  <span
                    className={
                      savingsTotals.pnl >= 0
                        ? "text-emerald-300"
                        : "text-rose-300"
                    }
                  >
                    {savingsTotals.pnl >= 0 ? "+" : ""}
                    {formatVnd(savingsTotals.pnl)}
                  </span>
                </span>
              </div>
            </div>
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            <OverviewChart
              fundSeries={fundSeries}
              goldSeries={goldSeries}
              savingsSeries={savingsSeries}
              fundStats={{
                invested: fundTotals.amount,
                value: fundTotals.value,
                pnl: fundTotals.pnl,
                pnlPct: fundPnlPct,
              }}
              goldStats={{
                invested: goldTotals.amount,
                value: goldTotals.value,
                pnl: goldTotals.pnl,
                pnlPct: goldPnlPct,
              }}
              savingsStats={{
                invested: savingsTotals.amount,
                value: savingsTotals.value,
                pnl: savingsTotals.pnl,
                pnlPct: savingsPnlPct,
              }}
              loading={loading}
            />
            <OverviewAllocation
              fundValue={fundTotals.value}
              goldValue={goldTotals.value}
              savingsValue={savingsTotals.value}
              totalValue={totalValue}
              fundPnl={fundTotals.pnl}
              goldPnl={goldTotals.pnl}
              savingsPnl={savingsTotals.pnl}
              totalPnl={totalPnl}
              totalPnlPct={totalPnlPct}
            />
          </div>

          <OverviewPositions rows={allRows} loading={loading} />
        </>
      )}
    </>
  );
}
