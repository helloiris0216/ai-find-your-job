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

/**
 * 能力分析的六個維度（固定清單，模型不能自己新增或改名）
 * key 用於 API 的 JSON 欄位；label / description 用於畫面與給模型的評分說明。
 */
export const ABILITIES = [
  { key: "knowledge", label: "專業知識", description: "對職務所需技能、工具與領域知識的掌握程度" },
  { key: "problemSolving", label: "問題解決", description: "分析問題、找出原因並提出可行解法的能力" },
  { key: "communication", label: "溝通表達", description: "回答是否清楚易懂、用詞精準，能讓對方快速理解" },
  { key: "structure", label: "邏輯結構", description: "回答是否有條理，例如先講結論、再依序說明背景、行動與結果" },
  { key: "evidence", label: "具體佐證", description: "是否用實際案例、數據或成果支持自己的說法" },
  { key: "fit", label: "職務匹配", description: "經歷與能力和這份職缺需求的契合程度" },
] as const;

export type AbilityKey = (typeof ABILITIES)[number]["key"];

/** 單一能力維度的分析結果 */
export type Ability = {
  key: AbilityKey;
  label: string; // 顯示名稱，例如「專業知識」
  score: number; // 0–100
  comment: string; // 一句話說明為什麼是這個分數
};

/** 面試結束時的整體評分 */
export type Evaluation = {
  overallScore: number; // 總分 0–100
  summary: string; // 整體總結
  strengths: string[]; // 表現亮點
  improvements: string[]; // 改進建議
  abilities: Ability[]; // 能力分析（固定六個維度，順序同 ABILITIES）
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
