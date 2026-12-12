import { LineChart } from "lucide-react";

export function AppHeader() {
  return (
    <header className="flex items-center gap-3">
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
    </header>
  );
}
