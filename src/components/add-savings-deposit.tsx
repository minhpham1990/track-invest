"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import { formatDate, formatVnd } from "@/lib/format";
import {
  BANK_SUGGESTIONS,
  addMonthsIso,
  diffDays,
  todayIsoVn,
} from "@/lib/savings";
import type { NewSavingsDeposit } from "@/lib/types";

type AddSavingsDepositProps = {
  enabled: boolean;
  onAdd: (payload: NewSavingsDeposit) => Promise<void>;
};

const numberFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 0,
});

const TERM_CHIPS = [1, 3, 6, 12, 24];

export function AddSavingsDeposit({
  enabled,
  onAdd,
}: AddSavingsDepositProps) {
  const today = todayIsoVn();
  const [bankName, setBankName] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [rateInput, setRateInput] = useState("");
  const [termInput, setTermInput] = useState("6");
  const [startDate, setStartDate] = useState(today);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const amount = Number(amountInput);
  const rate = Number(rateInput.replace(",", "."));
  const termMonths = Number(termInput);
  const validRate = Number.isFinite(rate) && rate > 0 && rate <= 100;
  const validTerm =
    Number.isInteger(termMonths) && termMonths >= 1 && termMonths <= 600;
  const validStart = Boolean(startDate) && startDate <= today;

  const maturity = validTerm && validStart ? addMonthsIso(startDate, termMonths) : null;
  const termDays = maturity ? diffDays(startDate, maturity) : 0;
  const totalInterest =
    amount > 0 && validRate && termDays > 0
      ? (amount * (rate / 100) * termDays) / 365
      : 0;

  const canSubmit =
    enabled &&
    !saving &&
    bankName.trim().length > 0 &&
    amount > 0 &&
    validRate &&
    validTerm &&
    validStart;

  function clearMessages() {
    setError(null);
    setSuccess(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || !maturity) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    const bank = bankName.trim();

    try {
      await onAdd({
        bank_name: bank,
        principal: amount,
        interest_rate: rate,
        term_months: termMonths,
        start_date: startDate,
        note: note.trim() || null,
      });
      setAmountInput("");
      setNote("");
      setSuccess(
        `Đã thêm sổ ${bank} — ${formatVnd(amount)} kỳ hạn ${termMonths} tháng, đáo hạn ${formatDate(maturity)}.`,
      );
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Không lưu được sổ tiết kiệm",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-5">
      <div className="flex items-center gap-2">
        <Plus size={16} className="text-sky-300" />
        <h2 className="text-sm font-semibold text-white">
          Thêm sổ tiết kiệm
        </h2>
        <span className="ml-auto rounded-md border border-sky-400/25 bg-sky-400/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-sky-300">
          LÃI ĐƠN
        </span>
      </div>
      <p className="mt-1 text-xs text-white/40">
        Lãi = gốc × lãi suất/năm × số ngày gửi / 365, cộng dồn theo ngày.
      </p>

      <div className="mt-4 space-y-3.5">
        <label className="block">
          <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
            Ngân hàng
          </span>
          <input
            type="text"
            list="savings-bank-options"
            autoComplete="off"
            maxLength={100}
            placeholder="VD: Vietcombank"
            value={bankName}
            onChange={(event) => {
              setBankName(event.target.value);
              clearMessages();
            }}
            className="field mt-1.5"
          />
          <datalist id="savings-bank-options">
            {BANK_SUGGESTIONS.map((bank) => (
              <option key={bank} value={bank} />
            ))}
          </datalist>
        </label>

        <label className="block">
          <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
            Số tiền gửi
          </span>
          <div className="relative mt-1.5">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="300.000.000"
              value={
                amountInput ? numberFormatter.format(Number(amountInput)) : ""
              }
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

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
              Lãi suất
            </span>
            <div className="relative mt-1.5">
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="5,5"
                value={rateInput}
                onChange={(event) => {
                  setRateInput(event.target.value.replace(/[^\d.,]/g, ""));
                  clearMessages();
                }}
                className="field pr-14"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-white/35">
                %/năm
              </span>
            </div>
          </label>

          <label className="block">
            <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
              Kỳ hạn (tháng)
            </span>
            <input
              type="number"
              min={1}
              max={600}
              step={1}
              inputMode="numeric"
              value={termInput}
              onChange={(event) => {
                setTermInput(event.target.value);
                clearMessages();
              }}
              className="field mt-1.5"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TERM_CHIPS.map((term) => {
            const active = termMonths === term;
            return (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setTermInput(String(term));
                  clearMessages();
                }}
                className={`rounded-lg border px-2.5 py-1 text-[10px] font-medium transition ${
                  active
                    ? "border-sky-400/40 bg-sky-400/15 text-sky-200"
                    : "border-white/10 bg-white/[0.02] text-white/40 hover:border-white/20 hover:text-white"
                }`}
              >
                {term} tháng
              </button>
            );
          })}
        </div>

        <label className="block">
          <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
            Ngày gửi
          </span>
          <input
            type="date"
            value={startDate}
            max={today}
            onChange={(event) => {
              setStartDate(event.target.value);
              clearMessages();
            }}
            className="field mt-1.5"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
            Ghi chú (tuỳ chọn)
          </span>
          <input
            type="text"
            value={note}
            maxLength={200}
            placeholder="VD: tiết kiệm tích luỹ"
            onChange={(event) => {
              setNote(event.target.value);
              clearMessages();
            }}
            className="field mt-1.5"
          />
        </label>
      </div>

      <div className="mt-4 rounded-xl border border-white/8 bg-white/[0.02] p-3 text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="text-white/40">Ngày đáo hạn</span>
          <span className="tabular-nums text-sky-200">
            {maturity ? formatDate(maturity) : "—"}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <span className="text-white/40">Kỳ hạn</span>
          <span className="tabular-nums text-white/70">
            {termDays > 0 ? `${termDays} ngày` : "—"}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <span className="text-white/40">Lãi dự kiến khi đáo hạn</span>
          <span className="tabular-nums text-emerald-300">
            {totalInterest > 0 ? `+${formatVnd(totalInterest)}` : "—"}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <span className="text-white/40">Tổng nhận khi đáo hạn</span>
          <span className="tabular-nums text-white">
            {amount > 0 && totalInterest > 0
              ? formatVnd(amount + totalInterest)
              : "—"}
          </span>
        </div>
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
        className="mt-4 w-full rounded-xl bg-sky-400 py-2.5 text-sm font-semibold text-[#082f49] transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {saving
          ? "Đang lưu..."
          : enabled
            ? "Thêm sổ tiết kiệm"
            : "Cần cấu hình Supabase"}
      </button>
    </form>
  );
}
