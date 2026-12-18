/**
 * /api/interview — AI 面試官 API
 *
 * 【整體設計：無狀態（stateless）】
 * 伺服器不記住任何面試進度。前端每次呼叫都把「職缺描述、題數、目前為止的完整對話」整包送來，
 * 伺服器根據這些資料算出「現在進行到哪裡」，請 OpenAI 產生面試官的下一句話，再回傳給前端。
 * 好處是不需要資料庫或 session；代價是每次請求都要帶完整對話。
 *
 * 【一次請求的流程】
 *   1. 驗證前端送來的資料（職缺描述、題數、對話紀錄）
 *   2. 從對話紀錄算出：已經問了幾道主問題、這一輪面試官「可以」做哪些動作
 *   3. 組出 system prompt（告訴模型職缺、規則、進度）+ 對話紀錄，呼叫 OpenAI
 *   4. 要求模型用固定的 JSON 格式回答（structured output），解析並檢查
 *   5. 整理成 InterviewResponse 回傳給前端
 *
 * 【面試官的三種動作】
 *   - question：出下一道「主問題」（會算進題數）
 *   - followup：針對剛才的回答「追問」（不算題數，每題最多一次）
 *   - final   ：面試結束，給總分與建議
 */
import OpenAI from "openai";
import {
  ABILITIES,
  DEFAULT_QUESTION_COUNT,
  MAX_ANSWER_LENGTH,
  MAX_JOB_DESCRIPTION_LENGTH,
  MAX_QUESTION_COUNT,
  MIN_QUESTION_COUNT,
  type AbilityKey,
  type Evaluation,
  type InterviewAction,
  type InterviewResponse,
  type Turn,
} from "@/lib/interview";
// 使用的 OpenAI 模型：可在 .env.local 設定 OPENAI_MODEL 覆蓋（見 lib/openai.ts）
import { MODEL } from "@/lib/openai";

/** 回傳 400 錯誤（前端送來的資料有問題時使用），前端會把 error 文字直接顯示給使用者 */
function badRequest(error: string) {
  return Response.json({ error }, { status: 400 });
}

/**
 * 解析題目數量。
 * - 沒填（undefined / null / 空字串）→ 用預設值 3 題
 * - 不是整數或超出 1–10 → 回傳 null，讓呼叫端回 400
 */
function parseQuestionCount(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === "") return DEFAULT_QUESTION_COUNT;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < MIN_QUESTION_COUNT || n > MAX_QUESTION_COUNT) return null;
  return n;
}

/**
 * 檢查並整理前端送來的對話紀錄。
 * 因為資料來自瀏覽器、不可完全信任，所以逐筆確認格式：
 * - 面試官的發言必須標明 kind 是 question 或 followup
 * - 候選人的回答不能超過長度上限（避免送出超長內容浪費 token）
 * 任何一筆格式不對就回傳 null，呼叫端會回 400。
 */
function parseHistory(raw: unknown): Turn[] | null {
  if (raw === undefined) return []; // 第一次呼叫（還沒開始面試）可以不帶 history
  if (!Array.isArray(raw)) return null;
  const turns: Turn[] = [];
  for (const t of raw) {
    if (!t || typeof t !== "object" || typeof t.content !== "string") return null;
    if (t.role === "interviewer" && (t.kind === "question" || t.kind === "followup")) {
      turns.push({ role: "interviewer", kind: t.kind, content: t.content });
    } else if (t.role === "candidate") {
      if (t.content.length > MAX_ANSWER_LENGTH) return null;
      turns.push({ role: "candidate", content: t.content });
    } else {
      return null;
    }
  }
  return turns;
}

/**
 * 依目前進度，決定面試官「這一輪可以選擇」的動作。
 *
 * 這是控制面試節奏的關鍵：規則由伺服器決定，不交給模型自由發揮，
 * 這樣模型就不可能無限追問、多出題、或還沒問完就提早結束。
 *
 *   還沒開始                    → 只能 question（出第 1 題）
 *   還沒問滿題數                → 可以 question（下一題）
 *   已經問滿題數                → 可以 final（結束評分）
 *   上一句面試官是主問題         → 另外還可以 followup（追問）
 *   上一句面試官已經是追問       → 不能再追問（每題最多追問一次）
 *
 * 模型只能在這份清單裡挑一個（見下方 responseSchema 的 enum）。
 */
