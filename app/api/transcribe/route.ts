/**
 * POST /api/transcribe — 語音轉文字
 *
 * 前端用 MediaRecorder 錄下使用者的回答，以 multipart/form-data 上傳（欄位名稱 audio），
 * 這裡轉交 OpenAI 語音辨識模型，回傳辨識出的文字：{ text }。
 *
 * 音檔只用來辨識，伺服器不會保存。
 */
import OpenAI from "openai";
import { TRANSCRIBE_MODEL } from "@/lib/openai";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB，約數分鐘的語音，足夠一題的回答

export async function POST(request: Request) {
  let audio: FormDataEntryValue | null;
  try {
    audio = (await request.formData()).get("audio");
  } catch {
    return Response.json({ error: "請求格式錯誤。" }, { status: 400 });
  }
  if (!(audio instanceof File) || audio.size === 0) {
    return Response.json({ error: "沒有收到錄音。" }, { status: 400 });
  }
  if (audio.size > MAX_BYTES) {
    return Response.json({ error: "錄音太長了，請分段回答。" }, { status: 413 });
  }
  if (!process.env.OPENAI_API_KEY) {
    return Response.json({ error: "伺服器尚未設定 OPENAI_API_KEY。" }, { status: 500 });
  }

  try {
    // 逾時保護：OpenAI 偶爾回應很慢，超過 30 秒就放棄，讓使用者重試或改用文字，不要一直卡在「辨識中」
    const client = new OpenAI({ timeout: 30_000, maxRetries: 1 });
    const result = await client.audio.transcriptions.create({
      file: audio,
      model: TRANSCRIBE_MODEL,
      language: "zh",
      // 提示詞：引導模型輸出繁體中文，並保留中英夾雜的專有名詞（例如 React、KPI）
      prompt: "以下是台灣求職者在模擬面試中的口語回答，請使用繁體中文與台灣用語，英文專有名詞保留原文。",
    });
    return Response.json({ text: result.text.trim() });
  } catch (err) {
    console.error("[/api/transcribe]", err);
    const timedOut = err instanceof OpenAI.APIConnectionTimeoutError;
    return Response.json(
      { error: timedOut ? "語音辨識逾時，請再錄一次或改用文字輸入。" : "語音辨識失敗，請再試一次或改用文字輸入。" },
      { status: timedOut ? 504 : 502 },
    );
  }
}
