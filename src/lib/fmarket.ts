import { createClient } from "@supabase/supabase-js";
import type { NavPoint, NavResponse } from "./types";

const FMARKET_BASE = "https://api.fmarket.vn";

function compactDate(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}${month}${day}`;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { accept: "application/json", ...init?.headers },
  });
  if (!response.ok) {
    throw new Error(`Fmarket trả về HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

function dbClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function readCachedHistory(productId: number): Promise<NavPoint[]> {
  const db = dbClient();
  if (!db) return [];

  const { data, error } = await db
    .from("nav_history")
    .select("nav_date, nav")
    .eq("product_id", productId)
    .order("nav_date", { ascending: true });

  if (error || !data) return [];

  return data.map((row) => ({
    date: row.nav_date as string,
    nav: Number(row.nav),
  }));
}

async function registerFund(
  code: string,
  name: string | undefined,
  productId: number,
) {
  const db = dbClient();
  if (!db) return;

  const { error } = await db
    .from("funds")
    .upsert({ code, name: name ?? code, product_id: productId }, {
      onConflict: "code",
    });

  if (error) {
    console.error("Không lưu được thông tin quỹ vào Supabase:", error.message);
  }
}

async function cacheHistory(productId: number, history: NavPoint[]) {
  const db = dbClient();
  if (!db || history.length === 0) return;

  const { data } = await db
    .from("nav_history")
    .select("nav_date")
    .eq("product_id", productId)
    .order("nav_date", { ascending: false })
    .limit(1);

  const lastCached = data?.[0]?.nav_date as string | undefined;
  const rows = history
    .filter((point) => !lastCached || point.date > lastCached)
    .map((point) => ({
      product_id: productId,
      nav_date: point.date,
      nav: point.nav,
    }));

  if (rows.length === 0) return;

  for (let index = 0; index < rows.length; index += 500) {
    const batch = rows.slice(index, index + 500);
    const { error } = await db
      .from("nav_history")
      .upsert(batch, { onConflict: "product_id,nav_date" });
    if (error) {
      console.error("Không lưu được NAV vào Supabase:", error.message);
      return;
    }
  }
}

export async function getFundNav(code: string): Promise<NavResponse> {
  const normalized = code.trim().toUpperCase();

  const product = await fetchJson<{
    data?: { id?: number; name?: string; shortName?: string };
  }>(`${FMARKET_BASE}/home/product/${encodeURIComponent(normalized)}`);

  const productId = product.data?.id;
  if (!productId) {
    throw new Error(`Không tìm thấy quỹ "${normalized}" trên Fmarket`);
  }

  await registerFund(normalized, product.data?.name, productId);

  let history: NavPoint[] = [];

  try {
    const payload = await fetchJson<{
      data?: Array<{ navDate: string; nav: number; createdAt?: number }>;
    }>(`${FMARKET_BASE}/res/product/get-nav-history`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        isAllData: 1,
        productId,
        fromDate: null,
        toDate: compactDate(new Date()),
      }),
    });

    // Fmarket đôi khi trả nhiều bản ghi cùng navDate; giữ bản ghi mới nhất
    // để upsert theo khóa (product_id, nav_date) không bị lỗi.
    const byDate = new Map<string, NavPoint>();
    const createdAtByDate = new Map<string, number>();

    for (const row of payload.data ?? []) {
      const nav = Number(row.nav);
      if (!row.navDate || !Number.isFinite(nav) || nav <= 0) continue;

      const createdAt = Number(row.createdAt) || 0;
      const previousCreatedAt = createdAtByDate.get(row.navDate) ?? -1;
      if (createdAt >= previousCreatedAt) {
        createdAtByDate.set(row.navDate, createdAt);
        byDate.set(row.navDate, { date: row.navDate, nav });
      }
    }

    history = Array.from(byDate.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );
  } catch (error) {
    console.error("Lỗi gọi Fmarket, dùng dữ liệu đã cache:", error);
  }

  if (history.length === 0) {
    history = await readCachedHistory(productId);
  }

  if (history.length === 0) {
    throw new Error("Không lấy được dữ liệu NAV cho quỹ này");
  }

  await cacheHistory(productId, history);

  const latest = history[history.length - 1];

  return {
    code: normalized,
    productId,
    name: product.data?.name ?? normalized,
    currentNav: latest.nav,
    currentNavDate: latest.date,
    history,
  };
}
