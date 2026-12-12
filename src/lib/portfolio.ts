import type {
  CodedPosition,
  NavPoint,
  PortfolioSeriesPoint,
  PortfolioSummary,
  PositionInput,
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

export function summarizePositions(
  positions: PositionInput[],
  currentPrice: number,
): PortfolioSummary {
  const totalInvested = positions.reduce(
    (sum, position) => sum + position.amount,
    0,
  );
  const totalUnits = positions.reduce(
    (sum, position) => sum + position.units,
    0,
  );
  const currentValue = totalUnits * currentPrice;
  const pnl = currentValue - totalInvested;

  return {
    totalInvested,
    totalUnits,
    currentValue,
    pnl,
    pnlPct: totalInvested > 0 ? (pnl / totalInvested) * 100 : 0,
  };
}

export function buildPositionSeries(
  positions: PositionInput[],
  history: NavPoint[],
): PortfolioSeriesPoint[] {
  if (positions.length === 0 || history.length === 0) return [];

  const sorted = [...positions].sort((a, b) =>
    a.trade_date.localeCompare(b.trade_date),
  );
  const firstDate = sorted[0].trade_date;

  let cursor = 0;
  let invested = 0;
  let units = 0;
  const series: PortfolioSeriesPoint[] = [];

  for (const point of history) {
    if (point.date < firstDate) continue;

    while (cursor < sorted.length && sorted[cursor].trade_date <= point.date) {
      invested += sorted[cursor].amount;
      units += sorted[cursor].units;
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

export function buildCodedSeries(
  positions: CodedPosition[],
  histories: Record<string, NavPoint[]>,
): PortfolioSeriesPoint[] {
  if (positions.length === 0) return [];

  const sorted = [...positions].sort((a, b) =>
    a.trade_date.localeCompare(b.trade_date),
  );
  const firstDate = sorted[0].trade_date;

  const dates = new Set<string>();
  for (const history of Object.values(histories)) {
    for (const point of history) {
      if (point.date >= firstDate) dates.add(point.date);
    }
  }

  const sortedDates = [...dates].sort();
  const unitsByCode = new Map<string, number>();
  let cursor = 0;
  let invested = 0;
  const series: PortfolioSeriesPoint[] = [];

  for (const date of sortedDates) {
    while (cursor < sorted.length && sorted[cursor].trade_date <= date) {
      const position = sorted[cursor];
      invested += position.amount;
      unitsByCode.set(
        position.code,
        (unitsByCode.get(position.code) ?? 0) + position.units,
      );
      cursor += 1;
    }

    if (cursor === 0) continue;

    let value = 0;
    for (const [code, units] of unitsByCode) {
      const nav = findNavOnOrBefore(histories[code] ?? [], date);
      if (nav) value += units * nav.nav;
    }

    series.push({ date, invested, value, nav: 0 });
  }

  return series;
}

export function summarize(
  transactions: Transaction[],
  currentNav: number,
): PortfolioSummary {
  return summarizePositions(
    transactions.map((tx) => ({
      trade_date: tx.trade_date,
      amount: Number(tx.amount),
      units: Number(tx.units),
    })),
    currentNav,
  );
}

export function buildPortfolioSeries(
  transactions: Transaction[],
  history: NavPoint[],
): PortfolioSeriesPoint[] {
  return buildPositionSeries(
    transactions.map((tx) => ({
      trade_date: tx.trade_date,
      amount: Number(tx.amount),
      units: Number(tx.units),
    })),
    history,
  );
}
