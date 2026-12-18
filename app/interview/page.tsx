/**
 * 面試頁（/interview）：模擬面試服務的本體
 *
 * "use client" 表示這是 Client Component，會在瀏覽器執行，
 * 才能使用 useState、事件處理（點擊、輸入）等互動功能。
 *
 * 【畫面的三個階段（stage）】
 *   setup     → 輸入職缺描述與題數，按「開始面試」
 *   interview → 對話式面試：面試官出題／追問，使用者回答
 *   result    → 面試結束，顯示評分卡
 *
 * 【資料流】
 * 前端負責保存完整對話紀錄（history）。每次需要面試官回應時，
 * 就把「職缺描述 + 題數 + 完整 history」送到 /api/interview，
 * 拿到回覆後加進 history，畫面就會跟著更新。
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { AbilityMeters, QuestionScoreChart } from "@/components/interview/charts";
import AdSlot from "@/components/ads/AdSlot";
import {
  DEFAULT_QUESTION_COUNT,
  MAX_ANSWER_LENGTH,
  MAX_JOB_DESCRIPTION_LENGTH,
  MAX_QUESTION_COUNT,
  MIN_QUESTION_COUNT,
  type Evaluation,
  type InterviewResponse,
  type Turn,
} from "@/lib/interview";

/** 畫面目前在哪個階段 */
type Stage = "setup" | "interview" | "result";

