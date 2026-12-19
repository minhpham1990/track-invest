import { createClient } from "@supabase/supabase-js";
import { getFundNav } from "./fmarket";
import { FUND_OPTIONS } from "./funds";
import { getGoldPrices } from "./gold";
import { GOLD_OPTIONS } from "./gold-options";
import { formatPercent, formatVnd } from "./format";
import { getAccruedInterest } from "./savings";
import { getAdminSupabase } from "./supabase-server";

type FundTransactionRow = {
  fund_code: string;
  trade_date: string;
  amount: number;
  units: number;
};

type GoldTransactionRow = {
  gold_code: string;
  trade_date: string;
  amount: number;
  quantity: number;
};

type SavingsDepositRow = {
  bank_name: string;
  principal: number;
  interest_rate: number;
  term_months: number;
  start_date: string;
};

type ReportAsset = {
  code: string;
  name: string;
  type: "fund" | "gold" | "savings";
  value: number;
  invested: number;
  pnl: number;
  delta: number;
  previousValue: number;
};

export type DailyReport = {
  dateLabel: string;
  totalValue: number;
  totalInvested: number;
  totalPnl: number;
  totalPnlPct: number;
  dailyDelta: number;
  dailyPct: number;
  fundValue: number;
  fundDelta: number;
  goldValue: number;
  goldDelta: number;
  savingsValue: number;
  savingsDelta: number;
  assets: ReportAsset[];
  failures: string[];
  message: string;
};

async function getReportClient() {
  const admin = getAdminSupabase();
  if (admin) return admin;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const email = process.env.SUPABASE_AUTH_EMAIL;
  const password = process.env.SUPABASE_AUTH_PASSWORD;

  if (!url || !anonKey) {
    throw new Error("Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc ANON_KEY");
  }

  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (!email || !password) {
    throw new Error(
      "Thiếu SUPABASE_SERVICE_ROLE_KEY (hoặc SUPABASE_AUTH_EMAIL/PASSWORD)",
    );
  }

  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) {
    throw new Error(`Đăng nhập Supabase thất bại: ${error.message}`);
  }

  return client;
}

function signedMoney(value: number): string {
  return `${value > 0 ? "+" : ""}${formatVnd(value)}`;
}

function sumAssets(assets: ReportAsset[], type: ReportAsset["type"]) {
  return assets
    .filter((asset) => asset.type === type)
    .reduce(
      (acc, asset) => {
        acc.value += asset.value;
        acc.invested += asset.invested;
        acc.delta += asset.delta;
        return acc;
      },
      { value: 0, invested: 0, delta: 0 },
    );
}

