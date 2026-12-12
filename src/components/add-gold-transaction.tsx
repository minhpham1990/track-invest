"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import {
  formatDate,
  formatNumber,
  formatVnd,
  todayIso,
} from "@/lib/format";
import { findNavOnOrBefore } from "@/lib/portfolio";
import type { GoldPricePoint, NewGoldTransaction } from "@/lib/types";

type AddGoldTransactionProps = {
  goldCode: string;
  history: GoldPricePoint[];
  enabled: boolean;
  onAdd: (payload: NewGoldTransaction) => Promise<void>;
};

const numberFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 0,
});

type PriceUnit = "luong" | "chi";

export function AddGoldTransaction({
  goldCode,
  history,
  enabled,
  onAdd,
}: AddGoldTransactionProps) {
  const [tradeDate, setTradeDate] = useState(todayIso());
  const [amountInput, setAmountInput] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [priceUnit, setPriceUnit] = useState<PriceUnit>("luong");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const sellHistory = useMemo(
    () => history.map((point) => ({ date: point.date, nav: point.sell })),
    [history],
  );

  useEffect(() => {
    const point = findNavOnOrBefore(sellHistory, tradeDate);
    if (!point) return;
    setPriceInput(
      String(Math.round(priceUnit === "chi" ? point.nav / 10 : point.nav)),
    );
  }, [tradeDate, sellHistory, priceUnit]);

  const amount = Number(amountInput.replace(/\D/g, ""));
  const price = Number(priceInput.replace(/\D/g, ""));
  const pricePerLuong = priceUnit === "chi" ? price * 10 : price;
  const quantity =
    pricePerLuong > 0 && amount > 0 ? amount / pricePerLuong : 0;
  const pricePoint = findNavOnOrBefore(sellHistory, tradeDate);

  const canSubmit =
    enabled && !saving && amount > 0 && pricePerLuong > 0;

  function clearMessages() {
    setError(null);
    setSuccess(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await onAdd({
        trade_date: tradeDate,
        amount,
        price: pricePerLuong,
        quantity,
        note: note.trim() || null,
      });
      setAmountInput("");
      setNote("");
      setSuccess(
        `Đã thêm ${formatVnd(amount)} — nhận ${formatNumber(quantity, 4)} lượng.`,
      );
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Không lưu được khoản mua vàng",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-5">
      <div className="flex items-center gap-2">
        <Plus size={16} className="text-amber-300" />
        <h2 className="text-sm font-semibold text-white">
          Thêm khoản mua vàng
        </h2>
        <span className="ml-auto rounded-md border border-amber-300/25 bg-amber-300/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-amber-200">
          {goldCode}
        </span>
      </div>
      <p className="mt-1 text-xs text-white/40">
        Số lượng = số tiền / giá mua (1 lượng = 10 chỉ).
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
              placeholder="136.000.000"
              value={amountInput ? numberFormatter.format(Number(amountInput)) : ""}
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

        <div className="block">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
              Giá mua
            </span>
            <div className="flex items-center rounded-lg border border-white/10 bg-white/[0.02] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setPriceUnit("luong");
                  clearMessages();
                }}
                className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                  priceUnit === "luong"
                    ? "bg-amber-300/20 text-amber-200"
                    : "text-white/40 hover:text-white"
                }`}
              >
                ₫/lượng
              </button>
              <button
                type="button"
                onClick={() => {
                  setPriceUnit("chi");
                  clearMessages();
                }}
                className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                  priceUnit === "chi"
                    ? "bg-amber-300/20 text-amber-200"
                    : "text-white/40 hover:text-white"
                }`}
              >
                ₫/chỉ
              </button>
            </div>
          </div>
          <div className="relative mt-1.5">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              aria-label="Giá mua"
              placeholder="136.000.000"
              value={priceInput ? numberFormatter.format(Number(priceInput)) : ""}
              onChange={(event) => {
                setPriceInput(event.target.value.replace(/\D/g, ""));
                clearMessages();
              }}
              className="field pr-16"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-white/35">
              {priceUnit === "chi" ? "₫/chỉ" : "₫/lượng"}
            </span>
          </div>
        </div>

        <label className="block">
          <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
            Ghi chú (tuỳ chọn)
          </span>
          <input
            type="text"
            value={note}
            maxLength={200}
            placeholder="VD: mua tích luỹ tháng 12"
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
          <span className="text-white/40">Giá mua áp dụng</span>
          <span className="tabular-nums text-white/80">
            {pricePerLuong > 0
              ? `${formatVnd(pricePerLuong)}/lượng`
              : "—"}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-white/40" />
          <span className="text-[10px] tabular-nums text-white/30">
            {pricePerLuong > 0
              ? `= ${formatVnd(pricePerLuong / 10)}/chỉ`
              : ""}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <span className="text-white/40">Số lượng nhận</span>
          <span className="tabular-nums text-amber-200">
            {quantity > 0
              ? `${formatNumber(quantity, 4)} lượng (${formatNumber(quantity * 10, 2)} chỉ)`
              : "—"}
          </span>
        </div>
        {pricePoint && tradeDate && pricePoint.date !== tradeDate ? (
          <p className="mt-2 text-[11px] leading-relaxed text-amber-300/80">
            Ngày {formatDate(tradeDate)} không có giá, dùng giá bán ra ngày{" "}
            {formatDate(pricePoint.date)}.
          </p>
        ) : null}
        {!pricePoint && tradeDate ? (
          <p className="mt-2 text-[11px] leading-relaxed text-amber-300/80">
            Không có dữ liệu giá cho ngày này (API chỉ có 30 ngày gần nhất) —
            nhập giá mua thủ công.
          </p>
        ) : null}
      </div>

      {error ? <p className="mt-3 text-xs text-rose-300">{error}</p> : null}
      {success ? (
        <p className="mt-3 flex items-start gap-1.5 text-xs text-emerald-300">
          <CheckCircle2 size={14} className="mt-px shrink-0" />
          {success}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={!canSubmit}
        className="mt-4 w-full rounded-xl bg-amber-400 py-2.5 text-sm font-semibold text-[#1a1203] transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {saving
          ? "Đang lưu..."
          : enabled
            ? "Thêm khoản mua vàng"
            : "Cần cấu hình Supabase"}
      </button>
    </form>
  );
}
