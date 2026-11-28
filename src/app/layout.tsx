import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "校园数智化管理平台",
  description: "物业检查评价、问题整改闭环、报修投诉与安全工作一体化管理平台",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
