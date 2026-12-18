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
 *
 * 【語音】
 *   - 面試官朗讀：每則面試官訊息可透過 /api/speech 念出來（useSpeaker）
 *   - 語音回答：用麥克風錄音，透過 /api/transcribe 轉成文字（useVoiceRecorder）
 *   - 回答方式（answerMode）：
 *       text  → 打字回答；麥克風只是「語音輸入」，辨識結果放進輸入框讓使用者修改後再送出
 *       voice → 語音對話：面試官念完題目後自動開始錄音，回答的送出方式可選（autoSendSeconds）：
 *               停頓 5 秒／8 秒自動送出，或「手動送出」（錄完先確認、修改文字，再按送出）
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { AbilityMeters, QuestionScoreChart } from "@/components/interview/charts";
import AdSlot from "@/components/ads/AdSlot";
import { useSpeaker } from "@/hooks/useSpeaker";
import { useVoiceRecorder } from "@/hooks/useVoiceRecorder";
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
/** 回答方式：打字，或語音對話 */
type AnswerMode = "text" | "voice";

/**
 * 語音回答的送出方式：停頓幾秒後自動送出，0 = 手動送出。
 * 預設 5 秒：一般說話的換氣、短暫思考約 1–3 秒，5 秒足以思考又不會等太久。
 */
