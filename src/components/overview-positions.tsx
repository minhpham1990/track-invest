"use client";

import { formatNumber, formatPercent, formatVnd } from "@/lib/format";

export type OverviewPositionRow = {
  key: string;
  type: "fund" | "gold" | "savings";
  code: string;
  detail: string;
  quantity: string;
  amount: number;
  value: number;
  pnl: number;
  pnlPct: number;
  share: number;
};

type OverviewPositionsProps = {
  rows: OverviewPositionRow[];
  loading: boolean;
};

export function OverviewPositions({ rows, loading }: OverviewPositionsProps) {
  const totals = rows.reduce(
    (acc, row) => {
      acc.amount += row.amount;
      acc.value += row.value;
      acc.pnl += row.pnl;
      return acc;
    },
    { amount: 0, value: 0, pnl: 0 },
  );
  const totalPct = totals.amount > 0 ? (totals.pnl / totals.amount) * 100 : 0;

  return (
    <section className="card mt-6 p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Danh mục chi tiết
          </h2>
          <p className="mt-0.5 text-xs text-white/40">
            Quỹ theo NAV gần nhất · Vàng theo giá mua vào · Tiết kiệm theo lãi
            cộng dồn
          </p>
        </div>
        <span className="rounded-md border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[11px] text-emerald-300">
          {rows.length} vị thế
        </span>
      </div>

      {loading ? (
        <p className="mt-6 text-center text-xs text-white/40">
          Đang tải danh mục...
        </p>
      ) : rows.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-1 py-8 text-center">
          <p className="text-sm text-white/50">Chưa có vị thế nào</p>
          <p className="text-xs text-white/35">
            Thêm khoản đầu tư quỹ, vàng hoặc sổ tiết kiệm để xem tổng quan.
          </p>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/8 text-left text-[11px] uppercase tracking-wide text-white/35">
                <th className="pb-2.5 pr-3 font-medium">Tài sản</th>
                <th className="pb-2.5 pr-3 text-right font-medium">Số lượng</th>
                <th className="pb-2.5 pr-3 text-right font-medium">Vốn</th>
                <th className="pb-2.5 pr-3 text-right font-medium">Giá trị</th>
                <th className="pb-2.5 pr-3 text-right font-medium">Lãi / Lỗ</th>
                <th className="w-[130px] pb-2.5 pl-3 font-medium">Tỷ trọng</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const isProfit = row.pnl >= 0;
                const isFund = row.type === "fund";
                const isGold = row.type === "gold";

                return (
                  <tr
                    key={row.key}
                    className="border-b border-white/[0.05] align-top transition hover:bg-white/[0.02]"
                  >
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex rounded-md border px-1.5 py-0.5 text-[9px] font-semibold tracking-wide ${
                            isFund
                              ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
                              : isGold
                                ? "border-amber-300/25 bg-amber-300/10 text-amber-200"
                                : "border-sky-400/25 bg-sky-400/10 text-sky-300"
                          }`}
                        >
                          {isFund ? "QUỸ" : isGold ? "VÀNG" : "TIẾT KIỆM"}
                        </span>
                        <span className="font-medium text-white/85">
                          {row.code}
                        </span>
                      </div>
                      <p className="mt-0.5 max-w-[300px] truncate text-[11px] text-white/35">
                        {row.detail}
                      </p>
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums text-white/60">
                      {row.quantity}
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums text-white/70">
                      {formatVnd(row.amount)}
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums text-white">
                      {formatVnd(row.value)}
                    </td>
                    <td
                      className={`py-3 pr-3 text-right tabular-nums ${
                        isProfit ? "text-emerald-300" : "text-rose-300"
                      }`}
                    >
                      <p>
                        {isProfit ? "+" : ""}
                        {formatVnd(row.pnl)}
                      </p>
                      <p className="text-[11px] opacity-80">
                        {formatPercent(row.pnlPct)}
                      </p>
                    </td>
                    <td className="py-3 pl-3">
                      <p className="tabular-nums text-white/70">
                        {formatNumber(row.share, 1)}%
                      </p>
                      <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className={`h-full rounded-full ${
                            isFund
                              ? "bg-emerald-400"
                              : isGold
                                ? "bg-amber-300"
                                : "bg-sky-400"
                          }`}
                          style={{ width: `${Math.min(row.share, 100)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="text-[13px] font-medium">
                <td className="pt-3 pr-3 text-white/40">Tổng cộng</td>
                <td className="pt-3 pr-3" />
                <td className="pt-3 pr-3 text-right tabular-nums text-white">
                  {formatVnd(totals.amount)}
                </td>
                <td className="pt-3 pr-3 text-right tabular-nums text-white">
                  {formatVnd(totals.value)}
                </td>
                <td
                  className={`pt-3 pr-3 text-right tabular-nums ${
                    totals.pnl >= 0 ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  <p>
                    {totals.pnl >= 0 ? "+" : ""}
                    {formatVnd(totals.pnl)}
                  </p>
                  <p className="text-[11px] opacity-80">
                    {formatPercent(totalPct)}
                  </p>
                </td>
                <td className="pt-3 pl-3 text-white/70">100%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
