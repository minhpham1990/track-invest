"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import {
  formatDate,
  formatNumber,
  formatVnd,
  todayIso,
} from "@/lib/format";
import { findNavOnOrBefore } from "@/lib/portfolio";
import type { NavPoint, NewTransaction } from "@/lib/types";

type AddTransactionProps = {
  fundCode: string;
  history: NavPoint[];
  enabled: boolean;
  onAdd: (payload: NewTransaction) => Promise<void>;
};

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 0,
});

export function AddTransaction({
  fundCode,
  history,
  enabled,
  onAdd,
}: AddTransactionProps) {
  const [tradeDate, setTradeDate] = useState(todayIso());
  const [amountInput, setAmountInput] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const amount = Number(amountInput.replace(/\D/g, ""));
  const navPoint = tradeDate ? findNavOnOrBefore(history, tradeDate) : null;
  const units = navPoint && amount > 0 ? amount / navPoint.nav : 0;

  const canSubmit =
    enabled && !saving && amount > 0 && Boolean(navPoint) && Boolean(tradeDate);

  function clearMessages() {
    setError(null);
    setSuccess(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || !navPoint) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await onAdd({
        trade_date: tradeDate,
        amount,
        nav: navPoint.nav,
        units,
        note: note.trim() || null,
      });
      setAmountInput("");
      setNote("");
      setSuccess(
        `Đã thêm ${formatVnd(amount)} — nhận ${formatNumber(units, 4)} CCQ.`,
      );
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Không lưu được khoản đầu tư",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-5">
      <div className="flex items-center gap-2">
        <Plus size={16} className="text-emerald-300" />
        <h2 className="text-sm font-semibold text-white">Thêm khoản đầu tư</h2>
        <span className="ml-auto rounded-md border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-300">
          {fundCode}
        </span>
      </div>
      <p className="mt-1 text-xs text-white/40">
        CCQ nhận được = số tiền / NAV của ngày giao dịch.
      </p>

      <div className="mt-4 space-y-3.5">
        <label className="block">
          <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
            Ngày giao dịch
          </span>
          <input
            type="date"
            value={tradeDate}
            max={todayIso()}
            onChange={(event) => {
              setTradeDate(event.target.value);
              clearMessages();
            }}
            className="field mt-1.5"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
            Số tiền đầu tư
          </span>
          <div className="relative mt-1.5">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="10.000.000"
              value={amountInput ? vndFormatter.format(Number(amountInput)) : ""}
              onChange={(event) => {
                setAmountInput(event.target.value.replace(/\D/g, ""));
                clearMessages();
              }}
              className="field pr-9"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-white/35">
              ₫
            </span>
          </div>
        </label>

        <label className="block">
          <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
            Ghi chú (tuỳ chọn)
          </span>
          <input
            type="text"
            value={note}
            maxLength={200}
            placeholder="VD: đầu tư định kỳ tháng 12"
            onChange={(event) => {
              setNote(event.target.value);
              clearMessages();
            }}
            className="field mt-1.5"
          />
        </label>
      </div>

      <div className="mt-4 rounded-xl border border-white/8 bg-white/[0.02] p-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-white/40">NAV áp dụng</span>
          <span className="tabular-nums text-white/80">
            {navPoint ? formatVnd(navPoint.nav) : "—"}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <span className="text-white/40">CCQ nhận được</span>
          <span className="tabular-nums text-emerald-300">
            {units > 0 ? formatNumber(units, 4) : "—"}
          </span>
        </div>
        {navPoint && tradeDate && navPoint.date !== tradeDate ? (
          <p className="mt-2 text-[11px] leading-relaxed text-amber-300/80">
            Ngày {formatDate(tradeDate)} không có NAV, dùng NAV ngày{" "}
            {formatDate(navPoint.date)}.
          </p>
        ) : null}
        {!navPoint && tradeDate && history.length > 0 ? (
          <p className="mt-2 text-[11px] leading-relaxed text-amber-300/80">
            Chưa có NAV cho ngày này (trước ngày quỹ có dữ liệu).
          </p>
        ) : null}
      </div>

      {error ? (
        <p className="mt-3 text-xs text-rose-300">{error}</p>
      ) : null}
      {success ? (
        <p className="mt-3 flex items-start gap-1.5 text-xs text-emerald-300">
          <CheckCircle2 size={14} className="mt-px shrink-0" />
          {success}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={!canSubmit}
        className="mt-4 w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-[#04120c] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {saving
          ? "Đang lưu..."
          : enabled
            ? "Thêm khoản đầu tư"
            : "Cần cấu hình Supabase"}
      </button>
    </form>
  );
}
