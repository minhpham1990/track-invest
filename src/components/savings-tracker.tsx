"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { AddSavingsDeposit } from "./add-savings-deposit";
import { ErrorBanner } from "./error-banner";
import { PortfolioChart } from "./portfolio-chart";
import { SavingsList } from "./savings-list";
import { SummaryCards } from "./summary-cards";
import { formatDate } from "@/lib/format";
import {
  buildSavingsSeries,
  summarizeSavings,
  todayIsoVn,
} from "@/lib/savings";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import type { NewSavingsDeposit, SavingsDeposit } from "@/lib/types";

function withMigrationHint(message: string): string {
  if (/does not exist|schema cache|savings_deposits/i.test(message)) {
    return `${message} — chạy supabase/savings.sql trong Supabase SQL Editor để tạo bảng sổ tiết kiệm.`;
  }
  return message;
}

export function SavingsTracker() {
  const [deposits, setDeposits] = useState<SavingsDeposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const loadDeposits = useCallback(async () => {
    const db = getSupabase();
    if (!db) return;

    const { data, error: loadError } = await db
      .from("savings_deposits")
      .select("*")
      .order("start_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (loadError) {
      setError(withMigrationHint(loadError.message));
      return;
    }

    setError(null);
    setDeposits((data ?? []) as SavingsDeposit[]);
  }, []);

  useEffect(() => {
    void loadDeposits().finally(() => setLoading(false));
  }, [loadDeposits]);

  const summary = useMemo(
    () => summarizeSavings(deposits, nowMs),
    [deposits, nowMs],
  );

  const series = useMemo(
    () => buildSavingsSeries(deposits, nowMs),
    [deposits, nowMs],
  );

  async function handleRefresh() {
    setRefreshing(true);
    setNowMs(Date.now());
    await loadDeposits();
    setRefreshing(false);
  }

  async function handleAdd(payload: NewSavingsDeposit) {
    const db = getSupabase();
    if (!db) throw new Error("Chưa cấu hình Supabase");

    const { data, error: insertError } = await db
      .from("savings_deposits")
      .insert({
        bank_name: payload.bank_name,
        principal: payload.principal,
        interest_rate: payload.interest_rate,
        term_months: payload.term_months,
        start_date: payload.start_date,
        note: payload.note,
      })
      .select()
      .single();

    if (insertError) throw new Error(withMigrationHint(insertError.message));

    setDeposits((previous) =>
      [data as SavingsDeposit, ...previous].sort((a, b) =>
        b.start_date.localeCompare(a.start_date),
      ),
    );
  }

  async function handleDelete(id: string) {
    const db = getSupabase();
    if (!db) return;

    const { error: deleteError } = await db
      .from("savings_deposits")
      .delete()
      .eq("id", id);

    if (deleteError) {
      setError(withMigrationHint(deleteError.message));
      return;
    }

    setDeposits((previous) =>
      previous.filter((deposit) => deposit.id !== id),
    );
  }

  return (
    <>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-white/35">
            Danh mục
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            Sổ tiết kiệm
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/45">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
          Lãi tính theo ngày ·{" "}
          <span className="tabular-nums text-white/70">
            {formatDate(todayIsoVn(nowMs))}
          </span>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="ml-1 flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] font-medium text-white/60 transition hover:border-white/20 hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
            Làm mới
          </button>
        </div>
      </div>

      {error ? <ErrorBanner message={error} /> : null}

      <SummaryCards
        summary={summary}
        transactionCount={deposits.length}
        unitsLabel="Số sổ tiết kiệm"
        unitsHint="sổ đang theo dõi · lãi đơn cuối kỳ"
        unitsDigits={0}
        valueHint="Lãi cộng dồn tính theo ngày gửi"
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <PortfolioChart
          series={series}
          loading={loading}
          subtitle="Giá trị gốc + lãi cộng dồn theo ngày"
          loadingText="Đang tải sổ tiết kiệm..."
          accent="sky"
        />
        <AddSavingsDeposit
          enabled={isSupabaseConfigured}
          onAdd={handleAdd}
        />
      </div>

      <SavingsList
        deposits={deposits}
        nowMs={nowMs}
        loading={loading}
        onDelete={handleDelete}
      />
    </>
  );
}
