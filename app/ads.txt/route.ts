/**
 * /ads.txt — 廣告授權賣方聲明（Authorized Digital Sellers）
 *
 * Google AdSense 要求網站根目錄提供 ads.txt，證明「這個發布商 ID 有權在本網站販售廣告」，
 * 沒有它廣告收益會受影響。這裡依環境變數自動產生內容，所以通過審核後只要設定
 * NEXT_PUBLIC_ADSENSE_CLIENT，就不用另外上傳檔案。
 *
 * 內容格式（Google 提供的標準寫法）：
 *   google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0
 */
import { ADSENSE_CLIENT } from "@/lib/ads";

export function GET() {
  if (!ADSENSE_CLIENT) {
    return new Response("ads.txt not configured", { status: 404 });
  }
  // AdSense 的 ID 是 ca-pub-xxxx，ads.txt 裡要寫成 pub-xxxx
  const publisherId = ADSENSE_CLIENT.replace(/^ca-/, "");
  return new Response(`google.com, ${publisherId}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
