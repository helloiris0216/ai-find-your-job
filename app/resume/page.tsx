/**
 * 履歷產生器頁面（/resume）
 *
 * 【兩個階段】
 *   form   → 使用者回答履歷問題（輸入欄位 + 下拉選單），可一鍵填入範例
 *   result → 顯示 AI 潤飾後的三種風格履歷，可切換預覽、列印或存成 PDF
 *
 * 【資料流】
 *   表單內容（ResumeForm）→ POST /api/resume → 拿到 ResumeData → 套進三個範本
 *   三個範本共用同一份 ResumeData，所以切換風格不需要重新呼叫 AI。
 *
 * 【草稿保存】
 *   表單內容會自動存到瀏覽器的 localStorage，重新整理頁面也不會遺失。
 *
 * 【A4 與列印】
 *   履歷以實際 A4 尺寸（210mm × 297mm）排版，螢幕上用 CSS transform 等比例縮小預覽。
 *   按「列印／存成 PDF」時，透過 print: 樣式只印出選中的那一份履歷。
 */
"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ResumeTemplate, TEMPLATES, type TemplateId } from "@/components/resume/templates";
import {
  AVAILABILITY,
  DEGREES,
  EXPERIENCE_YEARS,
  JOB_TYPES,
  LANGUAGE_LEVELS,
  LANGUAGES,
  LIMITS,
  LOCATIONS,
  emptyEducation,
  emptyExperience,
  emptyForm,
  emptyLanguage,
  emptyProject,
  sampleForm,
  type ResumeData,
  type ResumeForm,
} from "@/lib/resume";

const DRAFT_KEY = "ai-find-your-job:resume-draft"; // localStorage 的鍵名
const A4_WIDTH_PX = 793.7; // 210mm 在 96dpi 下的像素寬度，用來計算預覽縮放比例

type Stage = "form" | "result";
/** 可以「新增／刪除項目」的表單區塊 */
type ListKey = "experiences" | "educations" | "languages" | "projects";

