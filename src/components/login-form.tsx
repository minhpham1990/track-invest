"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, LineChart } from "lucide-react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const db = getSupabase();
    if (!db) {
      setError("Chưa cấu hình Supabase trong .env.local");
      return;
    }

    setLoading(true);
    setError(null);

    const { error: signInError } = await db.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    router.replace("/");
    router.refresh();
  }

  return (
    <div className="w-full max-w-sm">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
          <LineChart size={20} />
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">
            FundTrack
          </p>
          <h1 className="text-lg font-semibold text-white">
            Đăng nhập
          </h1>
        </div>
      </div>

      {!isSupabaseConfigured ? (
        <div className="card mt-6 flex items-start gap-2.5 border-amber-400/25 bg-amber-400/[0.06] p-4 text-xs text-amber-200">
          <AlertTriangle size={15} className="mt-px shrink-0" />
          <p className="leading-relaxed">
            Chưa cấu hình Supabase. Điền `NEXT_PUBLIC_SUPABASE_URL` và
            `NEXT_PUBLIC_SUPABASE_ANON_KEY` trong `.env.local` rồi khởi động lại
            app.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card mt-6 p-6">
          <p className="text-sm font-semibold text-white">Chào mừng trở lại</p>
          <p className="mt-1 text-xs text-white/40">
            Đăng nhập để xem dữ liệu đầu tư của bạn.
          </p>

          <div className="mt-5 space-y-3.5">
            <label className="block">
              <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
                Email
              </span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError(null);
                }}
                placeholder="you@example.com"
                className="field mt-1.5"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
                Mật khẩu
              </span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError(null);
                }}
                placeholder="••••••••"
                className="field mt-1.5"
              />
            </label>
          </div>

          {error ? (
            <p className="mt-3 text-xs leading-relaxed text-rose-300">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading || !email || !password}
            className="mt-5 w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-[#04120c] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>
      )}

      <p className="mt-4 text-center text-[11px] leading-relaxed text-white/30">
        Tài khoản được tạo thủ công trong Supabase Dashboard → Authentication →
        Users.
      </p>
    </div>
  );
}
