/**
 * 三種履歷範本：經典（Classic）、現代（Modern）、簡約（Minimal）
 *
 * 三個範本吃的是同一份 ResumeData，只是排版不同。
 * 每個範本都填滿外層的 A4 頁面（210mm × 297mm，見 app/resume/page.tsx 的 A4Page），
 * 沒有資料的區塊會自動隱藏。
 */
import type { ResumeData } from "@/lib/resume";

export type TemplateId = "classic" | "modern" | "minimal";

export const TEMPLATES: { id: TemplateId; name: string; description: string }[] = [
  { id: "classic", name: "經典專業", description: "單欄、襯線字、黑白配色，適合金融、法務、公部門等傳統產業" },
  { id: "modern", name: "現代雙欄", description: "深色側欄放聯絡資訊與技能，資訊一目了然，適合科技與商業職務" },
  { id: "minimal", name: "簡約時間軸", description: "大量留白、時間軸排列經歷，適合設計、行銷與創意相關職務" },
];

export function ResumeTemplate({ id, data }: { id: TemplateId; data: ResumeData }) {
  if (id === "modern") return <ModernTemplate data={data} />;
  if (id === "minimal") return <MinimalTemplate data={data} />;
  return <ClassicTemplate data={data} />;
}

/* ------------------------------------------------------------------ */
/* 共用小工具                                                           */
/* ------------------------------------------------------------------ */

/** 取出有填寫的聯絡資訊，依固定順序排列 */
function contactItems(data: ResumeData) {
  const { email, phone, location, link } = data.contacts;
  return [
    { label: "電話", value: phone },
    { label: "Email", value: email },
    { label: "地區", value: location },
    { label: "連結", value: link },
  ].filter((c) => c.value);
}

/** 學歷的一行說明：「資訊管理系・學士」 */
function educationLine(e: ResumeData["educations"][number]) {
  return [e.major, e.degree].filter(Boolean).join("・");
}

/* ------------------------------------------------------------------ */
/* 1. 經典專業：置中標題、襯線字、細線分隔                                  */
/* ------------------------------------------------------------------ */

const SERIF = '"Noto Serif TC", "Songti TC", "PMingLiU", "Times New Roman", serif';

function ClassicTemplate({ data }: { data: ResumeData }) {
  return (
    <div className="h-full bg-white px-[18mm] py-[16mm] text-[12.5px] leading-[1.65] text-neutral-900" style={{ fontFamily: SERIF }}>
      <header className="text-center">
        <h1 className="text-[30px] font-bold tracking-[0.15em]">{data.name}</h1>
        <p className="mt-1 text-[14px] tracking-[0.1em] text-neutral-600">{data.title}</p>
        <p className="mt-3 text-[11.5px] text-neutral-700">
          {contactItems(data).map((c) => c.value).join("　｜　")}
        </p>
        {data.preferences.length > 0 && (
          <p className="mt-1 text-[11px] text-neutral-500">{data.preferences.join("　・　")}</p>
        )}
      </header>

      <ClassicSection title="個人簡介" show={!!data.summary}>
        <p className="text-justify">{data.summary}</p>
      </ClassicSection>

      <ClassicSection title="工作經歷" show={data.experiences.length > 0}>
        <div className="space-y-3">
          {data.experiences.map((e, i) => (
            <div key={i}>
              <div className="flex items-baseline justify-between gap-4">
                <p className="font-bold">{e.company}</p>
                <p className="shrink-0 text-[11.5px] text-neutral-600">{e.period}</p>
              </div>
              <p className="italic text-neutral-700">{e.role}</p>
              {e.bullets.length > 0 && (
                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                  {e.bullets.map((b, j) => <li key={j}>{b}</li>)}
                </ul>
              )}
            </div>
          ))}
        </div>
      </ClassicSection>

      <ClassicSection title="學歷" show={data.educations.length > 0}>
        <div className="space-y-1.5">
          {data.educations.map((e, i) => (
            <div key={i} className="flex items-baseline justify-between gap-4">
              <p>
                <span className="font-bold">{e.school}</span>
                <span className="text-neutral-700">　{educationLine(e)}</span>
              </p>
              <p className="shrink-0 text-[11.5px] text-neutral-600">{e.period}</p>
            </div>
          ))}
        </div>
      </ClassicSection>

      <ClassicSection title="專案作品" show={data.projects.length > 0}>
        <div className="space-y-1">
          {data.projects.map((p, i) => (
            <p key={i}><span className="font-bold">{p.name}</span>：{p.description}</p>
          ))}
        </div>
      </ClassicSection>

      <ClassicSection
        title="技能與資格"
        show={data.skills.length + data.languages.length + data.certifications.length > 0}
      >
        <dl className="grid grid-cols-[5.5em_1fr] gap-y-1">
          {data.skills.length > 0 && (<><dt className="font-bold">專業技能</dt><dd>{data.skills.join("、")}</dd></>)}
          {data.languages.length > 0 && (
            <><dt className="font-bold">語言能力</dt><dd>{data.languages.map((l) => `${l.language}（${l.level}）`).join("、")}</dd></>
          )}
          {data.certifications.length > 0 && (<><dt className="font-bold">證照</dt><dd>{data.certifications.join("、")}</dd></>)}
        </dl>
      </ClassicSection>

      <ClassicSection title="其他經歷" show={data.extras.length > 0}>
        <ul className="list-disc space-y-0.5 pl-5">
          {data.extras.map((x, i) => <li key={i}>{x}</li>)}
        </ul>
      </ClassicSection>
    </div>
  );
}

