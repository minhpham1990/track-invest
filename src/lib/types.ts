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

export type PositionInput = {
  trade_date: string;
  amount: number;
  units: number;
};

export type CodedPosition = PositionInput & {
  code: string;
};

export type LedgerRow = {
  id: string;
  trade_date: string;
  amount: number;
  price: number;
  quantity: number;
  note: string | null;
  value: number;
  pnl: number;
  pnlPct: number;
  secondaryQuantity?: string;
};

export type GoldPricePoint = {
  date: string;
  buy: number;
  sell: number;
};

export type GoldPriceResponse = {
  code: string;
  name: string;
  currentBuy: number;
  currentSell: number;
  currentDate: string;
  history: GoldPricePoint[];
};

export type GoldTransaction = {
  id: string;
  gold_code: string;
  trade_date: string;
  amount: number;
  price: number;
  quantity: number;
  note: string | null;
  created_at: string;
};

export type NewGoldTransaction = {
  trade_date: string;
  amount: number;
  price: number;
  quantity: number;
  note: string | null;
};

export type SavingsDeposit = {
  id: string;
  bank_name: string;
  principal: number;
  interest_rate: number;
  term_months: number;
  start_date: string;
  note: string | null;
  created_at: string;
};

export type NewSavingsDeposit = {
  bank_name: string;
  principal: number;
  interest_rate: number;
  term_months: number;
  start_date: string;
  note: string | null;
};

