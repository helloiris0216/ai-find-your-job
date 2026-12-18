/**
 * OpenAI 共用設定（只在伺服器端使用）
 * 所有 API 都從這裡取得模型名稱；要換模型只需在 .env.local（或 Vercel 環境變數）設定對應的變數。
 */

/** 文字生成：面試官出題與評分、履歷潤飾 */
export const MODEL = process.env.OPENAI_MODEL || "gpt-5.4-mini";

/** 語音轉文字：把使用者的語音回答轉成文字 */
export const TRANSCRIBE_MODEL = process.env.OPENAI_TRANSCRIBE_MODEL || "gpt-4o-mini-transcribe";

/** 文字轉語音：把面試官的話念出來 */
export const TTS_MODEL = process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts";

/** 面試官的聲音（OpenAI 內建聲音名稱，例如 coral、marin、cedar、ash） */
export const TTS_VOICE = process.env.OPENAI_TTS_VOICE || "coral";