function allowedActions(history: Turn[], questionCount: number): InterviewAction[] {
  if (history.length === 0) return ["question"];
  const interviewerTurns = history.filter((t) => t.role === "interviewer");
  const asked = interviewerTurns.filter((t) => t.kind === "question").length;
  const last = interviewerTurns.at(-1);
  // 每一題最多追問一次：只有上一句是「主問題」時才允許追問
  const canFollowUp = last?.kind === "question";
  const next: InterviewAction = asked < questionCount ? "question" : "final";
  return canFollowUp ? [next, "followup"] : [next];
}

/**
 * 組出給模型的 system prompt（模型的「角色設定與規則」）。
 * 內容包含：職缺描述、面試規則、目前進度、本輪允許的動作、輸出格式說明，
 * 以及已問過的主問題清單（讓最後評分時能逐題對應，不會把追問當成獨立一題）。
 */
/** 一道主問題，以及它底下的追問（沒有追問則為 null） */
type AskedQuestion = { question: string; followUp: string | null };

/**
 * 從對話紀錄整理出「每道主問題 + 它的追問」。
 * 追問一定接在它所屬的主問題之後，所以遇到 followup 就掛到最近一道主問題底下。
 */
function collectAskedQuestions(history: Turn[]): AskedQuestion[] {
  const result: AskedQuestion[] = [];
  for (const t of history) {
    if (t.role !== "interviewer") continue;
    if (t.kind === "question") result.push({ question: t.content, followUp: null });
    else if (result.length > 0) result.at(-1)!.followUp = t.content;
  }
  return result;
}

function buildSystemPrompt(
  jobDescription: string,
  questionCount: number,
  askedQuestions: AskedQuestion[],
  actions: InterviewAction[],
) {
  const asked = askedQuestions.length;
  // 每種動作的說明文字；只會把「本輪允許的動作」放進 prompt
  const actionDocs: Record<InterviewAction, string> = {
    question: `"question"：出下一道新的主問題（這會是第 ${asked + 1} 題）。`,
    followup: `"followup"：針對候選人剛才的回答追問一次（回答模糊、缺少具體例子、或值得深入時使用）。`,
    final: `"final"：面試結束。message 寫一段簡短的結語，並在 evaluation 填入完整評分。`,
  };

  return `你是一位專業、友善但嚴謹的面試官，正在依照以下職缺描述進行模擬面試。請一律使用繁體中文。

【職缺描述】
${jobDescription}

【面試規則】
- 本次面試共 ${questionCount} 道主問題，目前已問 ${asked} 題。
- 題目要貼近職缺描述中的技能、職責與情境，難度循序漸進，並混合技術／專業題與行為題。
- 一次只問一個問題，不要在 message 裡替候選人回答或給提示。
- 出新題或追問前，可以用一句話簡短回應候選人上一個回答，但不要在面試中途打分數。

【本輪你只能選擇以下動作之一】
${actions.map((a) => `- ${actionDocs[a]}`).join("\n")}

【輸出】
- action：你選擇的動作。
- message：要對候選人說的話。
- evaluation：只有 action 為 "final" 時才填，其他情況必須為 null。
  - overallScore：0–100 的整數總分。
  - summary：整體表現總結。
  - strengths：表現好的地方（條列）。
  - improvements：具體、可執行的改進建議（條列）。
  - abilities：依整場面試的所有回答（含追問），為以下六個能力維度各打一個 0–100 的整數分數，並用一句話（30 字內）說明理由。
    分數要有鑑別度：表現好與不足的維度應拉開差距，不要每項都給差不多的分數；回答中沒有展現的能力請給較低分並說明「回答中較少展現」。
${ABILITIES.map((a) => `    - ${a.key}（${a.label}）：${a.description}`).join("\n")}
  - questionFeedback：剛好 ${asked} 筆，依序對應下方每一道主問題。追問不算獨立的題目。每筆包含：
    - question：題目。
    - score：這題的分數，0–100 的整數，和總分使用同一個尺度（例如 72），不是 10 分制。追問中的表現也要併入這題的分數。
    - comment：對主問題回答的評語。
    - suggestion：具體說明這題可以怎麼回答得更好。
    - followUp：這題若有追問（見下方清單），填入追問、對追問回答的評語（comment）與改進建議（suggestion）；沒有追問則為 null。${
    asked > 0
      ? `

【已問過的主問題與追問】
${askedQuestions
  .map(
    (q, i) => `${i + 1}. 主問題：${q.question}\n   追問：${q.followUp ?? "（無）"}`,
  )
  .join("\n")}`
      : ""
  }`;
}

