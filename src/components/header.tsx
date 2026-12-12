"use client";

import { LineChart, RefreshCw } from "lucide-react";
import { formatDate, formatVnd } from "@/lib/format";
import type { FundOption } from "@/lib/funds";
import type { NavPoint } from "@/lib/types";

type HeaderProps = {
  funds: FundOption[];
  selectedFund: string;
  fundName: string | null;
  nav: NavPoint | null;
  loading: boolean;
  refreshing: boolean;
  onSelectFund: (code: string) => void;
  onRefresh: () => void;
};

export function Header({
  funds,
  selectedFund,
  fundName,
  nav,
  loading,
  refreshing,
  onSelectFund,
  onRefresh,
}: HeaderProps) {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
            <LineChart size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">
              FundTrack
            </p>
            <h1 className="text-lg font-semibold text-white">
              Theo dõi đầu tư chứng chỉ quỹ
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white/70 transition hover:border-white/20 hover:bg-white/[0.07] hover:text-white disabled:opacity-50"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          Làm mới NAV
        </button>
      </header>

      <div className="mt-6">
        <p className="text-[11px] font-medium uppercase tracking-wide text-white/35">
          Chọn quỹ
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {funds.map((fund) => {
            const active = fund.code === selectedFund;
            return (
              <button
                key={fund.code}
                type="button"
                onClick={() => onSelectFund(fund.code)}
                disabled={active}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold tracking-wide transition ${
                  active
                    ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-200"
                    : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/20 hover:text-white"
                }`}
              >
                {fund.code}
              </button>
            );
          })}
        </div>
      </div>

      <section className="card mt-4 flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="rounded-md border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-300">
              {selectedFund}
            </span>
            <span className="max-w-[460px] truncate text-sm text-white/60">
              {fundName ?? "Đang tải thông tin quỹ..."}
            </span>
          </div>
          <p className="mt-2 text-xs text-white/40">
            NAV gần nhất:{" "}
            <span className="text-white/60">
              {nav ? formatDate(nav.date) : loading ? "đang tải..." : "—"}
            </span>
          </p>
        </div>

        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wide text-white/40">
            NAV / CCQ
          </p>
          <p className="text-2xl font-semibold tabular-nums text-white sm:text-3xl">
            {nav ? formatVnd(nav.nav) : "—"}
          </p>
        </div>
      </section>
    </>
  );
}