export default function ResumePage() {
  const [stage, setStage] = useState<Stage>("form");
  const [form, setForm] = useState<ResumeForm>(emptyForm);
  const [resume, setResume] = useState<ResumeData | null>(null);
  const [selected, setSelected] = useState<TemplateId>("classic");
  const [overflow, setOverflow] = useState<Partial<Record<TemplateId, boolean>>>({}); // 各範本是否超過一頁
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftLoaded, setDraftLoaded] = useState(false);

  // ---------- 草稿：載入與自動保存 ----------
  // 只能在瀏覽器端讀 localStorage，所以放在 useEffect（畫面掛載後才執行）
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) setForm({ ...emptyForm(), ...JSON.parse(saved) });
    } catch {
      // 草稿格式壞掉就忽略，使用空白表單
    }
    setDraftLoaded(true);
  }, []);

  useEffect(() => {
    if (draftLoaded) localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
  }, [form, draftLoaded]);

  // ---------- 表單更新小工具 ----------
  /** 更新「基本資料／求職條件／個人特色」這類物件欄位中的某一個值 */
  function setField<S extends "basics" | "preferences" | "profile">(section: S, key: keyof ResumeForm[S], value: string) {
    setForm((f) => ({ ...f, [section]: { ...f[section], [key]: value } }));
  }

  /** 更新可重複區塊中，第 index 筆的部分欄位 */
  function updateItem<K extends ListKey>(key: K, index: number, patch: Partial<ResumeForm[K][number]>) {
    setForm((f) => ({
      ...f,
      [key]: (f[key] as ResumeForm[K][number][]).map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }

  function addItem<K extends ListKey>(key: K, item: ResumeForm[K][number]) {
    setForm((f) => ({ ...f, [key]: [...f[key], item] }));
  }

  function removeItem(key: ListKey, index: number) {
    setForm((f) => ({ ...f, [key]: f[key].filter((_, i) => i !== index) }));
  }

  // ---------- 送出：呼叫 /api/resume ----------
  async function generate(e: React.FormEvent) {
    e.preventDefault();
    // 前端先擋必填欄位，減少不必要的 API 呼叫（伺服器端也會再檢查一次）
    if (!form.basics.name.trim() || !form.basics.title.trim()) {
      setError("請填寫姓名與應徵職位。");
      return;
    }
    if (!form.basics.email.trim() && !form.basics.phone.trim()) {
      setError("Email 與電話請至少填寫一項。");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ form }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "履歷產生失敗，請再試一次。");
      setResume(data.resume as ResumeData);
      setOverflow({});
      setStage("result");
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "履歷產生失敗，請再試一次。");
    } finally {
      setLoading(false);
    }
  }

  function reportOverflow(id: TemplateId, value: boolean) {
    setOverflow((o) => (o[id] === value ? o : { ...o, [id]: value }));
  }

  // ---------- 畫面 ----------
  if (stage === "result" && resume) {
    return (
      <ResultView
        resume={resume}
        selected={selected}
        onSelect={setSelected}
        overflow={overflow}
        onOverflow={reportOverflow}
        onBack={() => setStage("form")}
      />
    );
  }

  return (
    <main className="relative flex-1">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-x-0 top-0 h-96" />
      <form onSubmit={generate} className="relative mx-auto flex max-w-3xl flex-col gap-6 px-5 py-14">
        {/* 標題與快捷按鈕 */}
        <div className="animate-rise">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Resume builder</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
            回答幾個問題，
            <br />
            <span className="font-serif text-[1.1em] font-normal italic text-ink-soft">pick your style.</span>
          </h1>
          <p className="mt-4 max-w-xl leading-8 text-ink-soft">
            依照下方題目填寫，AI 會幫你寫好個人簡介、把工作內容整理成成果條列，並套用成不同風格的 A4 履歷，挑一個最適合你的。
            標示 <span className="text-accent">*</span> 的為必填，其他都可以略過。
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={() => setForm(sampleForm())} className="rounded-full border border-line bg-white px-4 py-2 text-sm hover:border-ink">
              填入範例資料
            </button>
            <button
              type="button"
              onClick={() => confirm("確定要清空所有已填寫的內容嗎？") && setForm(emptyForm())}
              className="rounded-full px-4 py-2 text-sm text-ink-soft hover:text-ink"
            >
              清空表單
            </button>
            <span className="self-center text-xs text-ink-soft">內容會自動儲存在這台裝置的瀏覽器</span>
          </div>
        </div>

        {/* 1. 基本資料 */}
        <Card n="01" title="基本資料" hint="履歷最上方的聯絡資訊">
          <Grid>
            <Text label="姓名" required value={form.basics.name} onChange={(v) => setField("basics", "name", v)} placeholder="王小明" />
            <Text label="應徵職位" required value={form.basics.title} onChange={(v) => setField("basics", "title", v)} placeholder="例如：前端工程師、行銷企劃" />
            <Text label="Email" type="email" value={form.basics.email} onChange={(v) => setField("basics", "email", v)} placeholder="name@example.com" />
            <Text label="手機" type="tel" value={form.basics.phone} onChange={(v) => setField("basics", "phone", v)} placeholder="0912-345-678" />
            <Select label="居住地區" value={form.basics.location} onChange={(v) => setField("basics", "location", v)} options={LOCATIONS} />
            <Text label="個人網站／LinkedIn／作品集" value={form.basics.link} onChange={(v) => setField("basics", "link", v)} placeholder="linkedin.com/in/…" />
          </Grid>
        </Card>

        {/* 2. 求職條件 */}
        <Card n="02" title="求職條件" hint="讓 HR 快速判斷是否符合職缺需求">
          <Grid>
            <Select label="相關工作年資" value={form.preferences.experienceYears} onChange={(v) => setField("preferences", "experienceYears", v)} options={EXPERIENCE_YEARS} />
            <Select label="希望工作性質" value={form.preferences.jobType} onChange={(v) => setField("preferences", "jobType", v)} options={JOB_TYPES} />
            <Select label="可上班日" value={form.preferences.availability} onChange={(v) => setField("preferences", "availability", v)} options={AVAILABILITY} />
            <Text label="期望待遇" value={form.preferences.salary} onChange={(v) => setField("preferences", "salary", v)} placeholder="例如：月薪 5 萬以上、依公司規定" />
          </Grid>
        </Card>

        {/* 3. 個人特色（AI 會用來寫個人簡介） */}
        <Card n="03" title="個人特色" hint="AI 會用這些回答幫你寫「個人簡介」">
          <Text label="用三個詞形容你自己" value={form.profile.traits} onChange={(v) => setField("profile", "traits", v)} placeholder="例如：注重細節、溝通清楚、學習快速" />
          <Area label="你的職涯目標是什麼？希望在新工作發揮什麼？" value={form.profile.goal} onChange={(v) => setField("profile", "goal", v)} placeholder="例如：希望在重視使用者體驗的團隊，負責前端架構與效能優化…" rows={3} />
        </Card>

        {/* 4. 工作經歷（可重複） */}
        <Card n="04" title="工作經歷" hint={`最近的放最前面，最多 ${LIMITS.experiences} 段；沒有工作經驗可略過`}>
          {form.experiences.map((exp, i) => (
            <Repeat key={i} label={`經歷 ${i + 1}`} onRemove={() => removeItem("experiences", i)}>
              <Grid>
                <Text label="公司名稱" value={exp.company} onChange={(v) => updateItem("experiences", i, { company: v })} />
                <Text label="職稱" value={exp.role} onChange={(v) => updateItem("experiences", i, { role: v })} />
                <Month label="開始年月" value={exp.start} onChange={(v) => updateItem("experiences", i, { start: v })} />
                <div className="flex flex-col gap-2">
                  <Month label="結束年月" value={exp.end} disabled={exp.current} onChange={(v) => updateItem("experiences", i, { end: v })} />
                  <label className="flex items-center gap-2 text-sm text-ink-soft">
                    <input type="checkbox" checked={exp.current} onChange={(e) => updateItem("experiences", i, { current: e.target.checked, end: "" })} className="accent-[var(--color-accent)]" />
                    目前仍在職
                  </label>
                </div>
              </Grid>
              <Area
                label="主要工作內容與成就（有數字更好）"
                value={exp.description}
                onChange={(v) => updateItem("experiences", i, { description: v })}
                placeholder="例如：負責官網改版，網站速度提升 50%；帶領 3 人小組完成…（AI 會整理成條列）"
                rows={4}
              />
            </Repeat>
          ))}
          <AddButton show={form.experiences.length < LIMITS.experiences} onClick={() => addItem("experiences", emptyExperience())}>
            新增工作經歷
          </AddButton>
        </Card>

        {/* 5. 學歷（可重複） */}
        <Card n="05" title="學歷" hint={`最高學歷放最前面，最多 ${LIMITS.educations} 筆`}>
          {form.educations.map((edu, i) => (
            <Repeat key={i} label={`學歷 ${i + 1}`} onRemove={() => removeItem("educations", i)}>
              <Grid>
                <Text label="學校名稱" value={edu.school} onChange={(v) => updateItem("educations", i, { school: v })} />
                <Text label="科系" value={edu.major} onChange={(v) => updateItem("educations", i, { major: v })} />
                <Select label="學位" value={edu.degree} onChange={(v) => updateItem("educations", i, { degree: v })} options={DEGREES} allowEmpty={false} />
                <div className="grid grid-cols-2 gap-3">
                  <Month label="入學" value={edu.start} onChange={(v) => updateItem("educations", i, { start: v })} />
                  <Month label="畢業" value={edu.end} onChange={(v) => updateItem("educations", i, { end: v })} />
                </div>
              </Grid>
            </Repeat>
          ))}
          <AddButton show={form.educations.length < LIMITS.educations} onClick={() => addItem("educations", emptyEducation())}>
            新增學歷
          </AddButton>
        </Card>

        {/* 6. 技能、語言、證照 */}
        <Card n="06" title="技能、語言與證照" hint="多個項目請用逗號或頓號分隔">
          <Area label="專業技能（軟體、工具、專業能力）" value={form.skills} onChange={(v) => setForm((f) => ({ ...f, skills: v }))} placeholder="例如：Excel、Photoshop、專案管理、Python" rows={2} />
          <Text label="證照" value={form.certifications} onChange={(v) => setForm((f) => ({ ...f, certifications: v }))} placeholder="例如：TOEIC 850、PMP、丙級電腦軟體應用" />
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">語言能力</span>
            {form.languages.map((lang, i) => (
              <div key={i} className="flex items-center gap-3">
                <Select label="" value={lang.language} onChange={(v) => updateItem("languages", i, { language: v })} options={LANGUAGES} allowEmpty={false} />
                <Select label="" value={lang.level} onChange={(v) => updateItem("languages", i, { level: v })} options={LANGUAGE_LEVELS} allowEmpty={false} />
                <button type="button" onClick={() => removeItem("languages", i)} className="shrink-0 text-sm text-ink-soft hover:text-accent" aria-label="刪除此語言">
                  刪除
                </button>
              </div>
            ))}
            <AddButton show={form.languages.length < LIMITS.languages} onClick={() => addItem("languages", emptyLanguage())}>
              新增語言
            </AddButton>
          </div>
        </Card>

        {/* 7. 專案作品（可重複） */}
        <Card n="07" title="專案或作品" hint={`選填，最多 ${LIMITS.projects} 個，挑和職位最相關的`}>
          {form.projects.map((p, i) => (
            <Repeat key={i} label={`專案 ${i + 1}`} onRemove={() => removeItem("projects", i)}>
              <Text label="專案名稱" value={p.name} onChange={(v) => updateItem("projects", i, { name: v })} />
              <Area label="簡單描述（做了什麼、成果）" value={p.description} onChange={(v) => updateItem("projects", i, { description: v })} rows={2} />
            </Repeat>
          ))}
          <AddButton show={form.projects.length < LIMITS.projects} onClick={() => addItem("projects", emptyProject())}>
            新增專案
          </AddButton>
        </Card>

        {/* 8. 其他 */}
        <Card n="08" title="其他經歷" hint="選填：得獎、社團、志工、競賽等">
          <Area label="" value={form.extras} onChange={(v) => setForm((f) => ({ ...f, extras: v }))} placeholder="一行一項，例如：2023 全國大專創意競賽佳作" rows={3} />
        </Card>

        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <div className="sticky bottom-4 z-10 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="group inline-flex items-center gap-2 rounded-full bg-accent px-7 py-4 text-[15px] font-medium text-white shadow-[0_12px_30px_-10px_rgb(255_91_46/0.7)] transition-all hover:-translate-y-0.5 hover:bg-ink disabled:pointer-events-none disabled:opacity-60"
          >
            {loading ? "AI 撰寫中，約需 10–20 秒…" : "產生不同風格履歷"}
            {!loading && <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>}
          </button>
        </div>
      </form>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* 結果畫面：三種風格縮圖 + 大預覽 + 列印                                  */
/* ------------------------------------------------------------------ */

function ResultView({
  resume,
  selected,
  onSelect,
  overflow,
  onOverflow,
  onBack,
}: {
  resume: ResumeData;
  selected: TemplateId;
  onSelect: (id: TemplateId) => void;
  overflow: Partial<Record<TemplateId, boolean>>;
  onOverflow: (id: TemplateId, value: boolean) => void;
  onBack: () => void;
}) {
  const current = TEMPLATES.find((t) => t.id === selected)!;
  return (
    <main className="flex-1">
      {/* 螢幕顯示的部分（列印時隱藏） */}
      <div className="mx-auto max-w-6xl px-5 py-10 print:hidden">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Your résumés</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">你的履歷完成了</h1>
            <p className="mt-2 text-ink-soft">同一份內容，提供不同風格的版型。選一個風格，確認內容後就能列印或存成 PDF。</p>
          </div>
          <div className="flex gap-3">
            <button onClick={onBack} className="rounded-full border border-line bg-white px-5 py-2.5 text-sm hover:border-ink">
              ← 返回修改
            </button>
            <button onClick={() => window.print()} className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-ink">
              列印／存成 PDF
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
          {/* 左：三種風格縮圖 */}
          <div className="flex gap-4 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => onSelect(t.id)}
                className={`w-48 shrink-0 rounded-2xl border-2 bg-white p-3 text-left transition lg:w-full ${
                  selected === t.id ? "border-accent shadow-lg" : "border-transparent ring-1 ring-line hover:ring-ink/40"
                }`}
              >
                <ScaledA4 maxWidth={236}>
                  <A4Page onOverflow={(v) => onOverflow(t.id, v)}>
                    <ResumeTemplate id={t.id} data={resume} />
                  </A4Page>
                </ScaledA4>
                <p className="mt-3 flex items-center justify-between text-sm font-bold">
                  {t.name}
                  {overflow[t.id] && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-600">超過一頁</span>}
                </p>
              </button>
            ))}
          </div>

          {/* 右：選中風格的大預覽 */}
          <div>
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-bold">
                {current.name}
                <span className="ml-3 text-sm font-normal text-ink-soft">{current.description}</span>
              </p>
            </div>
            {overflow[selected] && (
              <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                這個風格的內容超過一頁 A4，超出的部分不會印出。建議返回修改，精簡工作內容或減少經歷數量。
              </p>
            )}
            <div className="rounded-2xl bg-paper-deep p-4 sm:p-8">
              <ScaledA4 className="mx-auto shadow-2xl">
                <A4Page>
                  <ResumeTemplate id={selected} data={resume} />
                </A4Page>
              </ScaledA4>
            </div>
          </div>
        </div>
      </div>

      {/* 列印專用：只在列印時出現，以原尺寸輸出選中的履歷 */}
      <div className="hidden print:block">
        <A4Page>
          <ResumeTemplate id={selected} data={resume} />
        </A4Page>
      </div>
    </main>
  );
}

