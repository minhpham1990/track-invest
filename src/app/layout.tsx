import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FundTrack — Theo dõi đầu tư quỹ & vàng",
  description:
    "Ghi lại từng lần đầu tư chứng chỉ quỹ và vàng, tính lãi/lỗ theo NAV Fmarket và giá vàng vang.today.",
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
