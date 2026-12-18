import Link from "next/link";
import Logo from "./Logo";

/**
 * 導覽連結：前兩個是服務頁面，後兩個指向首頁的區塊錨點
 * （錨點連結寫成 "/#..."，所以在其他頁面點擊也會回到首頁對應位置）
 */
const NAV = [
  { href: "/interview", label: "模擬面試" },
  { href: "/resume", label: "履歷產生器" },
  { href: "/#features", label: "功能" },
  { href: "/#faq", label: "常見問題" },
];

/** 全站頁首：固定在頂部、半透明模糊背景（列印時隱藏） */
export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-paper/80 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav className="hidden items-center gap-8 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm text-ink-soft transition-colors hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/interview"
          className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-accent"
        >
          開始模擬面試
        </Link>
      </div>
    </header>
  );
}
