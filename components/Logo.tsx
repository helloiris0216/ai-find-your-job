import Link from "next/link";

/** 品牌標誌：深色方塊裡一個橘色對話泡泡 + 產品名稱，點擊回首頁 */
export default function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="AI Find Your Job 首頁">
      <span
        className={`relative flex h-8 w-8 items-center justify-center rounded-lg transition-transform group-hover:-rotate-6 ${
          inverted ? "bg-paper" : "bg-ink"
        }`}
      >
        <span className="h-3 w-3.5 rounded-[4px] rounded-bl-none bg-accent" />
      </span>
      <span className={`text-[15px] font-bold tracking-tight ${inverted ? "text-paper" : "text-ink"}`}>
        AI Find Your Job
      </span>
    </Link>
  );
}
