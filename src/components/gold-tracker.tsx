"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AddGoldTransaction } from "./add-gold-transaction";
import { ErrorBanner } from "./error-banner";
import { GoldHeader } from "./gold-header";
import { PortfolioChart } from "./portfolio-chart";
import { SummaryCards } from "./summary-cards";
import { TransactionList } from "./transaction-list";
import {
  DEFAULT_GOLD_CODE,
  GOLD_OPTIONS,
  getGoldName,
  isGoldCode,
} from "@/lib/gold-options";
import { buildPositionSeries, summarizePositions } from "@/lib/portfolio";
import { formatNumber } from "@/lib/format";
import { isSupabaseConfigured, getSupabase } from "@/lib/supabase";
import type {
  GoldPriceResponse,
  GoldTransaction,
  LedgerRow,
  NewGoldTransaction,
  PositionInput,
} from "@/lib/types";

const GOLD_STORAGE_KEY = "fundtrack.selected-gold";

function withMigrationHint(message: string): string {
  if (/does not exist|schema cache|gold_transactions/i.test(message)) {
    return `${message} — chạy supabase/gold.sql trong Supabase SQL Editor để tạo bảng vàng.`;
  }
  return message;
}

export function GoldTracker() {
  const [selectedGold, setSelectedGold] = useState(DEFAULT_GOLD_CODE);
  const [storageReady, setStorageReady] = useState(false);
  const [goldData, setGoldData] = useState<GoldPriceResponse | null>(null);
  const [priceLoading, setPriceLoading] = useState(true);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<GoldTransaction[]>([]);
  const [txLoading, setTxLoading] = useState(true);
  const [txError, setTxError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const selectedGoldRef = useRef(selectedGold);

  useEffect(() => {
    selectedGoldRef.current = selectedGold;
  }, [selectedGold]);

  const loadPrices = useCallback(async (code: string) => {
    try {
      const response = await fetch(
        `/api/gold-prices?code=${encodeURIComponent(code)}`,
        { cache: "no-store" },
      );
      const payload = (await response.json()) as GoldPriceResponse & {
        error?: string;
      };
      if (!response.ok || payload.error) {
        throw new Error(payload.error ?? "Không tải được giá vàng");
      }
      if (selectedGoldRef.current !== code) return;
      setPriceError(null);
      setGoldData(payload);
    } catch (error) {
      if (selectedGoldRef.current !== code) return;
      setPriceError(
        error instanceof Error ? error.message : "Không tải được giá vàng",
      );
    }
  }, []);

  const loadTransactions = useCallback(async (code: string) => {
    const db = getSupabase();
    if (!db) return;

    const { data, error } = await db
      .from("gold_transactions")
      .select("*")
      .eq("gold_code", code)
      .order("trade_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (selectedGoldRef.current !== code) return;

    if (error) {
      setTxError(withMigrationHint(error.message));
    } else {
      setTxError(null);
      setTransactions((data ?? []) as GoldTransaction[]);
    }
  }, []);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(GOLD_STORAGE_KEY);
      if (stored && isGoldCode(stored)) {
        setSelectedGold(stored);
      }
    } catch {
      // localStorage có thể bị chặn, dùng loại vàng mặc định.
    }
    setStorageReady(true);
  }, []);

  useEffect(() => {
    if (!storageReady) return;

    setPriceLoading(true);
    setTxLoading(true);
    void Promise.all([
      loadPrices(selectedGold),
      loadTransactions(selectedGold),
    ]).finally(() => {
      if (selectedGoldRef.current !== selectedGold) return;
      setPriceLoading(false);
      setTxLoading(false);
    });
  }, [storageReady, selectedGold, loadPrices, loadTransactions]);

  const positions = useMemo<PositionInput[]>(
    () =>
      transactions.map((tx) => ({
        trade_date: tx.trade_date,
        amount: Number(tx.amount),
        units: Number(tx.quantity),
      })),
    [transactions],
  );

  const summary = useMemo(
    () =>
      goldData ? summarizePositions(positions, goldData.currentBuy) : null,
    [positions, goldData],
  );

  const series = useMemo(
    () =>
      goldData
        ? buildPositionSeries(
            positions,
            goldData.history.map((point) => ({
              date: point.date,
              nav: point.buy,
            })),
          )
        : [],
    [positions, goldData],
  );

  const rows = useMemo<LedgerRow[]>(
    () =>
      transactions.map((tx) => {
        const amount = Number(tx.amount);
        const quantity = Number(tx.quantity);
        const value = goldData ? quantity * goldData.currentBuy : amount;
        const pnl = value - amount;

        return {
          id: tx.id,
          trade_date: tx.trade_date,
          amount,
          price: Number(tx.price),
          quantity,
          note: tx.note,
          value,
          pnl,
          pnlPct: amount > 0 ? (pnl / amount) * 100 : 0,
          secondaryQuantity: `${formatNumber(quantity * 10, 2)} chỉ`,
        };
      }),
    [transactions, goldData],
  );

  function handleSelectGold(code: string) {
    if (code === selectedGold) return;

    setSelectedGold(code);
    setGoldData(null);
    setTransactions([]);
    setPriceError(null);
    setTxError(null);

    try {
      window.localStorage.setItem(GOLD_STORAGE_KEY, code);
    } catch {
      // Bỏ qua nếu không ghi được localStorage.
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    setPriceLoading(true);
    setTxLoading(true);
    await Promise.all([
      loadPrices(selectedGold),
      loadTransactions(selectedGold),
    ]);
    setPriceLoading(false);
    setTxLoading(false);
    setRefreshing(false);
  }

  async function handleAdd(payload: NewGoldTransaction) {
    const db = getSupabase();
    if (!db) throw new Error("Chưa cấu hình Supabase");

    const code = selectedGold;
    const { data, error } = await db
      .from("gold_transactions")
      .insert({
        gold_code: code,
        trade_date: payload.trade_date,
        amount: payload.amount,
        price: payload.price,
        quantity: payload.quantity,
        note: payload.note,
      })
      .select()
      .single();

    if (error) throw new Error(withMigrationHint(error.message));

    if (selectedGoldRef.current !== code) return;

    setTransactions((previous) =>
      [data as GoldTransaction, ...previous].sort((a, b) =>
        b.trade_date.localeCompare(a.trade_date),
      ),
    );
  }

  async function handleDelete(id: string) {
    const db = getSupabase();
    if (!db) return;

    const { error } = await db
      .from("gold_transactions")
      .delete()
      .eq("id", id);

    if (error) {
      setTxError(withMigrationHint(error.message));
      return;
    }

    setTransactions((previous) =>
      previous.filter((transaction) => transaction.id !== id),
    );
  }

  return (
    <>
      <GoldHeader
        options={GOLD_OPTIONS}
        selectedGold={selectedGold}
        goldName={goldData?.name ?? getGoldName(selectedGold)}
        currentBuy={goldData?.currentBuy ?? null}
        currentSell={goldData?.currentSell ?? null}
        currentDate={goldData?.currentDate ?? null}
        loading={priceLoading}
        refreshing={refreshing}
        onSelectGold={handleSelectGold}
        onRefresh={handleRefresh}
      />

      {priceError ? <ErrorBanner message={priceError} /> : null}
      {txError ? <ErrorBanner message={txError} /> : null}

      <SummaryCards
        summary={summary}
        transactionCount={transactions.length}
        unitsLabel="Tổng lượng vàng"
        unitsHint={
          summary
            ? `≈ ${formatNumber(summary.totalUnits * 10, 2)} chỉ đang nắm giữ`
            : "lượng vàng đang nắm giữ"
        }
        valueHint="Theo giá mua vào"
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <PortfolioChart
          series={series}
          loading={priceLoading}
          subtitle="Giá trị theo giá mua vào, 30 ngày gần nhất"
          loadingText="Đang tải giá vàng..."
        />
        <AddGoldTransaction
          key={selectedGold}
          goldCode={selectedGold}
          history={goldData?.history ?? []}
          enabled={isSupabaseConfigured}
          onAdd={handleAdd}
        />
      </div>

      <TransactionList
        key={selectedGold}
        rows={rows}
        priced={Boolean(goldData)}
        loading={txLoading}
        onDelete={handleDelete}
        priceLabel="Giá mua"
        quantityLabel="Lượng"
        itemLabel="lần"
        emptyHint="Thêm khoản mua vàng đầu tiên để bắt đầu theo dõi."
      />
    </>
  );
}
