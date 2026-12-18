import Link from "next/link";
import Logo from "./Logo";

/** 全站頁尾：深色底，品牌介紹 + 連結（列印時隱藏） */
export default function SiteFooter() {
  return (
    <footer className="bg-ink text-paper print:hidden">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo inverted />
          <p className="mt-4 text-sm leading-7 text-paper/60">
            準備好履歷、練好面試，理想工作職日可待。回答幾個問題，產生不同風格的 A4 履歷，再和 AI 面試官來一場依職缺出題、即時追問的模擬面試。
          </p>
        </div>

        <div>
          <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-paper/40">產品</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li><Link href="/interview" className="text-paper/80 hover:text-accent">開始模擬面試</Link></li>
            <li><Link href="/resume" className="text-paper/80 hover:text-accent">履歷產生器</Link></li>
            <li><Link href="/#features" className="text-paper/80 hover:text-accent">功能介紹</Link></li>
            <li><Link href="/#how" className="text-paper/80 hover:text-accent">使用流程</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-paper/40">資源</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li><Link href="/#report" className="text-paper/80 hover:text-accent">評分報告範例</Link></li>
            <li><Link href="/#faq" className="text-paper/80 hover:text-accent">常見問題</Link></li>
            <li><Link href="/privacy" className="text-paper/80 hover:text-accent">隱私權政策</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-paper/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-xs text-paper/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 職日可待 AI Find Your Job</p>
          <p>AI 產生的回饋僅供練習參考，不代表任何企業的實際錄取標準。</p>
        </div>
      </div>
    </footer>
  );
}
