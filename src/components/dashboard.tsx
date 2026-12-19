"use client";

import { useEffect, useState } from "react";
import { Gem, LayoutDashboard, LineChart, PiggyBank } from "lucide-react";
import { AppHeader } from "./app-header";
import { FundTracker } from "./fund-tracker";
import { GoldTracker } from "./gold-tracker";
import { OverviewTracker } from "./overview-tracker";
import { SavingsTracker } from "./savings-tracker";
import { SetupNotice } from "./setup-notice";
import { isSupabaseConfigured } from "@/lib/supabase";

type AssetType = "overview" | "fund" | "gold" | "savings";

const ASSET_STORAGE_KEY = "fundtrack.asset-type";

export function Dashboard() {
  const [assetType, setAssetType] = useState<AssetType>("overview");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(ASSET_STORAGE_KEY);
      if (
        stored === "overview" ||
        stored === "fund" ||
        stored === "gold" ||
        stored === "savings"
      ) {
        setAssetType(stored);
      }
    } catch {
      // localStorage có thể bị chặn, dùng tab mặc định.
    }
    setReady(true);
  }, []);

  function handleChange(next: AssetType) {
    setAssetType(next);
    try {
      window.localStorage.setItem(ASSET_STORAGE_KEY, next);
    } catch {
      // Bỏ qua nếu không ghi được localStorage.
    }
  }

  return (
    <div className="min-h-screen">
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <AppHeader />

        <div className="mt-6 flex w-fit items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            type="button"
            onClick={() => handleChange("overview")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              assetType === "overview"
                ? "bg-emerald-400/15 text-emerald-200"
                : "text-white/50 hover:text-white"
            }`}
          >
            <LayoutDashboard size={14} />
            Tổng quan
          </button>
          <button
            type="button"
            onClick={() => handleChange("fund")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              assetType === "fund"
                ? "bg-emerald-400/15 text-emerald-200"
                : "text-white/50 hover:text-white"
            }`}
          >
            <LineChart size={14} />
            Chứng chỉ quỹ
          </button>
          <button
            type="button"
            onClick={() => handleChange("gold")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              assetType === "gold"
                ? "bg-amber-300/15 text-amber-200"
                : "text-white/50 hover:text-white"
            }`}
          >
            <Gem size={14} />
            Vàng
          </button>
          <button
            type="button"
            onClick={() => handleChange("savings")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              assetType === "savings"
                ? "bg-sky-400/15 text-sky-200"
                : "text-white/50 hover:text-white"
            }`}
          >
            <PiggyBank size={14} />
            Sổ tiết kiệm
          </button>
        </div>

        {!isSupabaseConfigured ? <SetupNotice /> : null}

        {ready ? (
          assetType === "overview" ? (
            <OverviewTracker />
          ) : assetType === "fund" ? (
            <FundTracker />
          ) : assetType === "gold" ? (
            <GoldTracker />
          ) : (
            <SavingsTracker />
          )
        ) : (
          <div className="card mt-6 p-6 text-center text-xs text-white/40">
            Đang tải...
          </div>
        )}

        <footer className="mt-8 pb-4 text-center text-[11px] leading-relaxed text-white/30">
          Dữ liệu NAV từ API công khai của Fmarket, giá vàng từ vang.today. Lãi
          sổ tiết kiệm tự tính theo công thức lãi đơn. Thông tin chỉ mang tính
          tham khảo, không phải lời khuyên đầu tư.
        </footer>
      </main>
    </div>
  );
}
