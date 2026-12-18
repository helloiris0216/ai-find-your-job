/**
 * 首頁（/）：產品 Landing Page
 *
 * 區塊順序：
 *   Hero（主標 + CTA + 面試畫面示意）
 *   → 特色數字條 → 功能介紹（#features）→ 使用流程（#how）
 *   → 評分報告示意（#report）→ 常見問題（#faq）→ 結尾 CTA
 *
 * 這是 Server Component（沒有 "use client"），內容是靜態的，會在伺服器先渲染好，載入快、對 SEO 友善。
 * 頁面上的面試對話與分數都是「示意畫面」，不是真實使用者資料。
 */
import Link from "next/link";

export default function Landing() {
  return (
    <main>
      <Hero />
      <FactStrip />
      <Features />
      <HowItWorks />
      <ReportPreview />
      <Faq />
      <FinalCta />
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* 共用小元件                                                           */
/* ------------------------------------------------------------------ */

/** 主要 CTA 按鈕：進入面試服務 */
function PrimaryCta({ children = "免費開始模擬面試" }: { children?: React.ReactNode }) {
  return (
    <Link
      href="/interview"
      className="group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-[15px] font-medium text-white shadow-[0_8px_24px_-8px_rgb(255_91_46/0.6)] transition-all hover:-translate-y-0.5 hover:bg-ink hover:shadow-none"
    >
      {children}
      <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
    </Link>
  );
}

/** 區塊上方的小標籤（等寬字、全大寫） */
function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">{children}</p>;
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="bg-grid absolute inset-0" />
      {/* 背景的柔光色塊 */}
      <div aria-hidden className="absolute -right-32 top-10 h-96 w-96 rounded-full bg-lilac/70 blur-3xl" />
      <div aria-hidden className="absolute -left-40 bottom-0 h-80 w-80 rounded-full bg-accent-soft blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-32 pt-16 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
        {/* 左：文案 */}
        <div className="animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3 py-1 text-xs text-ink-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            AI 面試官・依你的職缺即時出題
          </span>

          <h1 className="mt-6 text-[2.6rem] font-bold leading-[1.15] tracking-tight sm:text-6xl sm:leading-[1.1]">
            把每一場面試，
            <br />
            都先
            <span className="relative mx-1 inline-block">
              <span className="relative z-10">練過一遍</span>
              <span aria-hidden className="absolute inset-x-0 bottom-1 z-0 h-3 bg-accent/30 sm:h-4" />
            </span>
            。
          </h1>

          <p className="mt-3 font-serif text-2xl italic text-ink-soft sm:text-3xl">
            Rehearse the interview, not just the résumé.
          </p>

          <p className="mt-6 max-w-lg text-base leading-8 text-ink-soft">
            貼上職缺描述，AI 面試官會針對職務內容出題，聽完你的回答再追問細節。
            面試結束後，你會拿到 0–100 的量化評分、逐題回饋與具體的改進建議。
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <PrimaryCta />
            <Link href="/#how" className="text-sm font-medium text-ink underline-offset-4 hover:underline">
              看看怎麼運作
            </Link>
          </div>

          <p className="mt-6 text-xs text-ink-soft">不需註冊・題數可自訂 1–10 題・全程繁體中文</p>
        </div>

        {/* 右：產品畫面示意 */}
        <div className="animate-rise relative [animation-delay:150ms]">
          <InterviewMock />
        </div>
      </div>
    </section>
  );
}

