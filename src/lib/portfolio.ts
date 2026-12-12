import type {
  NavPoint,
  PortfolioSeriesPoint,
  PortfolioSummary,
  Transaction,
} from "./types";

export function findNavOnOrBefore(
  history: NavPoint[],
  date: string,
): NavPoint | null {
  let low = 0;
  let high = history.length - 1;
  let found: NavPoint | null = null;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (history[mid].date <= date) {
      found = history[mid];
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return found;
}

export function summarize(
  transactions: Transaction[],
  currentNav: number,
): PortfolioSummary {
  const totalInvested = transactions.reduce(
    (sum, tx) => sum + Number(tx.amount),
    0,
  );
  const totalUnits = transactions.reduce(
    (sum, tx) => sum + Number(tx.units),
    0,
  );
  const currentValue = totalUnits * currentNav;
  const pnl = currentValue - totalInvested;

  return {
    totalInvested,
    totalUnits,
    currentValue,
    pnl,
    pnlPct: totalInvested > 0 ? (pnl / totalInvested) * 100 : 0,
  };
}

export function buildPortfolioSeries(
  transactions: Transaction[],
  history: NavPoint[],
): PortfolioSeriesPoint[] {
  if (transactions.length === 0 || history.length === 0) return [];

  const sortedTxs = [...transactions].sort((a, b) =>
    a.trade_date.localeCompare(b.trade_date),
  );
  const firstDate = sortedTxs[0].trade_date;

  let cursor = 0;
  let invested = 0;
  let units = 0;
  const series: PortfolioSeriesPoint[] = [];

  for (const point of history) {
    if (point.date < firstDate) continue;

    while (
      cursor < sortedTxs.length &&
      sortedTxs[cursor].trade_date <= point.date
    ) {
      invested += Number(sortedTxs[cursor].amount);
      units += Number(sortedTxs[cursor].units);
      cursor += 1;
    }

    if (cursor === 0) continue;

    series.push({
      date: point.date,
      invested,
      value: units * point.nav,
      nav: point.nav,
    });
  }

  return series;
}
