"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, History, Trash2 } from "lucide-react";
import { formatDate, formatNumber, formatPercent, formatVnd } from "@/lib/format";
import type { Transaction } from "@/lib/types";

type TransactionListProps = {
  transactions: Transaction[];
  currentNav: number | null;
  loading: boolean;
  onDelete: (id: string) => void;
};

const PAGE_SIZES = [10, 20, 50];

function getPageItems(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  const sorted = [...pages]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);

  const items: (number | "ellipsis")[] = [];
  let previous = 0;

  for (const page of sorted) {
    if (previous !== 0 && page - previous > 1) items.push("ellipsis");
    items.push(page);
    previous = page;
  }

  return items;
}

export function TransactionList({
  transactions,
  currentNav,
  loading,
  onDelete,
}: TransactionListProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const previousCount = useRef(transactions.length);

  useEffect(() => {
    if (transactions.length > previousCount.current) setPage(1);
    previousCount.current = transactions.length;
  }, [transactions.length]);

  const totals = transactions.reduce(
    (acc, tx) => {
      acc.amount += Number(tx.amount);
      acc.units += Number(tx.units);
      return acc;
    },
    { amount: 0, units: 0 },
  );

  const currentValue = currentNav ? totals.units * currentNav : 0;
  const totalPnl = currentValue - totals.amount;
  const totalPnlPct =
    totals.amount > 0 ? (totalPnl / totals.amount) * 100 : 0;

  const totalPages = Math.max(1, Math.ceil(transactions.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const visibleTransactions = transactions.slice(start, start + pageSize);

  function changePage(next: number) {
    setPage(Math.min(Math.max(next, 1), totalPages));
  }

  return (
    <section className="card mt-6 p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History size={16} className="text-white/40" />
          <h2 className="text-sm font-semibold text-white">
            Lịch sử đầu tư
          </h2>
        </div>
        <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-white/50">
          {transactions.length} lần
        </span>
      </div>

      {loading ? (
        <p className="mt-6 text-center text-xs text-white/40">
          Đang tải giao dịch...
        </p>
      ) : transactions.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-1 py-8 text-center">
          <p className="text-sm text-white/50">Chưa có khoản đầu tư nào</p>
          <p className="text-xs text-white/35">
            Điền số tiền ở form bên trên để bắt đầu theo dõi.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/8 text-left text-[11px] uppercase tracking-wide text-white/35">
                  <th className="pb-2.5 pr-3 font-medium">Ngày</th>
                  <th className="pb-2.5 pr-3 font-medium">Số tiền</th>
                  <th className="pb-2.5 pr-3 font-medium">NAV</th>
                  <th className="pb-2.5 pr-3 font-medium">CCQ</th>
                  <th className="pb-2.5 pr-3 font-medium">Giá trị hiện tại</th>
                  <th className="pb-2.5 pr-3 font-medium">Lãi / Lỗ</th>
                  <th className="w-10 pb-2.5" />
                </tr>
              </thead>
              <tbody>
                {visibleTransactions.map((tx) => {
                  const value = currentNav
                    ? Number(tx.units) * currentNav
                    : Number(tx.amount);
                  const pnl = value - Number(tx.amount);
                  const pnlPct =
                    Number(tx.amount) > 0
                      ? (pnl / Number(tx.amount)) * 100
                      : 0;
                  const isProfit = pnl >= 0;

                  return (
                    <tr
                      key={tx.id}
                      className="border-b border-white/[0.05] align-top transition hover:bg-white/[0.02]"
                    >
                      <td className="py-3 pr-3">
                        <p className="tabular-nums text-white/80">
                          {formatDate(tx.trade_date)}
                        </p>
                        {tx.note ? (
                          <p className="mt-0.5 max-w-[160px] truncate text-[11px] text-white/35">
                            {tx.note}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3 pr-3 tabular-nums text-white">
                        {formatVnd(Number(tx.amount))}
                      </td>
                      <td className="py-3 pr-3 tabular-nums text-white/60">
                        {formatVnd(Number(tx.nav))}
                      </td>
                      <td className="py-3 pr-3 tabular-nums text-white/60">
                        {formatNumber(Number(tx.units), 4)}
                      </td>
                      <td className="py-3 pr-3 tabular-nums text-white/80">
                        {formatVnd(value)}
                      </td>
                      <td
                        className={`py-3 pr-3 tabular-nums ${
                          isProfit ? "text-emerald-300" : "text-rose-300"
                        }`}
                      >
                        <p>
                          {isProfit ? "+" : ""}
                          {formatVnd(pnl)}
                        </p>
                        <p className="text-[11px] opacity-80">
                          {formatPercent(pnlPct)}
                        </p>
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                "Xoá khoản đầu tư này? Hành động không thể hoàn tác.",
                              )
                            ) {
                              onDelete(tx.id);
                            }
                          }}
                          title="Xoá khoản đầu tư"
                          className="rounded-lg p-1.5 text-white/30 transition hover:bg-rose-500/10 hover:text-rose-300"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="text-[13px] font-medium">
                  <td className="pt-3 pr-3 text-white/40">Tổng</td>
                  <td className="pt-3 pr-3 tabular-nums text-white">
                    {formatVnd(totals.amount)}
                  </td>
                  <td className="pt-3 pr-3 text-white/25">—</td>
                  <td className="pt-3 pr-3 tabular-nums text-white/60">
                    {formatNumber(totals.units, 4)}
                  </td>
                  <td className="pt-3 pr-3 tabular-nums text-white">
                    {currentNav ? formatVnd(currentValue) : "—"}
                  </td>
                  <td
                    className={`pt-3 pr-3 tabular-nums ${
                      totalPnl >= 0 ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    {currentNav ? (
                      <>
                        <p>
                          {totalPnl >= 0 ? "+" : ""}
                          {formatVnd(totalPnl)}
                        </p>
                        <p className="text-[11px] opacity-80">
                          {formatPercent(totalPnlPct)}
                        </p>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-white/35">
              Hiển thị{" "}
              <span className="text-white/60">
                {start + 1}–{Math.min(start + pageSize, transactions.length)}
              </span>{" "}
              / {transactions.length} lô
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1.5 text-[11px] text-white/40">
                Mỗi trang
                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                  className="rounded-md border border-white/10 bg-[#0c1322] px-1.5 py-1 text-[11px] text-white/70 outline-none transition focus:border-emerald-400/50"
                >
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>

              <nav className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => changePage(currentPage - 1)}
                  disabled={currentPage === 1}
                  title="Trang trước"
                  className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-white/50 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                </button>

                {getPageItems(currentPage, totalPages).map((item, index) =>
                  item === "ellipsis" ? (
                    <span
                      key={`ellipsis-${index}`}
                      className="px-1 text-[11px] text-white/30"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => changePage(item)}
                      aria-current={item === currentPage ? "page" : undefined}
                      className={`grid h-7 min-w-7 place-items-center rounded-lg border px-1.5 text-[11px] tabular-nums transition ${
                        item === currentPage
                          ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-200"
                          : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/20 hover:text-white"
                      }`}
                    >
                      {item}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  onClick={() => changePage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  title="Trang sau"
                  className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-white/50 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronRight size={14} />
                </button>
              </nav>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