/**
 * 模型回覆必須符合的 JSON Schema（OpenAI structured output）。
 * 開啟 strict 後，OpenAI 保證回傳的 JSON 一定符合這個結構，程式可以直接解析，
 * 不用擔心模型回一段無法解析的自由文字。
 *
 * 回傳格式：{ action, message, evaluation }
 * - action 的 enum 只放「本輪允許的動作」→ 模型在技術上就選不到不允許的動作
 * - evaluation 是「null 或 評分物件」二選一（只有 final 時才該有內容）
 */
function responseSchema(actions: InterviewAction[]) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["action", "message", "evaluation"],
    properties: {
      action: { type: "string", enum: actions },
      message: { type: "string" },
      evaluation: {
        anyOf: [
          { type: "null" },
          {
            type: "object",
            additionalProperties: false,
            required: ["overallScore", "summary", "strengths", "improvements", "abilities", "questionFeedback"],
            properties: {
              overallScore: { type: "integer" },
              summary: { type: "string" },
              strengths: { type: "array", items: { type: "string" } },
              improvements: { type: "array", items: { type: "string" } },
              // 能力分析：用「固定欄位名稱的物件」而不是陣列，strict 模式會保證六個維度一個都不少
              abilities: {
                type: "object",
                additionalProperties: false,
                required: ABILITIES.map((a) => a.key),
                properties: Object.fromEntries(
                  ABILITIES.map((a) => [
                    a.key,
                    {
                      type: "object",
                      additionalProperties: false,
                      required: ["score", "comment"],
                      properties: {
                        score: { type: "integer", description: `${a.label}，0–100 分` },
                        comment: { type: "string" },
                      },
                    },
                  ]),
                ),
              },
              questionFeedback: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["question", "score", "comment", "suggestion", "followUp"],
                  properties: {
                    question: { type: "string" },
                    score: { type: "integer", description: "0–100 分，與總分同一尺度" },
                    comment: { type: "string" },
                    suggestion: { type: "string" },
                    // 追問回饋：有追問時才填，否則為 null
                    followUp: {
                      anyOf: [
                        { type: "null" },
                        {
                          type: "object",
                          additionalProperties: false,
                          required: ["question", "comment", "suggestion"],
                          properties: {
                            question: { type: "string" },
                            comment: { type: "string" },
                            suggestion: { type: "string" },
                          },
                        },
                      ],
                    },
                  },
                },
              },
            },
          },
        ],
      },
    },
  };
}

/** 把數字四捨五入並限制在 min–max 之間（非數字視為 0） */
const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(Number(n) || 0)));

/** 模型回傳的評分格式：和 Evaluation 相同，只是 abilities 是「以維度 key 為欄位」的物件 */
type RawEvaluation = Omit<Evaluation, "abilities"> & {
  abilities: Record<AbilityKey, { score: number; comment: string }>;
};

/**
 * 整理模型給的評分，作為最後一道保險：
 * - 總分、每題分數、能力分數都限制在 0–100（Schema 只能限定是整數，限制不了範圍）
 * - 能力分析轉成固定順序的陣列，並補上顯示名稱（名稱由程式決定，不用模型寫的）
 * - 逐題回饋只保留與主問題數量相同的筆數，並把題目文字換成實際問過的題目
 *   （避免模型把追問也當成一題，或改寫了題目內容）
 * - 追問回饋以實際對話為準：沒追問過的題目一律 null，有追問的題目換成實際的追問原文
 */
function normalizeEvaluation(e: RawEvaluation, askedQuestions: AskedQuestion[]): Evaluation {
  return {
    ...e,
    overallScore: clamp(e.overallScore, 0, 100),
    abilities: ABILITIES.map((a) => ({
      key: a.key,
      label: a.label,
      score: clamp(e.abilities?.[a.key]?.score, 0, 100),
      comment: e.abilities?.[a.key]?.comment?.trim() ?? "",
    })),
    questionFeedback: e.questionFeedback.slice(0, askedQuestions.length).map((q, i) => {
      const asked = askedQuestions[i];
      return {
        ...q,
        question: asked.question,
        score: clamp(q.score, 0, 100),
        followUp: asked.followUp && q.followUp ? { ...q.followUp, question: asked.followUp } : null,
      };
    }),
  };
}

/**
 * POST /api/interview
 *
 * Request body（InterviewRequest）：
 *   { jobDescription: string, questionCount?: number, history: Turn[] }
 * Response（InterviewResponse）：
 *   { action, message, questionNumber, questionCount, evaluation }
 * 錯誤時：{ error: string }，搭配 4xx / 5xx 狀態碼
 */
