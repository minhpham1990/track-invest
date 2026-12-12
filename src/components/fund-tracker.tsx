"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AddTransaction } from "./add-transaction";
import { ErrorBanner } from "./error-banner";
import { FundHeader } from "./header";
import { PortfolioChart } from "./portfolio-chart";
import { SummaryCards } from "./summary-cards";
import { TransactionList } from "./transaction-list";
import {
  DEFAULT_FUND_CODE,
  FUND_OPTIONS,
  getFundName,
  isFundCode,
} from "@/lib/funds";
import { buildPortfolioSeries, summarize } from "@/lib/portfolio";
import { isSupabaseConfigured, getSupabase } from "@/lib/supabase";
import type {
  LedgerRow,
  NavResponse,
  NewTransaction,
  Transaction,
} from "@/lib/types";

const FUND_STORAGE_KEY = "fundtrack.selected-fund";

export function FundTracker() {
  const [selectedFund, setSelectedFund] = useState(DEFAULT_FUND_CODE);
  const [storageReady, setStorageReady] = useState(false);
  const [navData, setNavData] = useState<NavResponse | null>(null);
  const [navLoading, setNavLoading] = useState(true);
  const [navError, setNavError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [txLoading, setTxLoading] = useState(true);
  const [txError, setTxError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const selectedFundRef = useRef(selectedFund);

  useEffect(() => {
    selectedFundRef.current = selectedFund;
  }, [selectedFund]);

  const loadNav = useCallback(async (code: string) => {
    try {
      const response = await fetch(`/api/nav?code=${encodeURIComponent(code)}`, {
        cache: "no-store",
      });
      const payload = (await response.json()) as NavResponse & {
        error?: string;
      };
      if (!response.ok || payload.error) {
        throw new Error(payload.error ?? "Không tải được dữ liệu NAV");
      }
      if (selectedFundRef.current !== code) return;
      setNavError(null);
      setNavData(payload);
    } catch (error) {
      if (selectedFundRef.current !== code) return;
      setNavError(
        error instanceof Error
          ? error.message
          : "Không tải được dữ liệu NAV",
      );
    }
  }, []);

  const loadTransactions = useCallback(async (code: string) => {
    const db = getSupabase();
    if (!db) return;

    const { data, error } = await db
      .from("transactions")
      .select("*")
      .eq("fund_code", code)
      .order("trade_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (selectedFundRef.current !== code) return;

    if (error) {
      setTxError(
        `${error.message} — đã chạy supabase/schema.sql và điền đúng env chưa?`,
      );
    } else {
      setTxError(null);
      setTransactions((data ?? []) as Transaction[]);
    }
  }, []);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(FUND_STORAGE_KEY);
      if (stored && isFundCode(stored)) {
        setSelectedFund(stored);
      }
    } catch {
      // localStorage có thể bị chặn, dùng quỹ mặc định.
    }
    setStorageReady(true);
  }, []);

  useEffect(() => {
    if (!storageReady) return;

    setNavLoading(true);
    setTxLoading(true);
    void Promise.all([
      loadNav(selectedFund),
      loadTransactions(selectedFund),
    ]).finally(() => {
      if (selectedFundRef.current !== selectedFund) return;
      setNavLoading(false);
      setTxLoading(false);
    });
  }, [storageReady, selectedFund, loadNav, loadTransactions]);

  const summary = useMemo(
    () => (navData ? summarize(transactions, navData.currentNav) : null),
    [transactions, navData],
  );

  const series = useMemo(
    () => (navData ? buildPortfolioSeries(transactions, navData.history) : []),
    [transactions, navData],
  );

  const rows = useMemo<LedgerRow[]>(
    () =>
      transactions.map((tx) => {
        const amount = Number(tx.amount);
        const quantity = Number(tx.units);
        const value = navData ? quantity * navData.currentNav : amount;
        const pnl = value - amount;

        return {
          id: tx.id,
          trade_date: tx.trade_date,
          amount,
          price: Number(tx.nav),
          quantity,
          note: tx.note,
          value,
          pnl,
          pnlPct: amount > 0 ? (pnl / amount) * 100 : 0,
        };
      }),
    [transactions, navData],
  );

  function handleSelectFund(code: string) {
    if (code === selectedFund) return;

    setSelectedFund(code);
    setNavData(null);
    setTransactions([]);
    setNavError(null);
    setTxError(null);

    try {
      window.localStorage.setItem(FUND_STORAGE_KEY, code);
    } catch {
      // Bỏ qua nếu không ghi được localStorage.
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    setNavLoading(true);
    setTxLoading(true);
    await Promise.all([loadNav(selectedFund), loadTransactions(selectedFund)]);
    setNavLoading(false);
    setTxLoading(false);
    setRefreshing(false);
  }

  async function handleAdd(payload: NewTransaction) {
    const db = getSupabase();
    if (!db) throw new Error("Chưa cấu hình Supabase");

    const code = selectedFund;
    const { data, error } = await db
      .from("transactions")
      .insert({
        fund_code: code,
        trade_date: payload.trade_date,
        amount: payload.amount,
        nav: payload.nav,
        units: payload.units,
        note: payload.note,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (selectedFundRef.current !== code) return;

    setTransactions((previous) =>
      [data as Transaction, ...previous].sort((a, b) =>
        b.trade_date.localeCompare(a.trade_date),
      ),
    );
  }

  async function handleDelete(id: string) {
    const db = getSupabase();
    if (!db) return;

    const { error } = await db
      .from("transactions")
      .delete()
      .eq("id", id);

    if (error) {
      setTxError(error.message);
      return;
    }

    setTransactions((previous) =>
      previous.filter((transaction) => transaction.id !== id),
    );
  }

  return (
    <>
      <FundHeader
        funds={FUND_OPTIONS}
        selectedFund={selectedFund}
        fundName={navData?.name ?? getFundName(selectedFund)}
        nav={
          navData
            ? { date: navData.currentNavDate, nav: navData.currentNav }
            : null
        }
        loading={navLoading}
        refreshing={refreshing}
        onSelectFund={handleSelectFund}
        onRefresh={handleRefresh}
      />

      {navError ? <ErrorBanner message={navError} /> : null}
      {txError ? <ErrorBanner message={txError} /> : null}

      <SummaryCards
        summary={summary}
        transactionCount={transactions.length}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <PortfolioChart series={series} loading={navLoading} />
        <AddTransaction
          key={selectedFund}
          fundCode={selectedFund}
          history={navData?.history ?? []}
          enabled={isSupabaseConfigured}
          onAdd={handleAdd}
        />
      </div>

      <TransactionList
        key={selectedFund}
        rows={rows}
        priced={Boolean(navData)}
        loading={txLoading}
        onDelete={handleDelete}
      />
    </>
  );
}