export default function InterviewPage() {
  // ---------- 畫面狀態（state 一改變，React 就會重新渲染畫面） ----------
  const [stage, setStage] = useState<Stage>("setup"); // 目前階段
  const [jobDescription, setJobDescription] = useState(""); // 使用者輸入的職缺描述
  const [questionCountInput, setQuestionCountInput] = useState(""); // 題數輸入框的原始文字（可能為空）
  const [questionCount, setQuestionCount] = useState(DEFAULT_QUESTION_COUNT); // 驗證後實際使用的題數
  const [questionNumber, setQuestionNumber] = useState(0); // 目前進行到第幾題（由 API 回傳）
  const [history, setHistory] = useState<Turn[]>([]); // 完整對話紀錄
  const [answer, setAnswer] = useState(""); // 回答輸入框的內容
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null); // 最後的評分結果
  const [loading, setLoading] = useState(false); // 是否正在等 API 回應（用來鎖住按鈕、顯示「思考中」）
  const [error, setError] = useState<string | null>(null); // 要顯示給使用者的錯誤訊息
  const bottomRef = useRef<HTMLDivElement>(null); // 指向對話最底部的空 div，用來自動捲動
  const resultRef = useRef<HTMLDivElement>(null); // 指向評分卡，面試結束時捲到這裡

  // 面試進行中：有新訊息或載入狀態改變時，自動捲到最底部，讓使用者看到最新內容
  // 面試結束：捲到評分卡的開頭（而不是頁面最底部的廣告位），讓使用者先看到總分
  useEffect(() => {
    if (stage === "setup") return;
    if (stage === "result") {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [history, loading, evaluation, stage]);

  /**
   * 呼叫 /api/interview，請面試官做下一個動作。
   * 這是前端唯一和後端溝通的地方，「開始面試」和「送出回答」都會用到。
   *
   * @param nextHistory 要送出的完整對話紀錄（已包含使用者剛送出的回答）
   * @param count       題數
   * @returns 成功回傳 true、失敗回傳 false，讓呼叫端決定要不要還原畫面
   */
  async function callInterviewer(nextHistory: Turn[], count: number) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription, questionCount: count, history: nextHistory }),
      });
      const data = await res.json();
      // API 失敗時會回傳 { error: "..." }，直接拿來當錯誤訊息
      if (!res.ok) throw new Error(data.error || "發生錯誤，請再試一次。");
      const reply = data as InterviewResponse;

      setQuestionNumber(reply.questionNumber);
      if (reply.action === "final") {
        // 面試結束：保存評分並切到結果畫面（結語不加進對話，直接顯示評分卡）
        setHistory(nextHistory);
        setEvaluation(reply.evaluation);
        setStage("result");
      } else {
        // 出題或追問：把面試官的話加進對話，並記下是 question 還是 followup
        // （下次送給 API 時，伺服器靠這個 kind 判斷已問幾題、能不能再追問）
        setHistory([...nextHistory, { role: "interviewer", kind: reply.action, content: reply.message }]);
      }
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "發生錯誤，請再試一次。");
      return false;
    } finally {
      setLoading(false);
    }
  }

  /**
   * 按下「開始面試」：
   * 1. 檢查職缺描述是否有填
   * 2. 決定題數：沒填就用預設 3 題，有填則檢查是否為 1–10 的整數
   * 3. 清空舊資料、切到面試畫面，並以空的對話紀錄呼叫 API 取得第 1 題
   */
  async function startInterview(e: React.FormEvent) {
    e.preventDefault(); // 阻止表單預設的「重新整理頁面」行為
    if (!jobDescription.trim()) {
      setError("請先輸入職缺描述。");
      return;
    }
    let count = DEFAULT_QUESTION_COUNT;
    if (questionCountInput.trim() !== "") {
      count = Number(questionCountInput);
      if (!Number.isInteger(count) || count < MIN_QUESTION_COUNT || count > MAX_QUESTION_COUNT) {
        setError(`題目數量請輸入 ${MIN_QUESTION_COUNT}–${MAX_QUESTION_COUNT} 的整數。`);
        return;
      }
    }
    setQuestionCount(count);
    setHistory([]);
    setEvaluation(null);
    setStage("interview");
    const ok = await callInterviewer([], count);
    if (!ok) setStage("setup"); // 取得第 1 題失敗就退回設定畫面，錯誤訊息會顯示在表單下方
  }

  /**
   * 送出回答（按按鈕或 ⌘/Ctrl + Enter）：
   * 1. 先把回答加進對話並清空輸入框，讓畫面立刻顯示（不用等 API）
   * 2. 把包含新回答的完整對話送給 API，等面試官回應
   */
  async function submitAnswer(e?: React.FormEvent) {
    e?.preventDefault();
    const text = answer.trim();
    if (!text || loading) return; // 空白回答或正在等待中，不重複送出
    const nextHistory: Turn[] = [...history, { role: "candidate", content: text }];
    setHistory(nextHistory);
    setAnswer("");
    const ok = await callInterviewer(nextHistory, questionCount);
    if (!ok) {
      // 失敗時把回答還原，讓使用者可以重送
      setHistory(history);
      setAnswer(text);
    }
  }

  /** 「重新開始」：回到設定畫面並清掉這場面試的資料（保留職缺描述與題數，方便再練一次） */
  function restart() {
    setStage("setup");
    setHistory([]);
    setEvaluation(null);
    setAnswer("");
    setError(null);
    setQuestionNumber(0);
  }

  // 進度條：面試中以「已完成的題數」計算，結束時為 100%
  const progress = stage === "result" ? 100 : (Math.max(questionNumber - 1, 0) / questionCount) * 100;

  // ---------- 畫面（依 stage 顯示不同區塊） ----------
  return (
    <main className="relative flex-1 overflow-hidden">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-x-0 top-0 h-96" />

      {/* 階段一：設定畫面（左側說明 + 右側表單） */}
      {stage === "setup" && (
        <div className="relative mx-auto grid max-w-6xl gap-12 px-5 py-14 lg:grid-cols-[1fr_1.3fr] lg:py-20">
          <div className="animate-rise">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Mock interview</p>
            <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              準備好了嗎？
              <br />
              <span className="font-serif text-[1.1em] font-normal italic text-ink-soft">Let’s begin.</span>
            </h1>
            <p className="mt-5 max-w-md leading-8 text-ink-soft">
              貼上你想應徵的職缺描述，AI 面試官會依職務內容出題。回答得不夠完整時，會再追問一次。
            </p>
            <ul className="mt-8 space-y-3 text-sm text-ink-soft">
              {["盡量貼上完整的職缺內容，題目會更貼近實際", "像真實面試一樣回答，具體的例子與數字最有說服力", "面試結束後會得到總分、逐題回饋與建議"].map(
                (tip, i) => (
                  <li key={tip} className="flex gap-3">
                    <span className="font-mono text-accent">0{i + 1}</span>
                    {tip}
                  </li>
                ),
              )}
            </ul>

            {/* 廣告位：放在說明文字下方，不靠近表單與按鈕，避免誤點 */}
            <AdSlot placement="interview-setup" className="mt-10 max-w-md" />
          </div>

          <form
            onSubmit={startInterview}
            className="animate-rise flex flex-col gap-6 rounded-3xl border border-line bg-white p-6 shadow-[0_30px_60px_-30px_rgb(21_19_28/0.25)] [animation-delay:120ms] sm:p-8"
          >
            <label className="flex flex-col gap-2">
              <span className="flex items-baseline justify-between text-sm font-medium">
                職缺描述
                <span className="font-mono text-xs font-normal text-ink-soft">
                  {jobDescription.length} / {MAX_JOB_DESCRIPTION_LENGTH}
                </span>
              </span>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                maxLength={MAX_JOB_DESCRIPTION_LENGTH}
                rows={11}
                placeholder="例如：前端工程師，熟悉 React / Next.js / TypeScript，負責電商網站開發與效能優化，需與設計師及後端協作……"
                className="resize-y rounded-2xl border border-line bg-paper/50 p-4 text-sm leading-7 outline-none transition focus:border-ink focus:bg-white"
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium">
                題目數量{" "}
                <span className="font-normal text-ink-soft">（選填，預設 {DEFAULT_QUESTION_COUNT} 題，可填 {MIN_QUESTION_COUNT}–{MAX_QUESTION_COUNT}）</span>
              </span>
              <input
                type="number"
                min={MIN_QUESTION_COUNT}
                max={MAX_QUESTION_COUNT}
                step={1}
                value={questionCountInput}
                onChange={(e) => setQuestionCountInput(e.target.value)}
                placeholder={String(DEFAULT_QUESTION_COUNT)}
                className="w-32 rounded-xl border border-line bg-paper/50 p-3 font-mono text-sm outline-none transition focus:border-ink focus:bg-white"
              />
            </label>

            {error && <ErrorText>{error}</ErrorText>}

            <button
              type="submit"
              disabled={loading}
              className="group inline-flex items-center justify-center gap-2 self-start rounded-full bg-accent px-6 py-3.5 text-[15px] font-medium text-white transition-all hover:-translate-y-0.5 hover:bg-ink disabled:pointer-events-none disabled:opacity-50"
            >
              {loading ? "面試官準備中…" : "開始面試"}
              {!loading && <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>}
            </button>
          </form>
        </div>
      )}

      {/* 階段二、三：面試對話與結果（共用同一區塊，結果階段會隱藏輸入框、顯示評分卡） */}
      {stage !== "setup" && (
        <div className="relative mx-auto flex max-w-3xl flex-col gap-6 px-5 py-10">
          {/* 進度列：顯示「第幾題 / 共幾題」與重新開始按鈕 */}
          <div className="sticky top-16 z-10 -mx-5 flex items-center gap-4 border-b border-line bg-paper/85 px-5 py-4 backdrop-blur-md">
            <span className="shrink-0 font-mono text-sm">
              {stage === "result" ? "面試結束" : `Q${Math.max(questionNumber, 1)} / ${questionCount}`}
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
            <button
              onClick={restart}
              disabled={loading}
              className="shrink-0 rounded-full border border-line bg-white px-4 py-1.5 text-sm transition hover:border-ink disabled:opacity-50"
            >
              重新開始
            </button>
          </div>

          {/* 對話泡泡：面試官靠左（白底），候選人靠右（深色） */}
          <ul className="flex flex-col gap-4">
            {history.map((turn, i) => (
              <li key={i} className={`animate-rise flex ${turn.role === "candidate" ? "justify-end" : "justify-start"}`}>
                {turn.role === "candidate" ? (
                  <div className="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-br-md bg-ink px-5 py-4 text-[15px] leading-7 text-paper">
                    {turn.content}
                  </div>
                ) : (
                  <div className="flex max-w-[90%] gap-3">
                    <Avatar />
                    <div className="whitespace-pre-wrap rounded-3xl rounded-tl-md border border-line bg-white px-5 py-4 text-[15px] leading-7">
                      <p className="mb-1 text-xs font-medium text-accent">
                        面試官{turn.kind === "followup" ? "・追問" : ""}
                      </p>
                      {turn.content}
                    </div>
                  </div>
                )}
              </li>
            ))}
            {loading && (
              <li className="flex gap-3">
                <Avatar />
                <div className="flex items-center gap-1.5 rounded-3xl rounded-tl-md border border-line bg-white px-5 py-4">
                  <span className="typing-dot h-2 w-2 rounded-full bg-ink-soft" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-ink-soft" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-ink-soft" />
                  <span className="sr-only">面試官思考中</span>
                </div>
              </li>
            )}
          </ul>

          {error && <ErrorText>{error}</ErrorText>}

          {/* 回答輸入框：只在面試進行中顯示；等待面試官回應時會鎖住 */}
          {stage === "interview" && (
            <form
              onSubmit={submitAnswer}
              className="rounded-3xl border border-line bg-white p-3 shadow-[0_20px_40px_-25px_rgb(21_19_28/0.3)] transition focus-within:border-ink"
            >
              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submitAnswer();
                }}
                maxLength={MAX_ANSWER_LENGTH}
                rows={4}
                disabled={loading || history.length === 0}
                placeholder="輸入你的回答…"
                className="w-full resize-none bg-transparent p-3 text-[15px] leading-7 outline-none disabled:opacity-50"
              />
              <div className="flex items-center justify-between gap-3 px-2 pb-1">
                <span className="text-xs text-ink-soft">⌘ / Ctrl + Enter 送出</span>
                <button
                  type="submit"
                  disabled={loading || !answer.trim()}
                  className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white transition hover:bg-ink disabled:opacity-40"
                >
                  送出回答
                </button>
              </div>
            </form>
          )}

          {/* 階段三：評分卡 */}
          {stage === "result" && evaluation && (
            <>
              {/* scroll-mt：捲動時避開上方固定的頁首與進度列 */}
              <div ref={resultRef} className="scroll-mt-36">
                <EvaluationCard evaluation={evaluation} />
              </div>
              {/* 廣告位：放在整份報告之後，看完報告才會看到，不打斷閱讀 */}
              <AdSlot placement="interview-result" className="mt-4" />
            </>
          )}
          <div ref={bottomRef} />
        </div>
      )}
    </main>
  );
}

