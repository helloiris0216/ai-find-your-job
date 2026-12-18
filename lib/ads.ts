/**
 * 廣告設定
 *
 * 【目前狀態】
 * 發布商 ID 已寫在下方（DEFAULT_ADSENSE_CLIENT），每一頁的 <head> 都會載入 AdSense 程式碼，
 * /ads.txt 也會自動產生，供 AdSense 驗證網站擁有權與審核。
 *
 * 【審核通過後，讓廣告位顯示 Google 廣告】
 * 在 AdSense 後台「廣告 → 依廣告單元」建立兩個「多媒體廣告」單元，
 * 把它們的 data-ad-slot 數字設定到 Vercel 環境變數，重新部署即可：
 *
 *   NEXT_PUBLIC_ADSENSE_SLOT_INTERVIEW_SETUP=1234567890        ← 面試設定頁的廣告單元 ID
 *   NEXT_PUBLIC_ADSENSE_SLOT_INTERVIEW_RESULT=1234567890       ← 面試結果頁的廣告單元 ID
 *
 * 沒有設定廣告單元 ID 時，廣告位會顯示「自家推廣」（推薦使用者使用履歷產生器）。
 * 若要換發布商 ID，可設定 NEXT_PUBLIC_ADSENSE_CLIENT 覆蓋預設值；設為 "off" 可完全停用 AdSense。
 *
 * 注意：NEXT_PUBLIC_ 開頭的變數會在建置時寫進前端程式，所以必須像下面這樣「直接寫出完整名稱」，
 * 不能用 process.env[變數名] 動態讀取，否則讀不到。
 */

/** 本網站的 AdSense 發布商 ID（公開資訊，本來就會出現在網頁原始碼中，不是機密） */
const DEFAULT_ADSENSE_CLIENT = "ca-pub-1449795642278227";

/** 實際使用的發布商 ID；環境變數可覆蓋，設為 "off" 時為空字串（停用 AdSense） */
const envClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
export const ADSENSE_CLIENT = envClient === "off" ? "" : envClient || DEFAULT_ADSENSE_CLIENT;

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
