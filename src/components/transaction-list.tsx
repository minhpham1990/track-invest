"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, History, Trash2 } from "lucide-react";
import { formatDate, formatNumber, formatPercent, formatVnd } from "@/lib/format";
import type { LedgerRow } from "@/lib/types";

type TransactionListProps = {
  rows: LedgerRow[];
  loading: boolean;
  priced?: boolean;
  onDelete: (id: string) => void;
  priceLabel?: string;
  quantityLabel?: string;
  emptyHint?: string;
  itemLabel?: string;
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
  rows,
  loading,
  priced = true,
  onDelete,
  priceLabel = "NAV",
  quantityLabel = "CCQ",
  emptyHint = "Điền số tiền ở form bên trên để bắt đầu theo dõi.",
  itemLabel = "lô",
}: TransactionListProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const previousCount = useRef(rows.length);

  useEffect(() => {
    if (rows.length > previousCount.current) setPage(1);
    previousCount.current = rows.length;
  }, [rows.length]);

  const totals = rows.reduce(
    (acc, row) => {
      acc.amount += row.amount;
      acc.quantity += row.quantity;
      acc.value += row.value;
      return acc;
    },
    { amount: 0, quantity: 0, value: 0 },
  );

  const totalPnl = totals.value - totals.amount;
  const totalPnlPct = totals.amount > 0 ? (totalPnl / totals.amount) * 100 : 0;

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const visibleRows = rows.slice(start, start + pageSize);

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
          {rows.length} lần
        </span>
      </div>

      {loading ? (
        <p className="mt-6 text-center text-xs text-white/40">
          Đang tải giao dịch...
        </p>
      ) : rows.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-1 py-8 text-center">
          <p className="text-sm text-white/50">Chưa có khoản đầu tư nào</p>
          <p className="text-xs text-white/35">{emptyHint}</p>
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/8 text-left text-[11px] uppercase tracking-wide text-white/35">
                  <th className="pb-2.5 pr-3 font-medium">Ngày</th>
                  <th className="pb-2.5 pr-3 font-medium">Số tiền</th>
                  <th className="pb-2.5 pr-3 font-medium">{priceLabel}</th>
                  <th className="pb-2.5 pr-3 font-medium">{quantityLabel}</th>
                  <th className="pb-2.5 pr-3 font-medium">Giá trị hiện tại</th>
                  <th className="pb-2.5 pr-3 font-medium">Lãi / Lỗ</th>
                  <th className="w-10 pb-2.5" />
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => {
                  const isProfit = row.pnl >= 0;

                  return (
                    <tr
                      key={row.id}
                      className="border-b border-white/[0.05] align-top transition hover:bg-white/[0.02]"
                    >
                      <td className="py-3 pr-3">
                        <p className="tabular-nums text-white/80">
                          {formatDate(row.trade_date)}
                        </p>
                        {row.note ? (
                          <p className="mt-0.5 max-w-[160px] truncate text-[11px] text-white/35">
                            {row.note}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3 pr-3 tabular-nums text-white">
                        {formatVnd(row.amount)}
                      </td>
                      <td className="py-3 pr-3 tabular-nums text-white/60">
                        {formatVnd(row.price)}
                      </td>
                      <td className="py-3 pr-3 tabular-nums text-white/60">
                        <p>{formatNumber(row.quantity, 4)}</p>
                        {row.secondaryQuantity ? (
                          <p className="text-[11px] text-white/35">
                            {row.secondaryQuantity}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3 pr-3 tabular-nums text-white/80">
                        {priced ? formatVnd(row.value) : "—"}
                      </td>
                      <td
                        className={`py-3 pr-3 tabular-nums ${
                          !priced
                            ? "text-white/30"
                            : isProfit
                              ? "text-emerald-300"
                              : "text-rose-300"
                        }`}
                      >
                        {priced ? (
                          <>
                            <p>
                              {isProfit ? "+" : ""}
                              {formatVnd(row.pnl)}
                            </p>
                            <p className="text-[11px] opacity-80">
                              {formatPercent(row.pnlPct)}
                            </p>
                          </>
                        ) : (
                          "—"
                        )}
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
                              onDelete(row.id);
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
                    {formatNumber(totals.quantity, 4)}
                  </td>
                  <td className="pt-3 pr-3 tabular-nums text-white">
                    {priced ? formatVnd(totals.value) : "—"}
                  </td>
                  <td
                    className={`pt-3 pr-3 tabular-nums ${
                      !priced
                        ? "text-white/30"
                        : totalPnl >= 0
                          ? "text-emerald-300"
                          : "text-rose-300"
                    }`}
                  >
                    {priced ? (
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
                {start + 1}–{Math.min(start + pageSize, rows.length)}
              </span>{" "}
              / {rows.length} {itemLabel}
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
