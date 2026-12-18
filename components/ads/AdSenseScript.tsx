/**
 * 載入 Google AdSense 主程式（放在根版面，每一頁都會有）
 *
 * 寫法與 AdSense 後台「驗證網站擁有權」提供的程式碼相同：
 *   <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-…" crossorigin="anonymous"></script>
 *
 * 為什麼不用 next/script？
 *   next/script 會等頁面載入後才用 JavaScript 插入，AdSense 審核爬蟲在原始 HTML 的 <head> 裡找不到程式碼，
 *   可能導致「無法驗證網站」。這裡用一般的 <script async>，React 會把它放進 <head>，
 *   伺服器輸出的 HTML 就看得到；async 表示不會擋住頁面顯示。
 *
 * ADSENSE_CLIENT 為空（設定為 off）時什麼都不輸出。
 */
import { ADSENSE_CLIENT } from "@/lib/ads";

export default function AdSenseScript() {
  if (!ADSENSE_CLIENT) return null;
  return (
    <script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
      crossOrigin="anonymous"
    />
  );
}
