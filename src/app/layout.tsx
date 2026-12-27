import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trading Diary",
  description: "Nhật ký giao dịch",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