/** Hero 右側的面試畫面示意：對話泡泡 + 浮動的分數卡 */
function InterviewMock() {
  return (
    <div className="relative mx-auto max-w-md lg:max-w-none">
      <div className="rotate-[1.2deg] rounded-3xl border border-line bg-white p-5 shadow-[0_30px_60px_-20px_rgb(21_19_28/0.25)]">
        {/* 視窗標題列 */}
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-line" />
            <span className="h-2.5 w-2.5 rounded-full bg-line" />
            <span className="h-2.5 w-2.5 rounded-full bg-line" />
          </div>
          <span className="font-mono text-[11px] text-ink-soft">前端工程師・第 2 / 3 題</span>
        </div>

        <div className="space-y-3 pt-5 text-[13px] leading-6">
          <Bubble who="interviewer" tag="面試官">
            請分享一次你在電商專案中做效能優化的經驗：你怎麼找到瓶頸，結果如何？
          </Bubble>
          <Bubble who="candidate">
            我用 Lighthouse 找出首屏大圖和第三方 script 的問題，改成延遲載入後，LCP 從 4.1 秒降到 1.8 秒。
          </Bubble>
          <Bubble who="interviewer" tag="面試官・追問">
            很具體。那你怎麼確認轉換率的變化，真的是這次優化帶來的？
          </Bubble>
          {/* 打字中 */}
          <div className="flex w-fit items-center gap-1 rounded-2xl rounded-br-sm bg-ink px-4 py-3 ml-auto">
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-paper" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-paper" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-paper" />
          </div>
        </div>
      </div>

      {/* 浮動分數卡 */}
      <div className="absolute -bottom-24 -left-4 w-52 -rotate-3 rounded-2xl border border-line bg-paper p-4 shadow-xl sm:-left-10">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-soft">Overall score</p>
        <div className="mt-1 flex items-end gap-1">
          <span className="font-mono text-4xl font-medium leading-none">82</span>
          <span className="pb-1 text-xs text-ink-soft">/ 100</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full w-[82%] rounded-full bg-accent" />
        </div>
        <p className="mt-3 text-[11px] leading-5 text-ink-soft">建議：補上 A/B 測試或對照組，讓成效更有說服力。</p>
      </div>

      {/* 浮動標籤 */}
      <div className="absolute -right-3 -top-4 rotate-6 rounded-full bg-mint px-3 py-1.5 text-xs font-medium shadow-md">
        ✓ 即時追問
      </div>
    </div>
  );
}

