/**
 * 廣告設定
 *
 * 【怎麼切換成 Google AdSense？】
 * 在 Vercel（或 .env.local）設定以下環境變數後重新部署即可，不需要改程式：
 *
 *   NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-1234567890123456         ← AdSense 發布商 ID
 *   NEXT_PUBLIC_ADSENSE_SLOT_INTERVIEW_SETUP=1234567890        ← 面試設定頁的廣告單元 ID
 *   NEXT_PUBLIC_ADSENSE_SLOT_INTERVIEW_RESULT=1234567890       ← 面試結果頁的廣告單元 ID
 *
 * 沒有設定時，廣告位會顯示「自家推廣」（推薦使用者使用履歷產生器）。
 *
 * 注意：NEXT_PUBLIC_ 開頭的變數會在建置時寫進前端程式，所以必須像下面這樣「直接寫出完整名稱」，
 * 不能用 process.env[變數名] 動態讀取，否則讀不到。
 */

/** AdSense 發布商 ID（ca-pub-…）；未設定時為空字串 */
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";

/** 網站上所有的廣告位置 */
export type AdPlacement = "interview-setup" | "interview-result";

export const AD_PLACEMENTS: Record<
  AdPlacement,
  {
    slot: string; // AdSense 廣告單元 ID
    minHeight: number; // 預留高度（px），避免廣告載入時頁面跳動
  }
> = {
  "interview-setup": {
    slot: process.env.NEXT_PUBLIC_ADSENSE_SLOT_INTERVIEW_SETUP ?? "",
    minHeight: 250,
  },
  "interview-result": {
    slot: process.env.NEXT_PUBLIC_ADSENSE_SLOT_INTERVIEW_RESULT ?? "",
    minHeight: 180,
  },
};

/** 這個位置是否要顯示 AdSense（發布商 ID 與廣告單元 ID 都有設定才顯示） */
export function isAdSenseEnabled(placement: AdPlacement) {
  return Boolean(ADSENSE_CLIENT && AD_PLACEMENTS[placement].slot);
}
