import { AlertTriangle } from "lucide-react";

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="card mt-6 flex items-start gap-2.5 border-rose-400/25 bg-rose-400/[0.06] p-3.5 text-xs text-rose-200">
      <AlertTriangle size={15} className="mt-px shrink-0" />
      <p className="leading-relaxed">{message}</p>
    </div>
  );
}