/**
 * 一張 A4 頁面：固定 210mm × 297mm，超出的內容會被裁掉。
 * 有傳 onOverflow 時，會量測內容高度並回報「是否超過一頁」。
 */
function A4Page({ children, onOverflow }: { children: React.ReactNode; onOverflow?: (overflow: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const content = el?.firstElementChild as HTMLElement | null;
    if (!el || !content || !onOverflow) return;
    // 範本根元素設定了 h-full，所以比較它的實際內容高度（scrollHeight）與頁面高度
    const check = () => onOverflow(content.scrollHeight > el.clientHeight + 1);
    check();
    // 字型載入完成後高度可能改變，再檢查一次
    document.fonts?.ready.then(check);
  });
  return (
    <div ref={ref} className="h-[297mm] w-[210mm] overflow-hidden bg-white [print-color-adjust:exact]">
      {children}
    </div>
  );
}

/**
 * 等比例縮小 A4 頁面以符合容器寬度。
 * transform: scale 不會改變元素佔用的空間，所以外層要手動設定縮小後的寬高。
 */
function ScaledA4({ children, maxWidth, className = "" }: { children: React.ReactNode; maxWidth?: number; className?: string }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useLayoutEffect(() => {
    const parent = wrapperRef.current?.parentElement;
    if (!parent) return;
    const update = () => {
      const available = Math.min(parent.clientWidth, maxWidth ?? Infinity);
      setScale(Math.min(1, available / A4_WIDTH_PX));
    };
    update();
    // 視窗或容器大小改變時重新計算
    const observer = new ResizeObserver(update);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [maxWidth]);

  return (
    <div
      ref={wrapperRef}
      className={`overflow-hidden ${className}`}
      style={{ width: A4_WIDTH_PX * scale, height: (A4_WIDTH_PX * 297) / 210 * scale }}
    >
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 表單小元件                                                            */
/* ------------------------------------------------------------------ */

/** 一個題目區塊的卡片外框 */
function Card({ n, title, hint, children }: { n: string; title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5 rounded-3xl border border-line bg-white p-6 sm:p-8">
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-sm text-accent">{n}</span>
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          <p className="mt-0.5 text-sm text-ink-soft">{hint}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

/** 兩欄排列的欄位群組（手機上變一欄） */
function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

/** 可重複項目（例如一段工作經歷）的外框，右上角有刪除按鈕 */
function Repeat({ label, onRemove, children }: { label: string; onRemove: () => void; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-paper/60 p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-ink-soft">{label}</span>
        <button type="button" onClick={onRemove} className="text-sm text-ink-soft hover:text-accent">
          刪除
        </button>
      </div>
      {children}
    </div>
  );
}

function AddButton({ show, onClick, children }: { show: boolean; onClick: () => void; children: React.ReactNode }) {
  if (!show) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-2xl border border-dashed border-line py-3 text-sm text-ink-soft transition hover:border-ink hover:text-ink"
    >
      ＋ {children}
    </button>
  );
}

const inputClass =
  "w-full rounded-xl border border-line bg-paper/40 px-3.5 py-2.5 text-sm outline-none transition focus:border-ink focus:bg-white disabled:opacity-40";

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  if (!label) return null;
  return (
    <span className="text-sm font-medium">
      {label}
      {required && <span className="ml-0.5 text-accent">*</span>}
    </span>
  );
}

function Text({
  label, value, onChange, placeholder, required, type = "text",
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean; type?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <FieldLabel label={label} required={required} />
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={LIMITS.shortText} className={inputClass} />
    </label>
  );
}

function Area({
  label, value, onChange, placeholder, rows = 3,
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <FieldLabel label={label} />
      <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={rows} maxLength={LIMITS.longText} className={`${inputClass} resize-y leading-7`} />
    </label>
  );
}

function Select({
  label, value, onChange, options, allowEmpty = true,
}: {
  label: string; value: string; onChange: (v: string) => void; options: string[]; allowEmpty?: boolean;
}) {
  return (
    <label className="flex w-full flex-col gap-1.5">
      <FieldLabel label={label} />
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${inputClass} cursor-pointer`}>
        {allowEmpty && <option value="">請選擇</option>}
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

function Month({
  label, value, onChange, disabled,
}: {
  label: string; value: string; onChange: (v: string) => void; disabled?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <FieldLabel label={label} />
      <input type="month" value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className={inputClass} />
    </label>
  );
}
