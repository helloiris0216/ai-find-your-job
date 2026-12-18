/**
 * useVoiceRecorder — 錄下使用者的語音回答，並轉成文字
 *
 * 流程：
 *   start()  → 請求麥克風權限 → 用 MediaRecorder 開始錄音，同時用 AnalyserNode 量測音量
 *   stop()   → 停止錄音 → 把音檔上傳到 /api/transcribe → 透過 onResult 回傳辨識出的文字
 *   cancel() → 停止錄音並丟棄，不辨識
 *
 * 自動停止（silenceMs 有設定時）：
 *   偵測到使用者「開始說話」之後，若連續 silenceMs 毫秒都很安靜，就視為說完了，自動 stop()。
 *   這讓語音對話模式不需要每次手動按「完成」。
 *   安靜超過 1 秒後，autoStopIn 會開始倒數剩餘秒數，讓畫面提示「幾秒後送出」；
 *   只要再開口說話，倒數就會重置。silenceMs 為 null 時不會自動停止，只能手動 stop()。
 *
 * 瀏覽器支援：需要 MediaRecorder 與 getUserMedia（現代 Chrome、Edge、Safari、Firefox 都支援），
 * 且網站必須是 https 或 localhost。
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RecorderState = "idle" | "recording" | "transcribing";

const COUNTDOWN_AFTER_MS = 1000; // 安靜超過這麼久，才開始顯示「幾秒後送出」的倒數
const SPEECH_THRESHOLD = 0.035; // 音量（RMS）超過這個值視為「正在說話」
const MAX_RECORD_MS = 3 * 60 * 1000; // 單次錄音上限 3 分鐘

/** 挑一個瀏覽器支援、OpenAI 也能辨識的錄音格式（Chrome 用 webm，Safari 用 mp4） */
function pickMimeType() {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return candidates.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) ?? "";
}

/** 依錄音格式決定上傳的副檔名（OpenAI 依副檔名判斷格式） */
function extensionFor(mime: string) {
  if (mime.includes("mp4")) return "m4a";
  if (mime.includes("ogg")) return "ogg";
  return "webm";
}

export function useVoiceRecorder({
  onResult,
  onError,
  silenceMs = null,
}: {
  onResult: (text: string) => void;
  onError?: (message: string) => void;
  /** 說完後安靜多久（毫秒）自動停止；null = 不自動停止 */
  silenceMs?: number | null;
}) {
  const [state, setState] = useState<RecorderState>("idle");
  const [level, setLevel] = useState(0); // 目前音量 0–1，用來畫音量條
  const [elapsed, setElapsed] = useState(0); // 已錄音秒數
  const [supported, setSupported] = useState(true);
  const [autoStopIn, setAutoStopIn] = useState<number | null>(null); // 自動停止倒數（秒），沒有倒數時為 null

  // 用 ref 保存不需要觸發重新渲染的資料，以及最新的 callback（避免閉包拿到舊的函式）
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const discardRef = useRef(false);
  const callbacksRef = useRef({ onResult, onError });
  callbacksRef.current = { onResult, onError };
  // 錄音途中也能切換自動停止的秒數，所以用 ref 讓迴圈每次都讀到最新值
  const silenceMsRef = useRef(silenceMs);
  silenceMsRef.current = silenceMs;

  useEffect(() => {
    setSupported(typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined");
  }, []);

  /** 釋放麥克風與音量分析的資源 */
  const cleanup = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    setLevel(0);
    setAutoStopIn(null);
  }, []);

  const stop = useCallback(() => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  const cancel = useCallback(() => {
    discardRef.current = true;
    stop();
  }, [stop]);

  const start = useCallback(async () => {
    if (recorderRef.current?.state === "recording") return;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      callbacksRef.current.onError?.("無法使用麥克風，請在瀏覽器網址列允許麥克風權限後再試一次。");
      return;
    }
    streamRef.current = stream;
    discardRef.current = false;
    chunksRef.current = [];

    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    recorderRef.current = recorder;
    recorder.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);

    // 錄音結束：上傳辨識（取消時則直接丟棄）
    recorder.onstop = async () => {
      cleanup();
      const type = recorder.mimeType || mimeType || "audio/webm";
      const blob = new Blob(chunksRef.current, { type });
      if (discardRef.current || blob.size === 0) {
        setState("idle");
        return;
      }
      setState("transcribing");
      try {
        const form = new FormData();
        form.append("audio", blob, `answer.${extensionFor(type)}`);
        const res = await fetch("/api/transcribe", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "語音辨識失敗。");
        if (data.text) callbacksRef.current.onResult(data.text);
        else callbacksRef.current.onError?.("沒有聽到內容，請再說一次。");
      } catch (err) {
        callbacksRef.current.onError?.(err instanceof Error ? err.message : "語音辨識失敗。");
      } finally {
        setState("idle");
      }
    };

    // 音量分析：計算 RMS（均方根）作為音量，並做「說完自動停止」的判斷
    const ctx = new AudioContext();
    audioCtxRef.current = ctx;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buffer = new Uint8Array(analyser.fftSize);
    const startedAt = performance.now();
    let heardSpeech = false;
    let lastSoundAt = startedAt;

    const tick = () => {
      analyser.getByteTimeDomainData(buffer);
      let sum = 0;
      for (const v of buffer) sum += ((v - 128) / 128) ** 2;
      const rms = Math.sqrt(sum / buffer.length);
      const now = performance.now();
      setLevel(Math.min(1, rms * 6));
      setElapsed(Math.floor((now - startedAt) / 1000));

      if (rms > SPEECH_THRESHOLD) {
        heardSpeech = true;
        lastSoundAt = now;
      }
      // 自動停止：說過話之後，安靜超過設定的時間就停止；安靜一陣子後開始顯示倒數
      const limit = silenceMsRef.current;
      const silentFor = now - lastSoundAt;
      const counting = limit != null && heardSpeech && silentFor > COUNTDOWN_AFTER_MS;
      setAutoStopIn(counting ? Math.max(0, Math.ceil((limit - silentFor) / 1000)) : null);
      const silentTooLong = limit != null && heardSpeech && silentFor > limit;
      if (silentTooLong || now - startedAt > MAX_RECORD_MS) {
        stop();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    recorder.start();
    setElapsed(0);
    setState("recording");
    rafRef.current = requestAnimationFrame(tick);
  }, [cleanup, stop]);

  // 元件卸載（例如離開頁面）時，停止錄音並釋放麥克風
  useEffect(() => () => {
    discardRef.current = true;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    cleanup();
  }, [cleanup]);

  return { state, level, elapsed, supported, autoStopIn, start, stop, cancel };
}
