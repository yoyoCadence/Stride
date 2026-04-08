import type { Metadata } from "next";
import { StrideProvider } from "@/components/providers/stride-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stride",
  description: "任務打卡、經驗值升級與精力管理系統",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant" className="h-full antialiased">
      <body className="min-h-full">
        <StrideProvider>{children}</StrideProvider>
      </body>
    </html>
  );
}
