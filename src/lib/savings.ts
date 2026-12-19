import type {
  PortfolioSeriesPoint,
  PortfolioSummary,
  SavingsDeposit,
} from "./types";

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const BANK_SUGGESTIONS: string[] = [
  "Vietcombank",
  "Techcombank",
  "MB Bank",
  "BIDV",
  "VietinBank",
  "Agribank",
  "ACB",
  "VPBank",
  "TPBank",
  "Sacombank",
  "SHB",
  "HDBank",
  "SeABank",
  "MSB",
  "Eximbank",
];

type DepositFields = Pick<
  SavingsDeposit,
  "start_date" | "term_months" | "principal" | "interest_rate"
>;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function isoUtcMs(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function addDaysIso(iso: string, days: number): string {
  return new Date(isoUtcMs(iso) + days * DAY_MS).toISOString().slice(0, 10);
}

export function todayIsoVn(at: Date | number = Date.now()): string {
  const ms = typeof at === "number" ? at : at.getTime();
  return new Date(ms + VN_OFFSET_MS).toISOString().slice(0, 10);
}

export function diffDays(fromIso: string, toIso: string): number {
  return Math.round((isoUtcMs(toIso) - isoUtcMs(fromIso)) / DAY_MS);
}

export function addMonthsIso(startIso: string, months: number): string {
  const [year, month, day] = startIso.split("-").map(Number);
  const total = month - 1 + months;
  const targetYear = year + Math.floor(total / 12);
  const targetMonth = ((total % 12) + 12) % 12;
  const lastDay = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0),
  ).getUTCDate();
  return `${targetYear}-${pad2(targetMonth + 1)}-${pad2(Math.min(day, lastDay))}`;
}

export function getMaturityDate(
  deposit: Pick<SavingsDeposit, "start_date" | "term_months">,
): string {
  return addMonthsIso(deposit.start_date, Number(deposit.term_months));
}

export function getTermDays(
  deposit: Pick<SavingsDeposit, "start_date" | "term_months">,
): number {
  return diffDays(deposit.start_date, getMaturityDate(deposit));
}

function accruedInterestOnDate(deposit: DepositFields, dateIso: string): number {
  const termDays = getTermDays(deposit);
  const elapsedDays = Math.min(
    Math.max(diffDays(deposit.start_date, dateIso), 0),
    termDays,
  );
  return (
    Number(deposit.principal) *
    (Number(deposit.interest_rate) / 100) *
    elapsedDays /
    365
  );
}

export function getAccruedInterest(
  deposit: DepositFields,
  at: Date | number = Date.now(),
): number {
  return accruedInterestOnDate(deposit, todayIsoVn(at));
}

export function getDepositValue(
  deposit: DepositFields,
  at: Date | number = Date.now(),
): number {
  return Number(deposit.principal) + getAccruedInterest(deposit, at);
}

export type SavingsStatus = {
  kind: "active" | "matures_today" | "matured";
  remainingDays: number;
};

export function getDepositStatus(
  deposit: Pick<SavingsDeposit, "start_date" | "term_months">,
  at: Date | number = Date.now(),
): SavingsStatus {
  const maturity = getMaturityDate(deposit);
  const today = todayIsoVn(at);

  if (today === maturity) {
    return { kind: "matures_today", remainingDays: 0 };
  }
  if (today > maturity) {
    return { kind: "matured", remainingDays: 0 };
  }
  return { kind: "active", remainingDays: diffDays(today, maturity) };
}

export function summarizeSavings(
  deposits: DepositFields[],
  at: Date | number = Date.now(),
): PortfolioSummary {
  const dateIso = todayIsoVn(at);
  let totalInvested = 0;
  let currentValue = 0;

  for (const deposit of deposits) {
    const principal = Number(deposit.principal);
    totalInvested += principal;
    currentValue += principal + accruedInterestOnDate(deposit, dateIso);
  }

  const pnl = currentValue - totalInvested;

  return {
    totalInvested,
    totalUnits: deposits.length,
    currentValue,
    pnl,
    pnlPct: totalInvested > 0 ? (pnl / totalInvested) * 100 : 0,
  };
}

export function buildSavingsSeries(
  deposits: DepositFields[],
  at: Date | number = Date.now(),
): PortfolioSeriesPoint[] {
  if (deposits.length === 0) return [];

  const firstDate = deposits
    .map((deposit) => deposit.start_date)
    .sort()[0];
  const today = todayIsoVn(at);

  if (firstDate > today) return [];

  const sorted = [...deposits].sort((a, b) =>
    a.start_date.localeCompare(b.start_date),
  );
  const totalDays = diffDays(firstDate, today);
  const step = totalDays > 365 ? 7 : 1;
  const dates: string[] = [];

  for (let index = 0; index <= totalDays; index += step) {
    dates.push(addDaysIso(firstDate, index));
  }
  if (dates[dates.length - 1] !== today) dates.push(today);

  return dates.map((date) => {
    let invested = 0;
    let value = 0;

    for (const deposit of sorted) {
      if (deposit.start_date > date) continue;
      const principal = Number(deposit.principal);
      invested += principal;
      value += principal + accruedInterestOnDate(deposit, date);
    }

    return { date, invested, value, nav: 0 };
  });
}
