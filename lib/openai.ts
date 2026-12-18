/**
 * OpenAI 共用設定（只在伺服器端使用）
 * 面試 API 與履歷 API 都從這裡取得模型名稱，要換模型只需在 .env.local 設定 OPENAI_MODEL。
 */
export const MODEL = process.env.OPENAI_MODEL || "gpt-5.4-mini";