/** 示意畫面用的對話泡泡 */
function Bubble({
  who,
  tag,
  children,
}: {
  who: "interviewer" | "candidate";
  tag?: string;
  children: React.ReactNode;
}) {
  if (who === "candidate") {
    return (
      <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-ink px-4 py-3 text-paper">{children}</div>
    );
  }
  return (
    <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-paper px-4 py-3">
      {tag && <p className="mb-1 text-[11px] font-medium text-accent">{tag}</p>}
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 特色數字條（產品規格，不是行銷數據）                                    */
/* ------------------------------------------------------------------ */

function FactStrip() {
  const facts = [
    { value: "1–10", label: "題數自訂，預設 3 題" },
    { value: "×1", label: "每題最多一次深入追問" },
    { value: "0–100", label: "總分與逐題量化評分" },
    { value: "0", label: "需要註冊的步驟" },
  ];
  return (
    <section className="border-y border-line bg-paper-deep/60">
      <div className="mx-auto grid max-w-6xl grid-cols-2 px-5 md:grid-cols-4">
        {facts.map((f, i) => (
          <div
            key={f.label}
            className={`py-8 ${i > 0 ? "md:border-l md:border-line md:pl-8" : ""} ${i % 2 === 1 ? "border-l border-line pl-6 md:pl-8" : ""}`}
          >
            <p className="font-mono text-3xl font-medium tracking-tight">{f.value}</p>
            <p className="mt-1 text-sm text-ink-soft">{f.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 功能介紹（Bento 格狀排版）                                              */
/* ------------------------------------------------------------------ */

function Features() {
  return (
    <section id="features" className="scroll-mt-16 py-24">
      <div className="mx-auto max-w-6xl px-5">
        <div className="max-w-2xl">
          <Eyebrow>Features</Eyebrow>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            不是題庫，是一位
            <span className="font-serif text-[1.15em] font-normal italic text-accent"> 會聽你說話 </span>
            的面試官。
          </h2>
          <p className="mt-4 leading-8 text-ink-soft">
            每一題都從你貼上的職缺出發；每一個回答都會被認真看待——說得模糊，就會被追問。
          </p>
        </div>

        <div className="mt-14 grid gap-4 md:grid-cols-6">
          {/* 大卡：依職缺出題 */}
          <article className="relative overflow-hidden rounded-3xl bg-ink p-8 text-paper md:col-span-4">
            <FeatureIndex n="01" inverted />
            <h3 className="mt-6 text-2xl font-bold">依職缺描述客製出題</h3>
            <p className="mt-3 max-w-md leading-7 text-paper/70">
              技能需求、工作職責、團隊情境都會被讀進去。技術題與行為題交錯出現，難度循序漸進，
              貼近你真正會遇到的那場面試。
            </p>
            {/* 裝飾：職缺關鍵字 */}
            <div className="mt-8 flex flex-wrap gap-2">
              {["React", "Next.js", "TypeScript", "效能優化", "跨部門協作", "電商"].map((k) => (
                <span key={k} className="rounded-full border border-paper/20 px-3 py-1 text-xs text-paper/80">
                  {k}
                </span>
              ))}
            </div>
            <div aria-hidden className="absolute -bottom-20 -right-20 h-60 w-60 rounded-full bg-accent/30 blur-3xl" />
          </article>

          {/* 小卡：追問 */}
          <article className="rounded-3xl bg-accent-soft p-8 md:col-span-2">
            <FeatureIndex n="02" />
            <h3 className="mt-6 text-xl font-bold">像真人一樣追問</h3>
            <p className="mt-3 leading-7 text-ink-soft">
              回答缺少細節或例子時，面試官會針對你剛說的內容追問一次，逼你把故事講完整。
            </p>
          </article>

          {/* 小卡：量化評分 */}
          <article className="rounded-3xl bg-lilac p-8 md:col-span-2">
            <FeatureIndex n="03" />
            <h3 className="mt-6 text-xl font-bold">量化評分</h3>
            <p className="mt-3 leading-7 text-ink-soft">
              總分與每一題都用 0–100 分評估，追問的表現也會算進該題分數。
            </p>
          </article>

          {/* 中卡：逐題建議 */}
          <article className="rounded-3xl border border-line bg-white p-8 md:col-span-4">
            <FeatureIndex n="04" />
            <h3 className="mt-6 text-xl font-bold">逐題回饋，連追問都有建議</h3>
            <p className="mt-3 max-w-lg leading-7 text-ink-soft">
              每一題都告訴你哪裡做得好、哪裡可以更好；被追問的地方，也會有獨立的評語與「下次可以怎麼答」。
            </p>
            <div className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
              <span className="font-medium">建議：</span>
              用「問題 → 分析方法 → 實作 → 量化成果」的結構回答，讓面試官一次聽懂你的貢獻。
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function FeatureIndex({ n, inverted = false }: { n: string; inverted?: boolean }) {
  return (
    <span className={`font-mono text-sm ${inverted ? "text-accent" : "text-ink/50"}`}>{n}</span>
  );
}

/* ------------------------------------------------------------------ */
/* 使用流程                                                              */
/* ------------------------------------------------------------------ */

function HowItWorks() {
  const steps = [
    {
      title: "貼上職缺描述",
      body: "從求職網站複製職缺內容貼上，選擇想練幾題（不填就是 3 題）。",
    },
    {
      title: "回答問題、接受追問",
      body: "面試官一次問一題，聽完你的回答後，決定要追問還是進入下一題。",
    },
    {
      title: "拿到評分與建議",
      body: "面試結束立即產生報告：總分、亮點、改進方向，以及每一題的具體建議。",
    },
  ];
  return (
    <section id="how" className="scroll-mt-16 border-t border-line py-24">
      <div className="mx-auto max-w-6xl px-5">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">三個步驟，十分鐘練完一場。</h2>
          </div>
          <PrimaryCta>現在就試試</PrimaryCta>
        </div>

        <ol className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="bg-paper p-8">
              <span className="font-serif text-6xl italic leading-none text-accent">{i + 1}</span>
              <h3 className="mt-6 text-lg font-bold">{s.title}</h3>
              <p className="mt-2 leading-7 text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 評分報告示意（深色區塊）                                                */
/* ------------------------------------------------------------------ */

function ReportPreview() {
  return (
    <section id="report" className="scroll-mt-16 bg-ink py-24 text-paper">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-2">
        <div>
          <Eyebrow>The report</Eyebrow>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            一份讀得懂、
            <br />
            <span className="font-serif text-[1.15em] font-normal italic text-accent">用得上</span>
            的面試報告。
          </h2>
          <p className="mt-5 max-w-md leading-8 text-paper/70">
            不只告訴你幾分，更告訴你為什麼、以及下一次怎麼做得更好。
          </p>
          <ul className="mt-8 space-y-4">
            {[
              "總分 0–100 與一段整體表現總結",
              "條列的表現亮點與改進建議",
              "每一題的分數、評語與「可以怎麼答」",
              "被追問的地方，獨立給評語與建議",
            ].map((t) => (
              <li key={t} className="flex gap-3 text-paper/90">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* 報告示意卡 */}
        <div className="rounded-3xl bg-paper p-6 text-ink shadow-2xl sm:p-8">
          <div className="flex items-center gap-5">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              {/* 圓形進度環：78 分 */}
              <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--color-line)" strokeWidth="3" />
                <circle
                  cx="18"
                  cy="18"
                  r="15.9"
                  fill="none"
                  stroke="var(--color-accent)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="78 100"
                />
              </svg>
              <span className="font-mono text-3xl font-medium">78</span>
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-soft">Sample report</p>
              <p className="mt-1 text-sm leading-6 text-ink-soft">
                具備實務經驗，能以數據說明成果；技術細節與驗證方法可再深入。
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-mint p-4">
              <p className="font-medium">亮點</p>
              <p className="mt-1 leading-6 text-ink-soft">用數據描述成果</p>
            </div>
            <div className="rounded-xl bg-accent-soft p-4">
              <p className="font-medium">改進</p>
              <p className="mt-1 leading-6 text-ink-soft">補上驗證流程</p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-line p-4 text-sm">
            <div className="flex items-start justify-between gap-3">
              <p className="font-medium">1. 分享一次效能優化的經驗</p>
              <span className="shrink-0 rounded-full bg-paper-deep px-2 py-0.5 font-mono text-xs">72</span>
            </div>
            <div className="mt-3 border-l-2 border-line pl-3">
              <p className="text-xs font-medium text-ink-soft">追問</p>
              <p className="mt-1 leading-6 text-ink-soft">怎麼確認成效來自這次優化？</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 常見問題（使用原生 <details>，不需要 JavaScript 就能展開收合）            */
/* ------------------------------------------------------------------ */

function Faq() {
  const items = [
    {
      q: "需要註冊或付費嗎？",
      a: "不需要註冊，打開面試頁、貼上職缺描述就能直接開始。",
    },
    {
      q: "我的回答會被保存嗎？",
      a: "面試對話只保存在你目前的瀏覽器分頁中，重新整理或離開頁面就會清除。為了產生題目與回饋，你的職缺描述與回答會傳送給 OpenAI 處理。",
    },
    {
      q: "可以練幾題？",
      a: "每場可自訂 1–10 道主問題，沒有填寫時預設為 3 題。每一題最多會被追問一次，追問不算在題數內。",
    },
    {
      q: "評分可以當作真實面試的結果嗎？",
      a: "評分與建議由 AI 產生，適合用來找出回答的盲點與練習方向，但不代表任何企業的實際錄取標準。",
    },
  ];
  return (
    <section id="faq" className="scroll-mt-16 py-24">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <Eyebrow>FAQ</Eyebrow>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">常見問題</h2>
        </div>
        <div className="divide-y divide-line border-y border-line">
          {items.map((item) => (
            <details key={item.q} className="group py-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium [&::-webkit-details-marker]:hidden">
                {item.q}
                <span
                  aria-hidden
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-ink-soft transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-2xl leading-8 text-ink-soft">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 結尾 CTA                                                             */
/* ------------------------------------------------------------------ */

function FinalCta() {
  return (
    <section className="px-5 pb-24">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-accent px-8 py-16 text-center text-white sm:py-20">
        <div aria-hidden className="absolute -left-10 -top-10 h-48 w-48 rounded-full bg-white/15 blur-2xl" />
        <div aria-hidden className="absolute -bottom-16 -right-10 h-64 w-64 rounded-full bg-ink/20 blur-3xl" />
        <p className="relative font-serif text-2xl italic text-white/80">Your next interview starts here.</p>
        <h2 className="relative mt-3 text-3xl font-bold tracking-tight sm:text-5xl">下一場面試，先在這裡練。</h2>
        <div className="relative mt-10">
          <Link
            href="/interview"
            className="group inline-flex items-center gap-2 rounded-full bg-ink px-7 py-4 font-medium text-paper transition-transform hover:-translate-y-0.5"
          >
            開始模擬面試
            <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
