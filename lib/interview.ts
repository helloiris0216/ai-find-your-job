/**
 * 前後端共用的面試資料型別與設定值
 *
 * 前端（app/page.tsx）和 API（app/api/interview/route.ts）都從這裡 import，
 * 確保兩邊對「資料長什麼樣子」、「上限是多少」的認知一致。
 * 要調整預設題數或長度上限，改這裡就會同時套用到前後端。
 */

// ---------- 設定值 ----------
export const DEFAULT_QUESTION_COUNT = 3; // 使用者沒填題數時的預設值
export const MIN_QUESTION_COUNT = 1; // 題數下限
export const MAX_QUESTION_COUNT = 10; // 題數上限
export const MAX_JOB_DESCRIPTION_LENGTH = 8000; // 職缺描述最多幾個字
export const MAX_ANSWER_LENGTH = 4000; // 每次回答最多幾個字

/** 面試官每一輪的動作：出新題、針對上一題追問、或結束並評分 */
export type InterviewAction = "question" | "followup" | "final";

/**
 * 對話紀錄中的「一句話」。
 * - 面試官（interviewer）：需標明 kind，是主問題（question）還是追問（followup），
 *   伺服器靠這個計算「已經問了幾題」與「能不能再追問」
 * - 候選人（candidate）：使用者的回答
 */
export type Turn =
  | { role: "interviewer"; kind: "question" | "followup"; content: string }
  | { role: "candidate"; content: string };

/** 追問的回饋（每道主問題最多一次追問） */
export type FollowUpFeedback = {
  question: string; // 追問原文
  comment: string; // 對追問回答的評語
  suggestion: string; // 這個追問可以怎麼回答得更好
};

/** 單一主問題的評分 */
export type QuestionFeedback = {
  question: string; // 題目原文
  score: number; // 0–100（和總分同一個尺度，含追問的表現）
  comment: string; // 評語
  suggestion: string; // 這題可以怎麼回答得更好
  followUp: FollowUpFeedback | null; // 這題有被追問時才有值
};

/** 面試結束時的整體評分 */
export type Evaluation = {
  overallScore: number; // 總分 0–100
  summary: string; // 整體總結
  strengths: string[]; // 表現亮點
  improvements: string[]; // 改進建議
  questionFeedback: QuestionFeedback[]; // 逐題回饋（每道主問題一筆）
};

/** 前端 → API 的請求內容 */
export type InterviewRequest = {
  jobDescription: string; // 職缺描述
  questionCount?: number; // 題數（可省略，省略時用預設值）
  history: Turn[]; // 到目前為止的完整對話（API 不記狀態，所以每次都要帶）
};

/** API → 前端的回應內容 */
export type InterviewResponse = {
  action: InterviewAction; // 面試官這一輪做了什麼
  message: string; // 面試官說的話（題目、追問或結語）
  /** 目前是第幾題主問題（追問沿用同一題號） */
  questionNumber: number;
  questionCount: number; // 總題數
  evaluation: Evaluation | null; // 只有 action 為 final 時才有值
};
