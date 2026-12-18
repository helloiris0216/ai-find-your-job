/**
 * 根版面（Root Layout）：所有頁面共用的外框。
 * 這裡載入字型，並放上全站共用的 Header 與 Footer，
 * 所以首頁（/）和面試頁（/interview）都會有一樣的頁首頁尾。
 */
import type { Metadata } from "next";
import { Geist_Mono, Instrument_Serif, Noto_Sans_TC } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import AdSenseScript from "@/components/ads/AdSenseScript";
import "./globals.css";

// 中文內文字型。中文字型檔很大，關閉 preload，讓瀏覽器依頁面用到的字分段下載
const notoSansTC = Noto_Sans_TC({
  variable: "--font-noto-sans-tc",
  weight: ["400", "500", "700"],
  preload: false,
});

// 英文標題用的襯線字體，營造編輯感
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

// 數字、分數用的等寬字體
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // 品牌名「職日可待」：「指日可待」的諧音，代表理想的工作就快到手
  title: "職日可待｜AI 履歷產生器 × 模擬面試",
  description:
    "準備好履歷、練好面試，理想工作職日可待。回答幾個問題產生不同風格的 A4 履歷，再和 AI 面試官來一場依職缺出題、即時追問的模擬面試。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-Hant"
      className={`${notoSansTC.variable} ${instrumentSerif.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Google AdSense 主程式：放在每一頁的 <head>，供 AdSense 驗證網站與放送廣告（見 lib/ads.ts） */}
        <AdSenseScript />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader />
        <div className="flex flex-1 flex-col">{children}</div>
        <SiteFooter />
        {/*
          Vercel Web Analytics：自動記錄每一頁的瀏覽次數（含 App Router 的換頁）。
          只在部署到 Vercel 後才會送出資料，本地開發（npm run dev）不會記錄。
          另需在 Vercel 專案的 Analytics 頁籤按「Enable」才會開始收集。
        */}
        <Analytics />
      </body>
    </html>
  );
}
