/**
 * 廣告位元件
 *
 * 依設定自動選擇要顯示什麼：
 *   - 有設定 AdSense（見 lib/ads.ts）→ 顯示 Google 廣告，並標示「廣告」
 *   - 沒有設定                       → 顯示自家推廣（推薦履歷產生器），標示「推薦」
 *
 * 設計原則：
 *   - 廣告位會預留高度，避免廣告載入時把頁面內容往下擠（版面跳動）
 *   - 一律清楚標示「廣告」或「推薦」，不偽裝成網站內容
 *   - 列印時隱藏
 */
"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT, AD_PLACEMENTS, isAdSenseEnabled, type AdPlacement } from "@/lib/ads";

// AdSense 的程式會在 window 上建立 adsbygoogle 陣列，這裡宣告型別讓 TypeScript 認得
declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export default function AdSlot({ placement, className = "" }: { placement: AdPlacement; className?: string }) {
  return (
    <aside aria-label={isAdSenseEnabled(placement) ? "廣告" : "推薦"} className={`print:hidden ${className}`}>
      {isAdSenseEnabled(placement) ? <AdSenseUnit placement={placement} /> : <HouseAd placement={placement} />}
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* Google AdSense 廣告單元                                               */
/* ------------------------------------------------------------------ */

function AdSenseUnit({ placement }: { placement: AdPlacement }) {
  const { slot, minHeight } = AD_PLACEMENTS[placement];
  const insRef = useRef<HTMLModElement>(null);

  useEffect(() => {
    const ins = insRef.current;
    // 同一個廣告單元只能請求一次；開發模式下 React 會執行兩次 effect，所以先檢查是否已經請求過
    if (!ins || ins.getAttribute("data-adsbygoogle-status")) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // 廣告被阻擋（例如安裝了廣告攔截器）時忽略，不影響頁面其他功能
    }
  }, []);

  return (
    <div>
      <p className="mb-1.5 text-[10px] tracking-[0.2em] text-ink-soft">廣告</p>
      <div className="overflow-hidden rounded-2xl bg-white/60 ring-1 ring-line" style={{ minHeight }}>
        <ins
          ref={insRef}
          className="adsbygoogle block"
          style={{ display: "block", minHeight }}
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 自家推廣：還沒有 AdSense 時，用來推薦網站的其他服務                          */
/* ------------------------------------------------------------------ */

const HOUSE_ADS: Record<AdPlacement, { eyebrow: string; title: string; body: string; cta: string; href: string }> = {
  "interview-setup": {
    eyebrow: "還沒準備好履歷？",
    title: "回答幾個問題，履歷就寫好了",
    body: "AI 幫你寫個人簡介、整理成果條列，套用不同風格的 A4 版型，直接存成 PDF。",
    cta: "免費製作履歷",
    href: "/resume",
  },
  "interview-result": {
    eyebrow: "面試練好了，履歷呢？",
    title: "把這次練習的亮點，寫進你的履歷",
    body: "用履歷產生器整理經歷與成果，選一個風格，一頁 A4 排好就能投遞。",
    cta: "免費製作履歷",
    href: "/resume",
  },
};

function HouseAd({ placement }: { placement: AdPlacement }) {
  const ad = HOUSE_ADS[placement];
  return (
    <div>
      <p className="mb-1.5 text-[10px] tracking-[0.2em] text-ink-soft">推薦</p>
      <Link
        href={ad.href}
        className="group relative block overflow-hidden rounded-2xl bg-ink p-6 text-paper transition hover:-translate-y-0.5"
      >
        <div aria-hidden className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-accent/30 blur-2xl" />
        <p className="relative text-xs text-accent">{ad.eyebrow}</p>
        <p className="relative mt-2 text-lg font-bold leading-snug">{ad.title}</p>
        <p className="relative mt-2 text-sm leading-6 text-paper/70">{ad.body}</p>
        <span className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white">
          {ad.cta}
          <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
        </span>
      </Link>
    </div>
  );
}
