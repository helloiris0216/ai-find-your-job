import Link from "next/link";

/**
 * 品牌標誌：深色方塊裡一個橘色對話泡泡 + 產品名稱，點擊回首頁
 *
 * 品牌名「職日可待」是「指日可待」的諧音：
 * 把「指」換成求職的「職」，代表準備好履歷與面試後，理想的工作就快到手。
 */
export default function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="職日可待 首頁">
      <span
        className={`relative flex h-8 w-8 items-center justify-center rounded-lg transition-transform group-hover:-rotate-6 ${
          inverted ? "bg-paper" : "bg-ink"
        }`}
      >
        <span className="h-3 w-3.5 rounded-[4px] rounded-bl-none bg-accent" />
      </span>
      <span className="flex flex-col leading-none">
        <span className={`text-[16px] font-bold tracking-[0.12em] ${inverted ? "text-paper" : "text-ink"}`}>職日可待</span>
        <span className={`mt-1 font-mono text-[9px] uppercase tracking-[0.18em] ${inverted ? "text-paper/50" : "text-ink-soft"}`}>
          AI Find Your Job
        </span>
      </span>
    </Link>
  );
}
