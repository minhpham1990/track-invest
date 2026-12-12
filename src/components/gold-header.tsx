"use client";

import { RefreshCw } from "lucide-react";
import { formatDate, formatVnd } from "@/lib/format";
import type { GoldOption } from "@/lib/gold-options";

type GoldHeaderProps = {
  options: GoldOption[];
  selectedGold: string;
  goldName: string | null;
  currentBuy: number | null;
  currentSell: number | null;
  currentDate: string | null;
  loading: boolean;
  refreshing: boolean;
  onSelectGold: (code: string) => void;
  onRefresh: () => void;
};

export function GoldHeader({
  options,
  selectedGold,
  goldName,
  currentBuy,
  currentSell,
  currentDate,
  loading,
  refreshing,
  onSelectGold,
  onRefresh,
}: GoldHeaderProps) {
  return (
    <>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-white/35">
            Chọn loại vàng
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {options.map((option) => {
              const active = option.code === selectedGold;
              return (
                <button
                  key={option.code}
                  type="button"
                  onClick={() => onSelectGold(option.code)}
                  disabled={active}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold tracking-wide transition ${
                    active
                      ? "border-amber-300/40 bg-amber-300/15 text-amber-200"
                      : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/20 hover:text-white"
                  }`}
                >
                  {option.code}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white/70 transition hover:border-white/20 hover:bg-white/[0.07] hover:text-white disabled:opacity-50"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          Làm mới giá
        </button>
      </div>

      <section className="card mt-4 flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="rounded-md border border-amber-300/25 bg-amber-300/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-amber-200">
              {selectedGold}
            </span>
            <span className="max-w-[460px] truncate text-sm text-white/60">
              {goldName ?? "Đang tải giá vàng..."}
            </span>
          </div>
          <p className="mt-2 text-xs text-white/40">
            Cập nhật:{" "}
            <span className="text-white/60">
              {currentDate
                ? formatDate(currentDate)
                : loading
                  ? "đang tải..."
                  : "—"}
            </span>
          </p>
          <p className="mt-1 text-[11px] text-white/30">
            Giá theo lượng · 1 lượng = 10 chỉ
          </p>
        </div>

        <div className="flex gap-6 text-right">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-white/40">
              Mua vào
            </p>
            <p className="text-lg font-semibold tabular-nums text-white sm:text-xl">
              {currentBuy ? formatVnd(currentBuy) : "—"}
            </p>
            <p className="text-[10px] tabular-nums text-white/30">
              {currentBuy ? `${formatVnd(currentBuy / 10)}/chỉ` : ""}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-white/40">
              Bán ra
            </p>
            <p className="text-lg font-semibold tabular-nums text-amber-200 sm:text-xl">
              {currentSell ? formatVnd(currentSell) : "—"}
            </p>
            <p className="text-[10px] tabular-nums text-white/30">
              {currentSell ? `${formatVnd(currentSell / 10)}/chỉ` : ""}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
