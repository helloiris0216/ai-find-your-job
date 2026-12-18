/**
 * 首頁（/）：產品 Landing Page
 *
 * 網站有兩大服務：履歷產生器（/resume）與模擬面試（/interview），首頁依「先寫履歷、再練面試」的順序介紹。
 *
 * 區塊順序：
 *   Hero（主標 + 兩個服務的 CTA + 履歷與面試畫面示意）
 *   → 特色數字條 → 履歷產生器（#resume）→ 模擬面試功能（#features）→ 能力分析亮點（#abilities）
 *   → 使用流程（#how）→ 評分報告示意（#report）→ 常見問題（#faq）→ 結尾 CTA
 *
 * 這是 Server Component（沒有 "use client"），內容是靜態的，會在伺服器先渲染好，載入快、對 SEO 友善。
 * 頁面上的履歷、面試對話與分數都是「示意畫面」（虛構人物），不是真實使用者資料。
 */
import Link from "next/link";
import { AbilityMeters } from "@/components/interview/charts";
import { ResumeTemplate, TEMPLATES, type TemplateId } from "@/components/resume/templates";
import { ABILITIES, type Ability } from "@/lib/interview";
import type { ResumeData } from "@/lib/resume";

export default function Landing() {
  return (
    <main>
      <Hero />
      <FactStrip />
      <ResumeShowcase />
      <Features />
      <AbilityHighlight />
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

/** 主要 CTA 按鈕（橘色）：預設進入面試服務，可用 href 指定其他頁面 */
function PrimaryCta({ children = "免費開始模擬面試", href = "/interview" }: { children?: React.ReactNode; href?: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-[15px] font-medium text-white shadow-[0_8px_24px_-8px_rgb(255_91_46/0.6)] transition-all hover:-translate-y-0.5 hover:bg-ink hover:shadow-none"
    >
      {children}
      <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
    </Link>
  );
}

/** 次要 CTA 按鈕（深色） */
function SecondaryCta({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[15px] font-medium text-paper transition-all hover:-translate-y-0.5"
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
          {/* 新功能公告：點擊跳到能力分析區塊 */}
          <Link
            href="/#abilities"
            className="group inline-flex items-center gap-2 rounded-full border border-line bg-white/70 py-1 pl-1 pr-3 text-xs text-ink-soft transition hover:border-ink"
          >
            <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-paper">NEW</span>
            面試結束後，用圖表看懂你的六大能力
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
          </Link>

          <h1 className="mt-6 text-[2.05rem] font-bold leading-[1.15] tracking-tight sm:text-[3.4rem] sm:leading-[1.12]">
            寫好履歷、練好面試，
            <br />
            理想工作
            <span className="relative mx-1 inline-block">
              <span className="relative z-10">職日可待</span>
              <span aria-hidden className="absolute inset-x-0 bottom-1 z-0 h-3 bg-accent/30 sm:h-4" />
            </span>
            。
          </h1>

          <p className="mt-3 font-serif text-2xl italic text-ink-soft sm:text-3xl">
            Résumé ready. Interview ready.
          </p>

          <p className="mt-6 max-w-lg text-base leading-8 text-ink-soft">
            回答幾個問題，AI 幫你寫好一頁式 A4 履歷，還能套用不同風格的版型；
            接著貼上職缺描述，和會追問的 AI 面試官練一場，拿到量化評分與能力分析。
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <PrimaryCta href="/resume">免費製作履歷</PrimaryCta>
            <SecondaryCta href="/interview">開始模擬面試</SecondaryCta>
          </div>

          <p className="mt-6 text-xs text-ink-soft">不需註冊・履歷可存成 PDF・全程繁體中文</p>
        </div>

        {/* 右：產品畫面示意（後方一張履歷 + 前方面試對話） */}
        <div className="animate-rise relative [animation-delay:150ms]">
          {/* 後方的履歷（只在寬螢幕顯示，避免手機上太擠） */}
          <div aria-hidden className="absolute -left-14 -top-16 hidden -rotate-6 rounded-md shadow-xl ring-1 ring-line lg:block">
            <ResumeThumb id="modern" scale={0.3} />
          </div>
          <div className="relative">
            <InterviewMock />
          </div>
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
    { value: "A4", label: "一頁式履歷，可存成 PDF" },
    { value: "1–10", label: "面試題數自訂，預設 3 題" },
    { value: "6", label: "項能力分析圖表" },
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
/* 履歷產生器：說明 + 不同風格的履歷縮圖（使用真正的履歷範本元件）              */
/* ------------------------------------------------------------------ */

/** 示意履歷（虛構人物，與履歷產生器的「填入範例資料」為同一人） */
const SAMPLE_RESUME: ResumeData = {
  name: "林曉安",
  title: "前端工程師",
  contacts: { email: "xiaoan.lin@example.com", phone: "0912-345-678", location: "台北市", link: "github.com/xiaoan-dev" },
  summary:
    "具 3–5 年前端開發經驗，熟悉 React、Next.js 與 TypeScript，曾負責電商前台重構與後台系統開發。重視使用者體驗與資料導向決策，期望在產品團隊持續投入前端架構與效能優化。",
  preferences: ["年資：3–5 年", "全職", "可上班：一個月內"],
  experiences: [
    {
      company: "好物電商股份有限公司",
      role: "前端工程師",
      period: "2022.03 – 至今",
      bullets: [
        "主導電商網站前台重構，運用 Next.js 改版首頁與商品頁。",
        "優化頁面效能，將 LCP 從 4.1 秒降至 1.8 秒，轉換率提升約 8%。",
        "建立共用元件庫，提供 3 個團隊使用。",
        "指導 2 位新進工程師。",
      ],
    },
    {
      company: "雲端軟體有限公司",
      role: "初階前端工程師",
      period: "2020.07 – 2022.02",
      bullets: ["以 React 與 TypeScript 開發後台管理系統。", "導入單元測試，覆蓋率從 20% 提升至 70%。"],
    },
  ],
  educations: [{ school: "國立台灣科技大學", degree: "學士", major: "資訊管理系", period: "2016.09 – 2020.06" }],
  skills: ["React", "Next.js", "TypeScript", "JavaScript", "HTML/CSS", "Tailwind CSS", "Jest", "Git"],
  languages: [{ language: "中文", level: "母語" }, { language: "英文", level: "流利" }],
  certifications: ["AWS Certified Cloud Practitioner"],
  projects: [{ name: "開源 React 表單套件", description: "處理複雜表單驗證的開源套件，GitHub 300+ 星。" }],
  extras: ["2023 公司黑客松第一名"],
};

const A4_WIDTH_PX = 793.7; // 210mm
const A4_HEIGHT_PX = 1122.5; // 297mm

/** 縮小版的 A4 履歷：用 transform 縮放，外層設定縮放後的實際尺寸 */
function ResumeThumb({ id, scale }: { id: TemplateId; scale: number }) {
  return (
    <div className="overflow-hidden rounded-md bg-white" style={{ width: A4_WIDTH_PX * scale, height: A4_HEIGHT_PX * scale }}>
      <div className="h-[297mm] w-[210mm] origin-top-left" style={{ transform: `scale(${scale})` }}>
        <ResumeTemplate id={id} data={SAMPLE_RESUME} />
      </div>
    </div>
  );
}

function ResumeShowcase() {
  const points = [
    { title: "跟著題目填就好", body: "基本資料、經歷、學歷、技能逐題填寫，年資、學位、語言程度用下拉選單選。" },
    { title: "AI 幫你把話說好", body: "自動撰寫個人簡介，把工作內容改寫成「動詞開頭、有數字」的成果條列。" },
    { title: "事實資料不被改寫", body: "姓名、聯絡方式、公司、學校與日期直接照你填的內容，AI 不會更動。" },
    { title: "換風格、存 PDF", body: "同一份內容套用不同風格版型，一頁 A4 排好，直接列印或存成 PDF。" },
  ];
  // 縮圖的擺放角度：左右兩張微微傾斜，中間那張放大，營造「挑選版型」的感覺
  const tilt = ["md:-rotate-3 md:translate-y-6", "md:z-10 md:scale-105", "md:rotate-3 md:translate-y-6"];

  return (
    <section id="resume" className="scroll-mt-16 py-24">
      <div className="mx-auto max-w-6xl px-5">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-end">
          <div>
            <Eyebrow>Resume builder</Eyebrow>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              回答幾個問題，
              <br />
              履歷就
              <span className="font-serif text-[1.15em] font-normal italic text-accent"> 寫好了 </span>。
            </h2>
            <p className="mt-4 max-w-md leading-8 text-ink-soft">
              不知道履歷該寫什麼？我們整理了履歷最常見的題目，你只要回答，排版與文字潤飾交給 AI。
            </p>
            <div className="mt-8">
              <PrimaryCta href="/resume">免費製作履歷</PrimaryCta>
            </div>
          </div>

          <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {points.map((pt, i) => (
              <li key={pt.title}>
                <span className="font-mono text-sm text-accent">0{i + 1}</span>
                <h3 className="mt-1 font-bold">{pt.title}</h3>
                <p className="mt-1 text-sm leading-7 text-ink-soft">{pt.body}</p>
              </li>
            ))}
          </ul>
        </div>

        {/* 不同風格的履歷縮圖：手機上可左右滑動 */}
        <div className="mt-16 rounded-[2rem] bg-paper-deep/70 px-4 pb-10 pt-12 sm:px-8">
          <div className="-mx-4 flex snap-x gap-6 overflow-x-auto px-4 pb-4 md:mx-0 md:justify-center md:gap-8 md:overflow-visible md:px-0">
            {TEMPLATES.map((t, i) => (
              <figure key={t.id} className="shrink-0 snap-center">
                {/* 只傾斜縮圖本身，下方文字保持水平 */}
                <div className={`shadow-[0_24px_50px_-20px_rgb(21_19_28/0.35)] ring-1 ring-line ${tilt[i]}`}>
                  <ResumeThumb id={t.id} scale={0.34} />
                </div>
                <figcaption className="mt-10 text-center">
                  <p className="text-sm font-bold">{t.name}</p>
                  <p className="mx-auto mt-1 max-w-[16rem] text-xs leading-5 text-ink-soft">{t.description}</p>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-ink-soft">＊示意履歷（虛構人物），實際內容依你填寫的資料產生</p>
        </div>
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
          <Eyebrow>Mock interview</Eyebrow>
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
/* 能力分析亮點：直接使用面試結果頁的同一個圖表元件，搭配示意資料              */
/* ------------------------------------------------------------------ */

/** 示意資料（虛構，對應 Hero 中前端工程師的面試情境），標籤與順序取自 ABILITIES */
const SAMPLE_ABILITY_DATA: Record<Ability["key"], [number, string]> = {
  knowledge: [84, "熟悉 Next.js 與 Web Vitals，能說明各項優化手法。"],
  problemSolving: [78, "能先量測找出瓶頸，再選擇對應的解法。"],
  communication: [72, "表達清楚，但部分技術細節可再說得更白話。"],
  structure: [61, "常先講做法才講背景，建議先講結論。"],
  evidence: [88, "用 LCP、轉換率等具體數字佐證成果。"],
  fit: [80, "電商與效能優化經驗，和職缺需求高度相符。"],
};
const SAMPLE_ABILITIES: Ability[] = ABILITIES.map((a) => ({
  key: a.key,
  label: a.label,
  score: SAMPLE_ABILITY_DATA[a.key][0],
  comment: SAMPLE_ABILITY_DATA[a.key][1],
}));

function AbilityHighlight() {
  return (
    <section id="abilities" className="scroll-mt-16 border-t border-line bg-paper-deep/50 py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-[1fr_1.25fr]">
        {/* 左：文案 */}
        <div>
          <div className="flex items-center gap-3">
            <Eyebrow>Ability insights</Eyebrow>
            <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-paper">NEW</span>
          </div>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            一張圖，看懂你的
            <br />
            <span className="font-serif text-[1.15em] font-normal italic text-accent">強項</span>與
            <span className="font-serif text-[1.15em] font-normal italic text-accent">盲點</span>。
          </h2>
          <p className="mt-5 max-w-md leading-8 text-ink-soft">
            面試結束後，AI 會綜合你的每一個回答與追問，從六個面向替你打分，並用一句話說明原因。
            不用再猜「我到底哪裡不夠好」——分數最低的那一項，就是下一次練習的重點。
          </p>

          <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {ABILITIES.map((a) => (
              <li key={a.key} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {a.label}
              </li>
            ))}
          </ul>

          <div className="mt-10">
            <PrimaryCta>測測我的能力</PrimaryCta>
          </div>
        </div>

        {/* 右：實際的能力分析圖表（示意資料） */}
        <div className="relative">
          <div className="rounded-3xl bg-white p-6 shadow-[0_30px_60px_-25px_rgb(21_19_28/0.3)] ring-1 ring-line sm:p-8">
            <AbilityMeters abilities={SAMPLE_ABILITIES} />
          </div>
          <p className="mt-3 text-right text-xs text-ink-soft">＊示意資料，實際分數依你的面試回答而定</p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 使用流程                                                              */
/* ------------------------------------------------------------------ */

function HowItWorks() {
  const steps = [
    {
      tag: "履歷",
      title: "回答履歷題目",
      body: "跟著題目填寫經歷、學歷與技能，AI 幫你寫好簡介與成果條列。",
    },
    {
      tag: "履歷",
      title: "挑風格、存 PDF",
      body: "同一份內容套用不同風格版型，選好後直接列印或存成 PDF 投遞。",
    },
    {
      tag: "面試",
      title: "貼上職缺、開始面試",
      body: "面試官依職缺出題，聽完回答再決定追問或進入下一題。",
    },
    {
      tag: "面試",
      title: "看評分與能力分析",
      body: "拿到總分、逐題建議與六大能力圖表，知道下一次該加強什麼。",
    },
  ];
  return (
    <section id="how" className="scroll-mt-16 border-t border-line py-24">
      <div className="mx-auto max-w-6xl px-5">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">從履歷到面試，四步準備好。</h2>
          </div>
          <PrimaryCta href="/resume">從履歷開始</PrimaryCta>
        </div>

        <ol className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="bg-paper p-8">
              <div className="flex items-start justify-between">
                <span className="font-serif text-6xl italic leading-none text-accent">{i + 1}</span>
                <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-ink-soft">{s.tag}</span>
              </div>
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
              "六大能力分析圖表：專業知識、問題解決、溝通表達…",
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
      a: "不需要註冊，打開履歷產生器或模擬面試頁就能直接開始。",
    },
    {
      q: "AI 會不會亂寫我的履歷內容？",
      a: "姓名、聯絡方式、公司、學校與日期都直接使用你填寫的內容，AI 不會更動。AI 只負責潤飾文字，例如撰寫個人簡介、把工作內容整理成條列，並被要求不能加入你沒提供的數字或經歷。送出前仍建議你自己再確認一次。",
    },
    {
      q: "履歷可以下載嗎？",
      a: "可以。履歷以一頁 A4 排版，選好風格後按「列印／存成 PDF」，在列印視窗選擇「另存為 PDF」即可下載。",
    },
    {
      q: "我的資料會被保存嗎？",
      a: "履歷表單的草稿只存在你這台裝置的瀏覽器中；面試對話則只保存在目前的分頁，重新整理或離開就會清除。為了產生履歷文字、面試題目與回饋，你填寫的內容會傳送給 OpenAI 處理。",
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
        <p className="relative font-serif text-2xl italic text-white/80">Your next job is just around the corner.</p>
        <h2 className="relative mt-3 text-3xl font-bold tracking-tight sm:text-5xl">下一份好工作，職日可待。</h2>
        <div className="relative mt-10 flex flex-wrap justify-center gap-3">
          <Link
            href="/resume"
            className="group inline-flex items-center gap-2 rounded-full bg-white px-7 py-4 font-medium text-ink transition-transform hover:-translate-y-0.5"
          >
            免費製作履歷
            <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
          </Link>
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
