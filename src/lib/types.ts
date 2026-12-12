export type NavPoint = {
  date: string;
  nav: number;
};

export type NavResponse = {
  code: string;
  productId: number;
  name: string;
  currentNav: number;
  currentNavDate: string;
  history: NavPoint[];
};

export type Transaction = {
  id: string;
  fund_code: string;
  trade_date: string;
  amount: number;
  nav: number;
  units: number;
  note: string | null;
  created_at: string;
};

export type NewTransaction = {
  trade_date: string;
  amount: number;
  nav: number;
  units: number;
  note: string | null;
};

export type PortfolioSeriesPoint = {
  date: string;
  invested: number;
  value: number;
  nav: number;
};

export type PortfolioSummary = {
  totalInvested: number;
  totalUnits: number;
  currentValue: number;
  pnl: number;
  pnlPct: number;
};
