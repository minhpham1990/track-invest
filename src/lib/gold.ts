import { getGoldName, isGoldCode } from "./gold-options";
import { getServerSupabase } from "./supabase-server";
import type { GoldPricePoint, GoldPriceResponse } from "./types";

const GOLD_API = "https://www.vang.today/api/prices";

type CurrentPayload = {
  success?: boolean;
  name?: string;
  buy?: number;
  sell?: number;
  date?: string;
};

type HistoryPayload = {
  success?: boolean;
  history?: Array<{
    date?: string;
    prices?: Record<string, { name?: string; buy?: number; sell?: number }>;
  }>;
};

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`vang.today trả về HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

async function readCachedPrices(code: string): Promise<GoldPricePoint[]> {
  const db = getServerSupabase();
  if (!db) return [];

  const { data, error } = await db
    .from("gold_prices")
    .select("price_date, buy_price, sell_price")
    .eq("gold_code", code)
    .order("price_date", { ascending: true });

  if (error || !data) return [];

  return data.map((row) => ({
    date: row.price_date as string,
    buy: Number(row.buy_price),
    sell: Number(row.sell_price),
  }));
}

async function cachePrices(code: string, points: GoldPricePoint[]) {
  const db = getServerSupabase();
  if (!db || points.length === 0) return;

  const firstDate = points[0].date;
  const lastDate = points[points.length - 1].date;

  const { data: cached, error: readError } = await db
    .from("gold_prices")
    .select("price_date, buy_price, sell_price")
    .eq("gold_code", code)
    .gte("price_date", firstDate)
    .lte("price_date", lastDate);

  if (readError) {
    console.error("Không đọc được giá vàng đã cache:", readError.message);
    return;
  }

  const cachedByDate = new Map<string, GoldPricePoint>();
  for (const row of cached ?? []) {
    cachedByDate.set(row.price_date as string, {
      date: row.price_date as string,
      buy: Number(row.buy_price),
      sell: Number(row.sell_price),
    });
  }

  // Chỉ ghi ngày mới hoặc giá đã thay đổi, tránh upsert lại toàn bộ 30 ngày.
  const changed = points.filter((point) => {
    const existing = cachedByDate.get(point.date);
    return (
      !existing ||
      existing.buy !== point.buy ||
      existing.sell !== point.sell
    );
  });

  if (changed.length === 0) return;

  const rows = changed.map((point) => ({
    gold_code: code,
    price_date: point.date,
    buy_price: point.buy,
    sell_price: point.sell,
  }));

  const { error } = await db
    .from("gold_prices")
    .upsert(rows, { onConflict: "gold_code,price_date" });

  if (error) {
    console.error("Không lưu được giá vàng vào Supabase:", error.message);
  }
}

export async function getGoldPrices(code: string): Promise<GoldPriceResponse> {
  const normalized = code.trim().toUpperCase();

  if (!isGoldCode(normalized)) {
    throw new Error(`Loại vàng "${normalized}" không được hỗ trợ`);
  }

  let name = getGoldName(normalized);
  let current: GoldPricePoint | null = null;
  const byDate = new Map<string, GoldPricePoint>();

  const [currentResult, historyResult] = await Promise.allSettled([
    fetchJson<CurrentPayload>(
      `${GOLD_API}?type=${encodeURIComponent(normalized)}`,
    ),
    fetchJson<HistoryPayload>(
      `${GOLD_API}?type=${encodeURIComponent(normalized)}&days=30`,
    ),
  ]);

  if (currentResult.status === "fulfilled") {
    const payload = currentResult.value;
    if (payload.name) name = payload.name;

    const buy = Number(payload.buy);
    const sell = Number(payload.sell);
    if (
      payload.date &&
      Number.isFinite(buy) &&
      Number.isFinite(sell) &&
      buy > 0 &&
      sell > 0
    ) {
      current = { date: payload.date, buy, sell };
    }
  } else {
    console.error("Lỗi gọi giá vàng hiện tại:", currentResult.reason);
  }

  if (historyResult.status === "fulfilled") {
    for (const day of historyResult.value.history ?? []) {
      const price = day.prices?.[normalized];
      if (!day.date || !price) continue;

      const buy = Number(price.buy);
      const sell = Number(price.sell);
      if (
        !Number.isFinite(buy) ||
        !Number.isFinite(sell) ||
        buy <= 0 ||
        sell <= 0
      ) {
        continue;
      }

      byDate.set(day.date, { date: day.date, buy, sell });
      if (price.name) name = price.name;
    }
  } else {
    console.error("Lỗi gọi lịch sử giá vàng:", historyResult.reason);
  }

  if (current) byDate.set(current.date, current);

  let history = [...byDate.values()].sort((a, b) =>
    a.date.localeCompare(b.date),
  );

  if (history.length === 0) {
    history = await readCachedPrices(normalized);
  }

  if (history.length === 0) {
    throw new Error("Không lấy được giá vàng cho loại này");
  }

  await cachePrices(normalized, history);

  const latest = history[history.length - 1];

  return {
    code: normalized,
    name,
    currentBuy: latest.buy,
    currentSell: latest.sell,
    currentDate: latest.date,
    history,
  };
}