export async function POST(request: Request) {
  // ---------- 步驟 1：讀取並驗證請求內容 ----------
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return badRequest("請求格式錯誤，需為 JSON。");
  }

  const jobDescription = typeof body.jobDescription === "string" ? body.jobDescription.trim() : "";
  if (!jobDescription) return badRequest("請輸入職缺描述。");
  if (jobDescription.length > MAX_JOB_DESCRIPTION_LENGTH) {
    return badRequest(`職缺描述請在 ${MAX_JOB_DESCRIPTION_LENGTH} 字以內。`);
  }

  const questionCount = parseQuestionCount(body.questionCount);
  if (questionCount === null) {
    return badRequest(`題目數量需為 ${MIN_QUESTION_COUNT}–${MAX_QUESTION_COUNT} 的整數。`);
  }

  const history = parseHistory(body.history);
  if (history === null) return badRequest("對話紀錄格式錯誤。");
  // 輪到面試官說話的前提：最後一句必須是候選人的回答（第一次呼叫 history 為空則例外）
  if (history.length > 0 && history.at(-1)!.role !== "candidate") {
    return badRequest("請先回答面試官的問題。");
  }

  // ---------- 步驟 2：從對話紀錄計算目前進度 ----------
  // 整理出每道主問題與它的追問，用來計算已問幾題、以及最後評分時逐題（含追問）對應
  const askedQuestions = collectAskedQuestions(history);
  const asked = askedQuestions.length;
  if (asked > questionCount) return badRequest("對話紀錄與題目數量不符。");

  // OPENAI_API_KEY 從 .env.local 讀取（Next.js 會自動載入），只存在伺服器端，不會傳到瀏覽器
  if (!process.env.OPENAI_API_KEY) {
    return Response.json({ error: "伺服器尚未設定 OPENAI_API_KEY。" }, { status: 500 });
  }

  const actions = allowedActions(history, questionCount);
  const client = new OpenAI(); // 未傳參數時，SDK 會自動讀取 process.env.OPENAI_API_KEY

  try {
    // ---------- 步驟 3：呼叫 OpenAI ----------
    // 訊息順序：system（規則）→ 歷史對話（面試官 = assistant、候選人 = user）
    const completion = await client.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: buildSystemPrompt(jobDescription, questionCount, askedQuestions, actions) },
        ...history.map((t) =>
          t.role === "interviewer"
            ? ({ role: "assistant", content: t.content } as const)
            : ({ role: "user", content: t.content } as const),
        ),
        // 第一次呼叫時還沒有任何對話，補一句候選人的開場，讓模型自然地開始出第一題
        ...(history.length === 0
          ? [{ role: "user" as const, content: "你好，我準備好開始面試了。" }]
          : []),
      ],
      // 要求模型以上面定義的 JSON Schema 回答
      response_format: {
        type: "json_schema",
        json_schema: { name: "interview_turn", strict: true, schema: responseSchema(actions) },
      },
    });

    // ---------- 步驟 4：解析並檢查模型的回覆 ----------
    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("模型沒有回傳內容");
    const parsed = JSON.parse(content) as {
      action: InterviewAction;
      message: string;
      evaluation: RawEvaluation | null;
    };

    // 雙重保險：即使有 Schema，仍再確認動作合法、結束時一定有評分
    if (!actions.includes(parsed.action)) throw new Error(`模型回傳了不允許的動作：${parsed.action}`);
    if (parsed.action === "final" && !parsed.evaluation) throw new Error("模型結束面試但沒有給評分");

    // ---------- 步驟 5：整理成回傳給前端的格式 ----------
    const result: InterviewResponse = {
      action: parsed.action,
      message: parsed.message,
      // 出新題時題號 +1；追問或結束時沿用目前題號
      questionNumber: parsed.action === "question" ? asked + 1 : asked,
      questionCount,
      evaluation:
        parsed.action === "final" && parsed.evaluation ? normalizeEvaluation(parsed.evaluation, askedQuestions) : null,
    };
    return Response.json(result);
  } catch (err) {
    // 錯誤處理：詳細錯誤只印在伺服器 console，給使用者看的是簡短的中文訊息
    console.error("[/api/interview]", err);
    // 如果是 OpenAI 回傳的錯誤（例如 401 key 無效、429 額度不足），沿用它的狀態碼
    const status = err instanceof OpenAI.APIError && err.status ? err.status : 500;
    const message =
      err instanceof OpenAI.APIError && err.status === 401
        ? "OpenAI API key 無效或已過期，請更新 .env.local。"
        : "面試官暫時無法回應，請稍後再試。";
    return Response.json({ error: message }, { status: status >= 400 && status < 600 ? status : 500 });
  }
}