const AUTO_SEND_OPTIONS = [
  { value: 5, label: "停頓 5 秒送出" },
  { value: 8, label: "停頓 8 秒送出" },
  { value: 0, label: "手動送出" },
] as const;
const DEFAULT_AUTO_SEND = 5;
const AUTO_SEND_STORAGE_KEY = "ai-find-your-job:auto-send"; // 記住使用者的選擇（localStorage）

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
  const [answerMode, setAnswerMode] = useState<AnswerMode>("text"); // 回答方式
  const [speakerOn, setSpeakerOn] = useState(false); // 是否自動朗讀面試官的話
  const [autoSendSeconds, setAutoSendSeconds] = useState<number>(DEFAULT_AUTO_SEND); // 語音回答的送出方式（0 = 手動）
  const bottomRef = useRef<HTMLDivElement>(null); // 指向對話最底部的空 div，用來自動捲動
  const resultRef = useRef<HTMLDivElement>(null); // 指向評分卡，面試結束時捲到這裡
  const lastSpokenRef = useRef(-1); // 已經自動處理（朗讀／開始錄音）過的最後一則訊息 index

  // ---------- 語音：朗讀與錄音 ----------
  const speaker = useSpeaker();
  const autoSend = answerMode === "voice" && autoSendSeconds > 0; // 語音回答是否自動送出
  const recorder = useVoiceRecorder({
    // 語音對話＋自動送出：停頓指定秒數後自動停止；其他情況由使用者手動按「完成」
    silenceMs: autoSend ? autoSendSeconds * 1000 : null,
    onResult: (text) => {
      if (autoSend) {
        // 自動送出：辨識完直接送出（若之前已有草稿，接在前面一起送）
        submitAnswer([answer.trim(), text].filter(Boolean).join(" "));
      } else {
        // 手動送出／文字模式：辨識結果接到草稿後面，讓使用者確認、修改後再送出
        setAnswer((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
      }
    },
    onError: (message) => setError(message),
  });

  // 讀取上次選擇的送出方式
  useEffect(() => {
    const saved = Number(localStorage.getItem(AUTO_SEND_STORAGE_KEY));
    if (AUTO_SEND_OPTIONS.some((o) => o.value === saved) && localStorage.getItem(AUTO_SEND_STORAGE_KEY) !== null) {
      setAutoSendSeconds(saved);
    }
  }, []);

  function changeAutoSend(value: number) {
    setAutoSendSeconds(value);
    localStorage.setItem(AUTO_SEND_STORAGE_KEY, String(value));
  }

  /** 開始錄音前先停止朗讀，避免麥克風錄到面試官的聲音 */
  function startRecording() {
    speaker.stop();
    setError(null);
    recorder.start();
  }

  /** 朗讀第 index 則面試官訊息；語音對話模式下，念完自動開始錄音 */
  function speakTurn(index: number, text: string) {
    speaker.speak(index, text, () => {
      if (answerMode === "voice") startRecording();
    });
  }

  // 面試官出新的一題（或追問）時：自動朗讀；語音對話模式但關閉朗讀時，直接開始錄音
  useEffect(() => {
    if (stage !== "interview" || loading) return;
    const lastIndex = history.length - 1;
    const last = history[lastIndex];
    if (!last || last.role !== "interviewer" || lastIndex <= lastSpokenRef.current) return;
    lastSpokenRef.current = lastIndex;
    if (speakerOn) speakTurn(lastIndex, last.content);
    else if (answerMode === "voice") startRecording();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history, stage, loading]);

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
    lastSpokenRef.current = -1;
    // 語音對話模式預設開啟朗讀；文字模式預設關閉（可在面試中隨時切換）
    setSpeakerOn(answerMode === "voice");
    setStage("interview");
    const ok = await callInterviewer([], count);
    if (!ok) setStage("setup"); // 取得第 1 題失敗就退回設定畫面，錯誤訊息會顯示在表單下方
  }

  /**
   * 送出回答（按按鈕、⌘/Ctrl + Enter，或語音對話模式辨識完成時）：
   * 1. 先把回答加進對話並清空輸入框，讓畫面立刻顯示（不用等 API）
   * 2. 把包含新回答的完整對話送給 API，等面試官回應
   *
   * @param override 直接指定要送出的文字（語音辨識結果）；不傳則使用輸入框的內容
   */
  async function submitAnswer(override?: string) {
    speaker.stop();
    const text = (override ?? answer).trim();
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
    speaker.stop();
    recorder.cancel();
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

            {/* 回答方式：文字或語音對話 */}
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">回答方式</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <ModeOption
                  selected={answerMode === "text"}
                  onSelect={() => setAnswerMode("text")}
                  icon={<KeyboardIcon />}
                  title="文字輸入"
                  body="打字回答，也可以按麥克風用說的，轉成文字後再修改。"
                />
                <ModeOption
                  selected={answerMode === "voice"}
                  onSelect={() => setAnswerMode("voice")}
                  icon={<MicIcon />}
                  title="語音對話"
                  badge="NEW"
                  disabled={!recorder.supported}
                  body={
                    recorder.supported
                      ? "面試官念出題目後自動開始錄音，用說的回答，像真的在對話。"
                      : "你的瀏覽器不支援錄音，請改用最新版 Chrome、Edge 或 Safari。"
                  }
                />
              </div>
              {answerMode === "voice" && (
                <div className="mt-2 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium">回答送出方式</span>
                    <AutoSendPicker value={autoSendSeconds} onChange={changeAutoSend} />
                  </div>
                  <p className="text-xs leading-5 text-ink-soft">
                    {autoSendSeconds > 0
                      ? `說完後停頓 ${autoSendSeconds} 秒自動送出，中途想一下沒關係，再開口就會重新計時。`
                      : "錄完按「完成錄音」，確認、修改文字後再按送出。"}
                    開始後瀏覽器會詢問麥克風權限，請選擇「允許」；建議戴耳機，避免錄到面試官的聲音。
                  </p>
                </div>
              )}
            </fieldset>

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
            {stage === "interview" && (
              <button
                type="button"
                aria-pressed={speakerOn}
                onClick={() => {
                  if (speakerOn) speaker.stop();
                  setSpeakerOn(!speakerOn);
                }}
                title={speakerOn ? "關閉面試官朗讀" : "開啟面試官朗讀"}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition ${
                  speakerOn ? "border-ink bg-ink text-paper" : "border-line bg-white text-ink-soft hover:border-ink"
                }`}
              >
                <SpeakerIcon muted={!speakerOn} />
                <span className="hidden sm:inline">朗讀</span>
              </button>
            )}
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
                      <div className="mb-1 flex items-center justify-between gap-4">
                        <p className="text-xs font-medium text-accent">
                          面試官{turn.kind === "followup" ? "・追問" : ""}
                        </p>
                        {/* 播放／停止這則訊息的語音 */}
                        <button
                          type="button"
                          onClick={() => (speaker.speakingId === i ? speaker.stop() : speakTurn(i, turn.content))}
                          className="flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-ink-soft transition hover:bg-paper hover:text-ink"
                          aria-label={speaker.speakingId === i ? "停止播放" : "播放這則訊息"}
                        >
                          {speaker.speakingId === i ? (
                            <>
                              <PlayingBars />
                              停止
                            </>
                          ) : (
                            <>
                              <SpeakerIcon />
                              播放
                            </>
                          )}
                        </button>
                      </div>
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

          {/* 瀏覽器擋下自動播放時，提示使用者手動播放 */}
          {stage === "interview" && speaker.blocked && (
            <button
              type="button"
              onClick={() => {
                const i = history.length - 1;
                if (history[i]?.role === "interviewer") speakTurn(i, history[i].content);
              }}
              className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-line px-4 py-3 text-sm text-ink-soft hover:border-ink hover:text-ink"
            >
              <SpeakerIcon /> 瀏覽器暫停了自動播放，點這裡聽面試官的題目
            </button>
          )}

          {/* 語音對話模式的回答區 */}
          {stage === "interview" && answerMode === "voice" && (
            <VoicePanel
              recorderState={recorder.state}
              level={recorder.level}
              elapsed={recorder.elapsed}
              autoStopIn={recorder.autoStopIn}
              autoSendSeconds={autoSendSeconds}
              onAutoSendChange={changeAutoSend}
              draft={answer}
              onDraftChange={setAnswer}
              onSubmitDraft={() => submitAnswer()}
              onClearDraft={() => setAnswer("")}
              interviewerSpeaking={speaker.speakingId !== null}
              disabled={loading || history.length === 0}
              onStart={startRecording}
              onStop={recorder.stop}
              onCancel={recorder.cancel}
              onSkipSpeech={startRecording}
              onSwitchToText={() => {
                recorder.cancel();
                setAnswerMode("text");
              }}
            />
          )}

          {/* 回答輸入框（文字模式）：只在面試進行中顯示；等待面試官回應時會鎖住 */}
          {stage === "interview" && answerMode === "text" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitAnswer();
              }}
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
                disabled={loading || history.length === 0 || recorder.state !== "idle"}
                placeholder="輸入你的回答，或按麥克風用說的…"
                className="w-full resize-none bg-transparent p-3 text-[15px] leading-7 outline-none disabled:opacity-50"
              />
              <div className="flex items-center justify-between gap-3 px-2 pb-1">
                {/* 左側：語音輸入（錄音中顯示音量與完成按鈕） */}
                {recorder.state === "recording" ? (
                  <div className="flex items-center gap-3">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
                    <LevelBars level={recorder.level} />
                    <span className="font-mono text-xs tabular-nums text-ink-soft">{formatTime(recorder.elapsed)}</span>
                    <button type="button" onClick={recorder.stop} className="rounded-full bg-ink px-3 py-1 text-xs text-paper">
                      完成
                    </button>
                    <button type="button" onClick={recorder.cancel} className="text-xs text-ink-soft hover:text-ink">
                      取消
                    </button>
                  </div>
                ) : recorder.state === "transcribing" ? (
                  <span className="text-xs text-ink-soft">語音辨識中…</span>
                ) : (
                  <div className="flex items-center gap-3">
                    {recorder.supported && (
                      <button
                        type="button"
                        onClick={startRecording}
                        disabled={loading || history.length === 0}
                        className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs text-ink-soft transition hover:border-ink hover:text-ink disabled:opacity-40"
                      >
                        <MicIcon className="h-3.5 w-3.5" />
                        語音輸入
                      </button>
                    )}
                    <span className="hidden text-xs text-ink-soft sm:inline">⌘ / Ctrl + Enter 送出</span>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={loading || !answer.trim() || recorder.state !== "idle"}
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

/* ------------------------------------------------------------------ */
/* 語音相關的小元件                                                       */
/* ------------------------------------------------------------------ */

/** 秒數轉成 m:ss */
function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * 語音對話模式的回答區，依狀態顯示：
 *   面試官說話中 → 「面試官說話中…」＋「跳過，直接回答」
 *   錄音中       → 音量條、秒數、自動送出倒數、「說完了，送出」／「完成錄音」「取消重錄」
 *   辨識中       → 「辨識中…」
 *   確認草稿     → （手動送出時）可修改的文字、「送出回答」「繼續補充」「清除重錄」
 *   待命         → 大麥克風按鈕
 */
function VoicePanel({
  recorderState, level, elapsed, autoStopIn, autoSendSeconds, onAutoSendChange,
  draft, onDraftChange, onSubmitDraft, onClearDraft,
  interviewerSpeaking, disabled, onStart, onStop, onCancel, onSkipSpeech, onSwitchToText,
}: {
  recorderState: "idle" | "recording" | "transcribing";
  level: number;
  elapsed: number;
  autoStopIn: number | null;
  autoSendSeconds: number;
  onAutoSendChange: (value: number) => void;
  draft: string;
  onDraftChange: (value: string) => void;
  onSubmitDraft: () => void;
  onClearDraft: () => void;
  interviewerSpeaking: boolean;
  disabled: boolean;
  onStart: () => void;
  onStop: () => void;
  onCancel: () => void;
  onSkipSpeech: () => void;
  onSwitchToText: () => void;
}) {
  const auto = autoSendSeconds > 0;
  let body: React.ReactNode;
  if (recorderState === "recording") {
    body = (
      <>
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 animate-pulse rounded-full bg-red-500" />
          <span className="text-sm font-medium">正在聆聽…</span>
          <span className="font-mono text-sm tabular-nums text-ink-soft">{formatTime(elapsed)}</span>
        </div>
        <LevelBars level={level} large />
        {/* 提示文字；停頓時顯示倒數（固定高度，避免畫面跳動） */}
        <p aria-live="polite" className={`min-h-5 text-xs ${autoStopIn !== null ? "font-medium text-accent" : "text-ink-soft"}`}>
          {!auto
            ? "說完後按「完成錄音」，確認文字後再送出。"
            : autoStopIn !== null
              ? `停頓中，${autoStopIn} 秒後自動送出（繼續說話就會重新計時）`
              : `說完後停頓 ${autoSendSeconds} 秒會自動送出，想一下沒關係。`}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onStop} className="rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-ink">
            {auto ? "說完了，送出" : "完成錄音"}
          </button>
          <button type="button" onClick={onCancel} className="rounded-full border border-line px-5 py-2.5 text-sm text-ink-soft hover:border-ink hover:text-ink">
            取消重錄
          </button>
        </div>
      </>
    );
  } else if (recorderState === "transcribing") {
    body = (
      <div className="flex items-center gap-3 py-6 text-sm text-ink-soft">
        <span className="typing-dot h-2 w-2 rounded-full bg-ink-soft" />
        <span className="typing-dot h-2 w-2 rounded-full bg-ink-soft" />
        <span className="typing-dot h-2 w-2 rounded-full bg-ink-soft" />
        正在把你的回答轉成文字…
      </div>
    );
  } else if (interviewerSpeaking) {
    body = (
      <>
        <div className="flex items-center gap-3 text-sm">
          <PlayingBars />
          面試官說話中，念完後會自動開始錄音
        </div>
        <button type="button" onClick={onSkipSpeech} className="rounded-full border border-line px-5 py-2.5 text-sm text-ink-soft hover:border-ink hover:text-ink">
          跳過，直接回答
        </button>
      </>
    );
  } else if (draft.trim()) {
    // 確認草稿：錄音已轉成文字，使用者可以修改、補充錄音，或送出
    body = (
      <div className="flex w-full flex-col gap-3 text-left">
        <p className="text-sm font-medium">確認你的回答<span className="ml-2 font-normal text-ink-soft">可以直接修改文字</span></p>
        <textarea
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          maxLength={MAX_ANSWER_LENGTH}
          rows={4}
          disabled={disabled}
          className="w-full resize-y rounded-2xl border border-line bg-paper/50 p-4 text-[15px] leading-7 outline-none transition focus:border-ink focus:bg-white disabled:opacity-50"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSubmitDraft}
            disabled={disabled}
            className="rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-ink disabled:opacity-40"
          >
            送出回答
          </button>
          <button
            type="button"
            onClick={onStart}
            disabled={disabled}
            className="flex items-center gap-1.5 rounded-full border border-line px-5 py-2.5 text-sm text-ink-soft hover:border-ink hover:text-ink disabled:opacity-40"
          >
            <MicIcon className="h-3.5 w-3.5" />
            繼續補充
          </button>
          <button type="button" onClick={onClearDraft} disabled={disabled} className="text-sm text-ink-soft hover:text-ink disabled:opacity-40">
            清除重錄
          </button>
        </div>
      </div>
    );
  } else {
    body = (
      <>
        <button
          type="button"
          onClick={onStart}
          disabled={disabled}
          aria-label="開始錄音回答"
          className="flex h-20 w-20 items-center justify-center rounded-full bg-accent text-white shadow-[0_12px_30px_-10px_rgb(255_91_46/0.7)] transition hover:scale-105 hover:bg-ink disabled:opacity-40 disabled:hover:scale-100"
        >
          <MicIcon className="h-8 w-8" />
        </button>
        <p className="text-sm text-ink-soft">{disabled ? "等待面試官…" : "按下麥克風開始回答"}</p>
      </>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-line bg-white px-5 py-7 text-center shadow-[0_20px_40px_-25px_rgb(21_19_28/0.3)]">
      {body}
      {/* 底部：送出方式（面試中也能隨時切換）與改用文字 */}
      <div className="mt-1 flex w-full flex-wrap items-center justify-center gap-x-5 gap-y-3 border-t border-line pt-4">
        <AutoSendPicker value={autoSendSeconds} onChange={onAutoSendChange} small />
        <button type="button" onClick={onSwitchToText} className="text-xs text-ink-soft underline-offset-4 hover:text-ink hover:underline">
          改用文字輸入
        </button>
      </div>
    </div>
  );
}

/** 語音回答送出方式的切換鈕（停頓 5 秒／8 秒／手動） */
function AutoSendPicker({ value, onChange, small = false }: { value: number; onChange: (value: number) => void; small?: boolean }) {
  return (
    <div role="radiogroup" aria-label="回答送出方式" className="inline-flex rounded-full border border-line bg-paper/60 p-0.5">
      {AUTO_SEND_OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-full transition ${small ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"} ${
            value === o.value ? "bg-ink text-paper" : "text-ink-soft hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** 即時音量條：依目前音量點亮不同數量的長條 */
function LevelBars({ level, large = false }: { level: number; large?: boolean }) {
  const bars = large ? 24 : 10;
  return (
    <div aria-hidden className={`flex items-center gap-[3px] ${large ? "h-10" : "h-4"}`}>
      {Array.from({ length: bars }, (_, i) => {
        // 中間的長條比較高，形成波形的感覺
        const shape = 1 - Math.abs(i - (bars - 1) / 2) / (bars / 2);
        const h = Math.max(0.12, Math.min(1, level * (0.5 + shape)));
        return <span key={i} className="w-[3px] rounded-full bg-accent transition-[height] duration-75" style={{ height: `${h * 100}%` }} />;
      })}
    </div>
  );
}

/** 播放中的動態長條 */
function PlayingBars() {
  return (
    <span aria-hidden className="flex h-3 items-end gap-[2px]">
      {[0, 1, 2].map((i) => (
        <span key={i} className="typing-dot w-[3px] rounded-full bg-accent" style={{ height: `${[60, 100, 45][i]}%` }} />
      ))}
    </span>
  );
}

/** 回答方式的選項卡片 */
function ModeOption({
  selected, onSelect, icon, title, body, badge, disabled = false,
}: {
  selected: boolean; onSelect: () => void; icon: React.ReactNode; title: string; body: string; badge?: string; disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      disabled={disabled}
      className={`flex flex-col gap-2 rounded-2xl border-2 p-4 text-left transition disabled:opacity-50 ${
        selected ? "border-accent bg-accent-soft/40" : "border-line hover:border-ink/40"
      }`}
    >
      <span className="flex items-center gap-2 text-sm font-bold">
        <span className={selected ? "text-accent" : "text-ink-soft"}>{icon}</span>
        {title}
        {badge && <span className="rounded-full bg-ink px-1.5 py-px font-mono text-[9px] font-medium tracking-wider text-paper">{badge}</span>}
      </span>
      <span className="text-xs leading-5 text-ink-soft">{body}</span>
    </button>
  );
}

function MicIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

function KeyboardIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
    </svg>
  );
}

function SpeakerIcon({ muted = false, className = "h-3.5 w-3.5" }: { muted?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      {muted ? <path d="m16 9 5 6M21 9l-5 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
    </svg>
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
