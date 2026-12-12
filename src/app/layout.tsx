import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FundTrack — Theo dõi đầu tư chứng chỉ quỹ",
  description:
    "Ghi lại từng lần đầu tư và tính lãi/lỗ theo NAV thực tế của quỹ mở trên Fmarket.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
