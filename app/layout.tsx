/**
 * 根版面（Root Layout）：所有頁面共用的外框。
 * 這裡載入字型，並放上全站共用的 Header 與 Footer，
 * 所以首頁（/）和面試頁（/interview）都會有一樣的頁首頁尾。
 */
import type { Metadata } from "next";
import { Geist_Mono, Instrument_Serif, Noto_Sans_TC } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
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
  title: "AI Find Your Job — AI 面試模擬器",
  description: "貼上職缺描述，AI 面試官依職缺出題、即時追問，結束後給你量化評分與逐題建議。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-Hant"
      className={`${notoSansTC.variable} ${instrumentSerif.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader />
        <div className="flex flex-1 flex-col">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
