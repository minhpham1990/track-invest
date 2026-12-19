"use client";

import { Trash2 } from "lucide-react";
import { formatDate, formatNumber, formatVnd } from "@/lib/format";
import {
  getAccruedInterest,
  getDepositStatus,
  getDepositValue,
  getMaturityDate,
} from "@/lib/savings";
import type { SavingsDeposit } from "@/lib/types";

type SavingsListProps = {
  deposits: SavingsDeposit[];
  nowMs: number;
  loading: boolean;
  onDelete: (id: string) => void;
};

export function SavingsList({
  deposits,
  nowMs,
  loading,
  onDelete,
}: SavingsListProps) {
  const rows = [...deposits]
    .sort((a, b) => {
      const byStart = b.start_date.localeCompare(a.start_date);
      if (byStart !== 0) return byStart;
      return (b.created_at ?? "").localeCompare(a.created_at ?? "");
    })
    .map((deposit) => ({
      deposit,
      principal: Number(deposit.principal),
      interest: getAccruedInterest(deposit, nowMs),
      value: getDepositValue(deposit, nowMs),
      maturity: getMaturityDate(deposit),
      status: getDepositStatus(deposit, nowMs),
    }));

  const totals = rows.reduce(
    (acc, row) => {
      acc.invested += row.principal;
      acc.interest += row.interest;
      acc.value += row.value;
      return acc;
    },
    { invested: 0, interest: 0, value: 0 },
  );

  return (
    <section className="card mt-6 p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Danh sách sổ tiết kiệm
          </h2>
          <p className="mt-0.5 text-xs text-white/40">
            Lãi đơn cộng dồn theo ngày gửi · cap tại kỳ hạn
          </p>
        </div>
        <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-white/50">
          {rows.length} sổ
        </span>
      </div>

      {loading ? (
        <p className="mt-6 text-center text-xs text-white/40">
          Đang tải sổ tiết kiệm...
        </p>
      ) : rows.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-1 py-8 text-center">
          <p className="text-sm text-white/50">Chưa có sổ tiết kiệm nào</p>
          <p className="text-xs text-white/35">
            Thêm sổ tiết kiệm đầu tiên để bắt đầu theo dõi.
          </p>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[1040px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/8 text-left text-[11px] uppercase tracking-wide text-white/35">
                <th className="pb-2.5 pr-3 font-medium">Ngân hàng</th>
                <th className="pb-2.5 pr-3 font-medium">Ngày gửi</th>
                <th className="pb-2.5 pr-3 font-medium">
                  Kỳ hạn / Đáo hạn
                </th>
                <th className="pb-2.5 pr-3 text-right font-medium">
                  Lãi suất
                </th>
                <th className="pb-2.5 pr-3 text-right font-medium">
                  Số tiền gửi
                </th>
                <th className="pb-2.5 pr-3 text-right font-medium">
                  Lãi tích luỹ
                </th>
                <th className="pb-2.5 pr-3 text-right font-medium">
                  Giá trị hiện tại
                </th>
                <th className="pb-2.5 pr-3 font-medium">Trạng thái</th>
                <th className="w-10 pb-2.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const { deposit, status } = row;
                return (
                  <tr
                    key={deposit.id}
                    className="border-b border-white/[0.05] align-top transition hover:bg-white/[0.02]"
                  >
                    <td className="py-3 pr-3">
                      <p className="font-medium text-white/85">
                        {deposit.bank_name}
                      </p>
                      {deposit.note ? (
                        <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-white/35">
                          {deposit.note}
                        </p>
                      ) : null}
                    </td>
                    <td className="py-3 pr-3 tabular-nums text-white/75">
                      {formatDate(deposit.start_date)}
                    </td>
                    <td className="py-3 pr-3">
                      <p className="tabular-nums text-white/75">
                        {deposit.term_months} tháng
                      </p>
                      <p className="text-[11px] tabular-nums text-white/35">
                        → {formatDate(row.maturity)}
                      </p>
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums text-white/60">
                      {formatNumber(Number(deposit.interest_rate), 1)}%/năm
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums text-white">
                      {formatVnd(row.principal)}
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums text-emerald-300">
                      +{formatVnd(row.interest)}
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums font-medium text-white">
                      {formatVnd(row.value)}
                    </td>
                    <td className="py-3 pr-3">
                      {status.kind === "matures_today" ? (
                        <span className="inline-block whitespace-nowrap rounded-md border border-amber-300/25 bg-amber-300/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                          Đáo hạn hôm nay
                        </span>
                      ) : status.kind === "matured" ? (
                        <span className="inline-block whitespace-nowrap rounded-md border border-white/12 bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-semibold text-white/55">
                          Đã đáo hạn
                        </span>
                      ) : (
                        <span className="inline-block whitespace-nowrap rounded-md border border-sky-400/25 bg-sky-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                          Đang gửi · còn {status.remainingDays} ngày
                        </span>
                      )}
                    </td>
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              "Xoá sổ tiết kiệm này? Hành động không thể hoàn tác.",
                            )
                          ) {
                            onDelete(deposit.id);
                          }
                        }}
                        title="Xoá sổ tiết kiệm"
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
                <td className="pt-3 pr-3 text-white/40">Tổng cộng</td>
                <td className="pt-3 pr-3" />
                <td className="pt-3 pr-3" />
                <td className="pt-3 pr-3" />
                <td className="pt-3 pr-3 text-right tabular-nums text-white">
                  {formatVnd(totals.invested)}
                </td>
                <td className="pt-3 pr-3 text-right tabular-nums text-emerald-300">
                  +{formatVnd(totals.interest)}
                </td>
                <td className="pt-3 pr-3 text-right tabular-nums text-white">
                  {formatVnd(totals.value)}
                </td>
                <td className="pt-3 pr-3" />
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