function ClassicSection({ title, show, children }: { title: string; show: boolean; children: React.ReactNode }) {
  if (!show) return null;
  return (
    <section className="mt-5">
      <h2 className="border-b border-neutral-800 pb-1 text-[14px] font-bold tracking-[0.3em]">{title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2. 現代雙欄：左側深藍側欄 + 右側主內容，青綠色強調                          */
/* ------------------------------------------------------------------ */

const MODERN_ACCENT = "#2a8a8f";

function ModernTemplate({ data }: { data: ResumeData }) {
  return (
    <div className="grid h-full grid-cols-[70mm_1fr] bg-white text-[12px] leading-[1.6] text-slate-800">
      {/* 側欄 */}
      <aside className="flex flex-col gap-6 bg-[#1e2a44] px-[8mm] py-[14mm] text-white">
        <div>
          <h1 className="text-[26px] font-bold leading-tight">{data.name}</h1>
          <p className="mt-2 text-[13px] font-medium" style={{ color: "#7fd3d6" }}>{data.title}</p>
        </div>

        <ModernSideBlock title="聯絡資訊" show>
          <ul className="space-y-2">
            {contactItems(data).map((c) => (
              <li key={c.label}>
                <p className="text-[10px] uppercase tracking-wider text-white/50">{c.label}</p>
                <p className="break-all">{c.value}</p>
              </li>
            ))}
          </ul>
        </ModernSideBlock>

        <ModernSideBlock title="專業技能" show={data.skills.length > 0}>
          <div className="flex flex-wrap gap-1.5">
            {data.skills.map((s) => (
              <span key={s} className="rounded bg-white/10 px-2 py-0.5 text-[11px]">{s}</span>
            ))}
          </div>
        </ModernSideBlock>

        <ModernSideBlock title="語言能力" show={data.languages.length > 0}>
          <ul className="space-y-1">
            {data.languages.map((l, i) => (
              <li key={i} className="flex justify-between gap-2">
                <span>{l.language}</span><span className="text-white/60">{l.level}</span>
              </li>
            ))}
          </ul>
        </ModernSideBlock>

        <ModernSideBlock title="證照" show={data.certifications.length > 0}>
          <ul className="space-y-1">{data.certifications.map((c) => <li key={c}>{c}</li>)}</ul>
        </ModernSideBlock>

        <ModernSideBlock title="求職條件" show={data.preferences.length > 0}>
          <ul className="space-y-1 text-white/80">{data.preferences.map((p) => <li key={p}>{p}</li>)}</ul>
        </ModernSideBlock>
      </aside>

      {/* 主內容 */}
      <main className="flex flex-col gap-5 px-[9mm] py-[14mm]">
        <ModernSection title="個人簡介" show={!!data.summary}>
          <p className="text-justify">{data.summary}</p>
        </ModernSection>

        <ModernSection title="工作經歷" show={data.experiences.length > 0}>
          <div className="space-y-3.5">
            {data.experiences.map((e, i) => (
              <div key={i}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[13px] font-bold">{e.role}</p>
                  <p className="shrink-0 text-[11px] text-slate-500">{e.period}</p>
                </div>
                <p className="font-medium" style={{ color: MODERN_ACCENT }}>{e.company}</p>
                {e.bullets.length > 0 && (
                  <ul className="mt-1 space-y-0.5">
                    {e.bullets.map((b, j) => (
                      <li key={j} className="flex gap-2">
                        <span className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full" style={{ background: MODERN_ACCENT }} />
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </ModernSection>

        <ModernSection title="學歷" show={data.educations.length > 0}>
          <div className="space-y-2">
            {data.educations.map((e, i) => (
              <div key={i} className="flex items-baseline justify-between gap-3">
                <div>
                  <p className="font-bold">{e.school}</p>
                  <p className="text-slate-600">{educationLine(e)}</p>
                </div>
                <p className="shrink-0 text-[11px] text-slate-500">{e.period}</p>
              </div>
            ))}
          </div>
        </ModernSection>

        <ModernSection title="專案作品" show={data.projects.length > 0}>
          <div className="space-y-1.5">
            {data.projects.map((p, i) => (
              <div key={i}>
                <p className="font-bold">{p.name}</p>
                <p className="text-slate-600">{p.description}</p>
              </div>
            ))}
          </div>
        </ModernSection>

        <ModernSection title="其他經歷" show={data.extras.length > 0}>
          <ul className="space-y-0.5">{data.extras.map((x, i) => <li key={i}>・{x}</li>)}</ul>
        </ModernSection>
      </main>
    </div>
  );
}

function ModernSideBlock({ title, show, children }: { title: string; show: boolean; children: React.ReactNode }) {
  if (!show) return null;
  return (
    <section>
      <h2 className="mb-2 border-b border-white/20 pb-1 text-[11px] font-bold tracking-[0.2em] text-white/70">{title}</h2>
      {children}
    </section>
  );
}

function ModernSection({ title, show, children }: { title: string; show: boolean; children: React.ReactNode }) {
  if (!show) return null;
  return (
    <section>
      <h2 className="mb-2 flex items-center gap-2 text-[14px] font-bold text-[#1e2a44]">
        <span className="h-3.5 w-1 rounded-full" style={{ background: MODERN_ACCENT }} />
        {title}
      </h2>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3. 簡約時間軸：大標題、左欄標籤 + 右欄內容、經歷以時間軸排列                  */
/* ------------------------------------------------------------------ */

const MINIMAL_ACCENT = "#d9572b";

function MinimalTemplate({ data }: { data: ResumeData }) {
  return (
    <div className="h-full bg-white px-[16mm] py-[15mm] text-[12px] leading-[1.65] text-neutral-800">
      <header>
        <h1 className="text-[34px] font-light tracking-tight text-neutral-900">{data.name}</h1>
        <p className="mt-0.5 text-[14px] font-medium" style={{ color: MINIMAL_ACCENT }}>{data.title}</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-neutral-500">
          {contactItems(data).map((c) => <span key={c.label}>{c.value}</span>)}
        </div>
        <div className="mt-4 h-px w-full bg-neutral-200">
          <div className="h-px w-16" style={{ background: MINIMAL_ACCENT }} />
        </div>
      </header>

      <div className="mt-5 space-y-5">
        <MinimalRow title="簡介" show={!!data.summary}>
          <p className="text-justify">{data.summary}</p>
          {data.preferences.length > 0 && (
            <p className="mt-1.5 text-[11px] text-neutral-500">{data.preferences.join("　/　")}</p>
          )}
        </MinimalRow>

        <MinimalRow title="經歷" show={data.experiences.length > 0}>
          {/* 時間軸：左側細線 + 圓點 */}
          <ol className="relative space-y-3.5 border-l border-neutral-200 pl-4">
            {data.experiences.map((e, i) => (
              <li key={i} className="relative">
                <span
                  className="absolute -left-[20.5px] top-[0.45em] h-2 w-2 rounded-full border-2 bg-white"
                  style={{ borderColor: MINIMAL_ACCENT }}
                />
                <p className="text-[10.5px] tracking-wide text-neutral-400">{e.period}</p>
                <p><span className="font-semibold text-neutral-900">{e.role}</span><span className="text-neutral-500">　{e.company}</span></p>
                {e.bullets.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-neutral-700">
                    {e.bullets.map((b, j) => <li key={j}>— {b}</li>)}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </MinimalRow>

        <MinimalRow title="學歷" show={data.educations.length > 0}>
          <div className="space-y-1.5">
            {data.educations.map((e, i) => (
              <div key={i}>
                <p className="text-[10.5px] tracking-wide text-neutral-400">{e.period}</p>
                <p><span className="font-semibold text-neutral-900">{e.school}</span><span className="text-neutral-500">　{educationLine(e)}</span></p>
              </div>
            ))}
          </div>
        </MinimalRow>

        <MinimalRow title="專案" show={data.projects.length > 0}>
          <div className="space-y-1">
            {data.projects.map((p, i) => (
              <p key={i}><span className="font-semibold text-neutral-900">{p.name}</span><span className="text-neutral-600">　{p.description}</span></p>
            ))}
          </div>
        </MinimalRow>

        <MinimalRow title="技能" show={data.skills.length > 0}>
          <p className="text-neutral-700">{data.skills.join("　·　")}</p>
        </MinimalRow>

        <MinimalRow title="語言" show={data.languages.length > 0}>
          <p className="text-neutral-700">{data.languages.map((l) => `${l.language} ${l.level}`).join("　·　")}</p>
        </MinimalRow>

        <MinimalRow title="證照" show={data.certifications.length > 0}>
          <p className="text-neutral-700">{data.certifications.join("　·　")}</p>
        </MinimalRow>

        <MinimalRow title="其他" show={data.extras.length > 0}>
          <ul className="space-y-0.5 text-neutral-700">{data.extras.map((x, i) => <li key={i}>— {x}</li>)}</ul>
        </MinimalRow>
      </div>
    </div>
  );
}

function MinimalRow({ title, show, children }: { title: string; show: boolean; children: React.ReactNode }) {
  if (!show) return null;
  return (
    <section className="grid grid-cols-[22mm_1fr] gap-4">
      <h2 className="pt-[1px] text-[11px] font-semibold tracking-[0.3em] text-neutral-400">{title}</h2>
      <div>{children}</div>
    </section>
  );
}
