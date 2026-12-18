/**
 * useSpeaker — 播放面試官的語音
 *
 * speak(id, text, onEnd) 會把 /api/speech?text=... 設為音訊來源，瀏覽器邊下載邊播放。
 * 同一時間只播放一段：播放新的語音會先停止舊的。
 *
 * speakingId：目前正在播放（或載入中）的是哪一則訊息，讓畫面標示「播放中」。
 * blocked：瀏覽器擋下自動播放時為 true，畫面可以提示使用者手動點播放。
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useSpeaker() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const [blocked, setBlocked] = useState(false);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    setSpeakingId(null);
  }, []);

  const speak = useCallback(
    (id: number, text: string, onEnd?: () => void) => {
      stop();
      if (!audioRef.current) audioRef.current = new Audio();
      const audio = audioRef.current;
      const finish = () => {
        setSpeakingId(null);
        onEnd?.();
      };
      audio.onended = finish;
      // 語音產生失敗時不要卡住對話：直接當作播放結束
      audio.onerror = finish;
      audio.src = `/api/speech?text=${encodeURIComponent(text)}`;
      setSpeakingId(id);
      setBlocked(false);
      audio.play().catch((err: unknown) => {
        // NotAllowedError：瀏覽器不允許在使用者互動前自動播放聲音
        if (err instanceof DOMException && err.name === "NotAllowedError") setBlocked(true);
        setSpeakingId(null);
      });
    },
    [stop],
  );

  // 元件卸載時停止播放
  useEffect(() => stop, [stop]);

  return { speak, stop, speakingId, blocked };
}
