/**
 * 載入 Google AdSense 主程式（放在根版面，全站只載入一次）
 * 沒有設定 NEXT_PUBLIC_ADSENSE_CLIENT 時什麼都不輸出，所以不會向 Google 發出任何請求。
 *
 * strategy="afterInteractive"：等頁面可以互動後才載入，不拖慢首次顯示。
 */
import Script from "next/script";
import { ADSENSE_CLIENT } from "@/lib/ads";

export default function AdSenseScript() {
  if (!ADSENSE_CLIENT) return null;
  return (
    <Script
      id="adsense"
      strategy="afterInteractive"
      crossOrigin="anonymous"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
    />
  );
}
