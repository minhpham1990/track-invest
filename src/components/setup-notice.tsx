import { AlertTriangle } from "lucide-react";

export function SetupNotice() {
  return (
    <div className="card mt-6 border-amber-400/25 bg-amber-400/[0.06] p-4">
      <div className="flex gap-3">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-300" />
        <div>
          <p className="text-sm font-medium text-amber-200">
            Chưa cấu hình Supabase
          </p>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-xs text-white/60">
            <li>Tạo project tại supabase.com</li>
            <li>
              Chạy <code className="text-white/80">supabase/schema.sql</code>{" "}
              trong SQL Editor
            </li>
            <li>
              Copy <code className="text-white/80">.env.example</code> thành{" "}
              <code className="text-white/80">.env.local</code> rồi điền URL và
              anon key
            </li>
            <li>
              Khởi động lại <code className="text-white/80">npm run dev</code>
            </li>
          </ol>
          <p className="mt-2 text-xs text-white/40">
            App vẫn xem được NAV từ Fmarket, nhưng cần Supabase để lưu giao dịch.
          </p>
        </div>
      </div>
    </div>
  );
}
