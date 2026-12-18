/**
 * /api/speech — 文字轉語音（面試官的聲音）
 *
 * Request：GET ?text=... 或 POST { text: string }
 * Response：MP3 音訊串流（Content-Type: audio/mpeg），前端直接用 <audio> 播放。
 *
 * 用 instructions 指定口音與語氣，讓聲音聽起來像台灣的面試官。
 */
import OpenAI from "openai";
import { TTS_MODEL, TTS_VOICE } from "@/lib/openai";

const MAX_CHARS = 1500; // 面試官單次發言的長度上限，避免意外的長文字產生大量費用

/**
 * 驗證文字並呼叫 OpenAI，回傳音訊串流；POST 與 GET 共用
 *
 * @param signal 瀏覽器端的請求訊號。使用者按「跳過」或換下一題時，瀏覽器會中斷下載，
 *               這裡把中斷一路傳給 OpenAI，立刻關閉上游連線；否則沒讀完的語音串流
 *               會一直佔著連線，拖慢接下來的語音辨識請求。
 */
async function synthesize(rawText: unknown, signal: AbortSignal) {
  const text = typeof rawText === "string" ? rawText.trim() : "";
  if (!text) return Response.json({ error: "沒有要朗讀的文字。" }, { status: 400 });
  if (text.length > MAX_CHARS) return Response.json({ error: "文字太長。" }, { status: 413 });
  if (!process.env.OPENAI_API_KEY) {
    return Response.json({ error: "伺服器尚未設定 OPENAI_API_KEY。" }, { status: 500 });
  }

  try {
    // 逾時保護：語音產生太慢時直接失敗，前端會略過朗讀繼續對話
    const client = new OpenAI({ timeout: 20_000, maxRetries: 1 });
    const speech = await client.audio.speech.create({
      model: TTS_MODEL,
      voice: TTS_VOICE,
      input: text,
      instructions:
        "你是台灣企業的面試官，用台灣口音的國語說話。語氣專業、親切、沉穩，語速適中，問句結尾自然上揚，不要過度熱情。",
      response_format: "mp3",
    }, { signal });
    // 直接把 OpenAI 回傳的音訊串流轉給前端，不需要先整段下載
    return new Response(speech.body, {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("[/api/speech]", err);
    return Response.json({ error: "語音產生失敗。" }, { status: 502 });
  }
}

/**
 * GET /api/speech?text=...
 * 前端可以直接把這個網址設為 <audio src>，瀏覽器會「邊下載邊播放」，面試官開口得更快。
 */
export async function GET(request: Request) {
  return synthesize(new URL(request.url).searchParams.get("text"), request.signal);
}

/** POST /api/speech，body：{ text } */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    return synthesize(body.text, request.signal);
  } catch {
    return Response.json({ error: "請求格式錯誤。" }, { status: 400 });
  }
}
