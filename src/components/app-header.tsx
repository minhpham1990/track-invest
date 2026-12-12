"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LineChart, LogOut } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

export function AppHeader() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    const db = getSupabase();
    if (!db) return;

    setSigningOut(true);
    await db.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
          <LineChart size={20} />
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">
            FundTrack
          </p>
          <h1 className="text-lg font-semibold text-white">
            Theo dõi đầu tư quỹ &amp; vàng
          </h1>
        </div>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        disabled={signingOut}
        className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-white/60 transition hover:border-white/20 hover:bg-white/[0.07] hover:text-white disabled:opacity-50"
      >
        <LogOut size={14} />
        {signingOut ? "Đang thoát..." : "Đăng xuất"}
      </button>
    </header>
  );
}