export async function buildDailyReport(): Promise<DailyReport> {
  const db = await getReportClient();

  const [
    fundTxResult,
    goldTxResult,
    savingsTxResult,
    fundPriceResults,
    goldPriceResults,
  ] = await Promise.all([
    db
      .from("transactions")
      .select("fund_code, trade_date, amount, units"),
    db
      .from("gold_transactions")
      .select("gold_code, trade_date, amount, quantity"),
    db
      .from("savings_deposits")
      .select("bank_name, principal, interest_rate, term_months, start_date"),
    Promise.allSettled(
      FUND_OPTIONS.map((fund) => getFundNav(fund.code)),
    ),
    Promise.allSettled(
      GOLD_OPTIONS.map((option) => getGoldPrices(option.code)),
    ),
  ]);

  if (fundTxResult.error) {
    throw new Error(
      `Không đọc được bảng transactions: ${fundTxResult.error.message}`,
    );
  }
  if (goldTxResult.error) {
    throw new Error(
      `Không đọc được bảng gold_transactions: ${goldTxResult.error.message}`,
    );
  }
  if (savingsTxResult.error) {
    throw new Error(
      `Không đọc được bảng savings_deposits: ${savingsTxResult.error.message}`,
    );
  }

  const fundTransactions = (fundTxResult.data ?? []).map((row) => ({
    fund_code: row.fund_code as string,
    trade_date: row.trade_date as string,
    amount: Number(row.amount),
    units: Number(row.units),
  })) as FundTransactionRow[];

  const goldTransactions = (goldTxResult.data ?? []).map((row) => ({
    gold_code: row.gold_code as string,
    trade_date: row.trade_date as string,
    amount: Number(row.amount),
    quantity: Number(row.quantity),
  })) as GoldTransactionRow[];

  const savingsDeposits = (savingsTxResult.data ?? []).map((row) => ({
    bank_name: row.bank_name as string,
    principal: Number(row.principal),
    interest_rate: Number(row.interest_rate),
    term_months: Number(row.term_months),
    start_date: row.start_date as string,
  })) as SavingsDepositRow[];

  const assets: ReportAsset[] = [];
  const failures: string[] = [];

  fundPriceResults.forEach((result, index) => {
    const option = FUND_OPTIONS[index];

    if (result.status === "rejected") {
      failures.push(option.code);
      return;
    }

    const navData = result.value;
    const transactions = fundTransactions.filter(
      (tx) => tx.fund_code === option.code,
    );
    if (transactions.length === 0 || navData.history.length === 0) return;

    const last = navData.history[navData.history.length - 1];
    const previous =
      navData.history.length > 1
        ? navData.history[navData.history.length - 2]
        : null;

    const units = transactions.reduce((sum, tx) => sum + tx.units, 0);
    const invested = transactions.reduce((sum, tx) => sum + tx.amount, 0);
    const value = units * last.nav;
    const unitsAtPrevious = previous
      ? transactions
          .filter((tx) => tx.trade_date <= previous.date)
          .reduce((sum, tx) => sum + tx.units, 0)
      : 0;

    assets.push({
      code: option.code,
      name: navData.name,
      type: "fund",
      value,
      invested,
      pnl: value - invested,
      delta: previous ? unitsAtPrevious * (last.nav - previous.nav) : 0,
      previousValue: previous ? unitsAtPrevious * previous.nav : 0,
    });
  });

  goldPriceResults.forEach((result, index) => {
    const option = GOLD_OPTIONS[index];

    if (result.status === "rejected") {
      failures.push(option.code);
      return;
    }

    const data = result.value;
    const transactions = goldTransactions.filter(
      (tx) => tx.gold_code === option.code,
    );
    if (transactions.length === 0 || data.history.length === 0) return;

    const last = data.history[data.history.length - 1];
    const previous =
      data.history.length > 1 ? data.history[data.history.length - 2] : null;

    const quantity = transactions.reduce(
      (sum, tx) => sum + tx.quantity,
      0,
    );
    const invested = transactions.reduce((sum, tx) => sum + tx.amount, 0);
    const value = quantity * last.buy;
    const quantityAtPrevious = previous
      ? transactions
          .filter((tx) => tx.trade_date <= previous.date)
          .reduce((sum, tx) => sum + tx.quantity, 0)
      : 0;

    assets.push({
      code: option.code,
      name: data.name,
      type: "gold",
      value,
      invested,
      pnl: value - invested,
      delta: previous ? quantityAtPrevious * (last.buy - previous.buy) : 0,
      previousValue: previous ? quantityAtPrevious * previous.buy : 0,
    });
  });

  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  savingsDeposits.forEach((deposit) => {
    const principal = Number(deposit.principal);
    const interest = getAccruedInterest(deposit, now);
    const previousInterest = getAccruedInterest(deposit, oneDayAgo);
    const delta = interest - previousInterest;
    const value = principal + interest;

    assets.push({
      code: deposit.bank_name,
      name: `Sổ tiết kiệm ${deposit.bank_name}`,
      type: "savings",
      value,
      invested: principal,
      pnl: interest,
      delta,
      previousValue: value - delta,
    });
  });

  const fundTotals = sumAssets(assets, "fund");
  const goldTotals = sumAssets(assets, "gold");
  const savingsTotals = sumAssets(assets, "savings");

  const totalValue =
    fundTotals.value + goldTotals.value + savingsTotals.value;
  const totalInvested =
    fundTotals.invested + goldTotals.invested + savingsTotals.invested;
  const totalPnl = totalValue - totalInvested;
  const totalPnlPct =
    totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;
  const dailyDelta =
    fundTotals.delta + goldTotals.delta + savingsTotals.delta;
  const previousValue = assets.reduce(
    (sum, asset) => sum + asset.previousValue,
    0,
  );
  const dailyPct = previousValue > 0 ? (dailyDelta / previousValue) * 100 : 0;

  const dateLabel = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date());

  const messageLines = [
    `<b>FundTrack · ${dateLabel}</b>`,
    `Tổng tài sản: <b>${formatVnd(totalValue)}</b>`,
    `Biến động phiên trước: <b>${signedMoney(dailyDelta)} (${formatPercent(dailyPct)})</b>`,
    `Tổng lãi/lỗ: <b>${signedMoney(totalPnl)} (${formatPercent(totalPnlPct)})</b>`,
    `Vốn đầu tư: ${formatVnd(totalInvested)}`,
  ];

  if (savingsDeposits.length > 0) {
    messageLines.push(
      `Quỹ ${formatVnd(fundTotals.value)} · Vàng ${formatVnd(goldTotals.value)} · Tiết kiệm ${formatVnd(savingsTotals.value)}`,
    );
  }

  const message = messageLines.join("\n");

  return {
    dateLabel,
    totalValue,
    totalInvested,
    totalPnl,
    totalPnlPct,
    dailyDelta,
    dailyPct,
    fundValue: fundTotals.value,
    fundDelta: fundTotals.delta,
    goldValue: goldTotals.value,
    goldDelta: goldTotals.delta,
    savingsValue: savingsTotals.value,
    savingsDelta: savingsTotals.delta,
    assets,
    failures,
    message,
  };
}