/** 面試官頭像：沿用品牌標誌的造型 */
function Avatar() {
  return (
    <span aria-hidden className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink">
      <span className="h-3 w-3.5 rounded-[4px] rounded-bl-none bg-accent" />
    </span>
  );
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
      {children}
    </p>
  );
}

/** 評分卡：顯示總分、總結、能力分析圖表、亮點／建議，以及逐題回饋 */
function EvaluationCard({ evaluation }: { evaluation: Evaluation }) {
  return (
    <section className="animate-rise flex flex-col gap-8 rounded-3xl bg-white p-6 shadow-[0_30px_60px_-30px_rgb(21_19_28/0.3)] ring-1 ring-line sm:p-8">
      {/* 總分（圓形進度環）+ 總結 */}
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <ScoreRing score={evaluation.overallScore} />
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink-soft">Overall score</p>
          <h2 className="mt-1 text-2xl font-bold">面試評分</h2>
          <p className="mt-2 leading-7 text-ink-soft">{evaluation.summary}</p>
        </div>
      </div>

      {/* 數據圖表：能力分析（六個維度）與逐題得分 */}
      <div className="flex flex-col gap-10 border-y border-line py-8">
        <AbilityMeters abilities={evaluation.abilities ?? []} />
        <QuestionScoreChart questions={evaluation.questionFeedback} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ListBlock title="表現亮點" items={evaluation.strengths} tone="good" />
        <ListBlock title="改進建議" items={evaluation.improvements} tone="warn" />
      </div>

      {evaluation.questionFeedback.length > 0 && (
        <div className="flex flex-col gap-4">
          <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-ink-soft">逐題回饋</h3>
          {evaluation.questionFeedback.map((q, i) => (
            <article key={i} className="rounded-2xl border border-line p-5">
              <div className="flex items-start justify-between gap-4">
                <p className="font-medium leading-7">
                  <span className="mr-2 font-mono text-accent">Q{i + 1}</span>
                  {q.question}
                </p>
                {/* 這題的得分（0–100，和總分同一尺度，已包含追問的表現） */}
                <span className="shrink-0 rounded-full bg-paper-deep px-3 py-1 text-xs">
                  得分 <span className="font-mono font-medium">{q.score}</span>
                </span>
              </div>
              <p className="mt-3 text-sm leading-7 text-ink-soft">{q.comment}</p>
              <Suggestion text={q.suggestion} />

              {/* 這題有被追問時，顯示追問的評語與建議 */}
              {q.followUp && (
                <div className="mt-5 border-l-2 border-accent/40 pl-4">
                  <p className="text-xs font-medium text-accent">追問</p>
                  <p className="mt-1 text-sm font-medium leading-7">{q.followUp.question}</p>
                  <p className="mt-2 text-sm leading-7 text-ink-soft">{q.followUp.comment}</p>
                  <Suggestion text={q.followUp.suggestion} />
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

/** 圓形分數環：用 SVG 的 strokeDasharray 畫出分數比例（周長設計成 100，剛好對應 0–100 分） */
function ScoreRing({ score }: { score: number }) {
  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
        <circle cx="18" cy="18" r="15.9155" fill="none" stroke="var(--color-line)" strokeWidth="3" />
        <circle
          cx="18"
          cy="18"
          r="15.9155"
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${score} 100`}
        />
      </svg>
      <div className="text-center">
        <span className="font-mono text-3xl font-medium">{score}</span>
        <span className="block text-[10px] text-ink-soft">/ 100</span>
      </div>
    </div>
  );
}

/** 「建議」小區塊：用於主問題與追問的改進建議 */
function Suggestion({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p className="mt-3 rounded-xl bg-accent-soft/60 px-4 py-3 text-sm leading-7">
      <span className="font-medium text-accent">建議：</span>
      {text}
    </p>
  );
}

/** 條列區塊：tone 為 good 用綠色（亮點）、warn 用橘色（改進建議） */
function ListBlock({ title, items, tone }: { title: string; items: string[]; tone: "good" | "warn" }) {
  return (
    <div className={`rounded-2xl p-5 ${tone === "good" ? "bg-mint" : "bg-accent-soft"}`}>
      <h3 className="font-bold">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm leading-7 text-ink/80">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2">
            <span aria-hidden className="mt-3 h-1 w-1 shrink-0 rounded-full bg-ink/50" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
