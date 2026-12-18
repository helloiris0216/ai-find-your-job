/**
 * /api/resume — 履歷產生 API
 *
 * 【流程】
 *   1. 驗證並整理使用者填寫的表單（ResumeForm）
 *   2. 把需要「寫作」的部分交給 OpenAI：個人簡介、工作經歷條列、專案描述、技能整理、其他經歷
 *   3. 把 AI 寫的內容和使用者原本填的事實資料（姓名、聯絡方式、公司、學校、日期…）合併成 ResumeData
 *
 * 【為什麼不把整份履歷都交給 AI 產生？】
 * 姓名、電話、公司名稱、學校、日期這類「事實」一律由程式直接從表單複製，AI 碰不到，
 * 這樣就不會出現模型把電話寫錯、或捏造一間公司的情況。AI 只負責「把使用者提供的內容寫得更好」。
 *
 * 三種履歷風格只是「同一份 ResumeData 的不同排版」，由前端的範本元件處理，所以 AI 只需要呼叫一次。
 */
import OpenAI from "openai";
import { MODEL } from "@/lib/openai";
import {
  LIMITS,
  formatPeriod,
  splitList,
  type EducationInput,
  type ExperienceInput,
  type LanguageInput,
  type ProjectInput,
  type ResumeData,
  type ResumeForm,
} from "@/lib/resume";

function badRequest(error: string) {
  return Response.json({ error }, { status: 400 });
}

/** 取出字串並裁切長度；不是字串就回傳空字串（資料來自瀏覽器，不能完全信任） */
function str(value: unknown, max: number = LIMITS.shortText) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** 取出陣列並限制筆數，再把每一筆交給 mapper 整理；最後濾掉 mapper 判定為空的項目（回傳 null） */
function list<T>(value: unknown, max: number, mapper: (item: Record<string, unknown>) => T | null): T[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, max)
    .map((item) => (item && typeof item === "object" ? mapper(item as Record<string, unknown>) : null))
    .filter((item): item is T => item !== null);
}

/**
 * 整理表單：裁切長度、限制筆數、移除空白項目。
 * 例如使用者新增了一段工作經歷卻什麼都沒填，那一段就會被丟掉。
 */
function sanitizeForm(raw: Record<string, unknown>): ResumeForm {
  const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
  const basics = obj(raw.basics);
  const preferences = obj(raw.preferences);
  const profile = obj(raw.profile);

  return {
    basics: {
      name: str(basics.name, 40),
      title: str(basics.title, 60),
      email: str(basics.email),
      phone: str(basics.phone, 30),
      location: str(basics.location, 30),
      link: str(basics.link),
    },
    preferences: {
      experienceYears: str(preferences.experienceYears, 30),
      jobType: str(preferences.jobType, 30),
      availability: str(preferences.availability, 30),
      salary: str(preferences.salary, 40),
    },
    profile: { traits: str(profile.traits), goal: str(profile.goal, LIMITS.longText) },
    experiences: list<ExperienceInput>(raw.experiences, LIMITS.experiences, (e) => {
      const item = {
        company: str(e.company),
        role: str(e.role),
        start: str(e.start, 7),
        end: str(e.end, 7),
        current: e.current === true,
        description: str(e.description, LIMITS.longText),
      };
      return item.company || item.role ? item : null;
    }),
    educations: list<EducationInput>(raw.educations, LIMITS.educations, (e) => {
      const item = {
        school: str(e.school),
        major: str(e.major),
        degree: str(e.degree, 20),
        start: str(e.start, 7),
        end: str(e.end, 7),
      };
      return item.school ? item : null;
    }),
    skills: str(raw.skills, LIMITS.longText),
    certifications: str(raw.certifications, LIMITS.longText),
    languages: list<LanguageInput>(raw.languages, LIMITS.languages, (l) => {
      const item = { language: str(l.language, 20), level: str(l.level, 20) };
      return item.language ? item : null;
    }),
    projects: list<ProjectInput>(raw.projects, LIMITS.projects, (p) => {
      const item = { name: str(p.name), description: str(p.description, LIMITS.longText) };
      return item.name ? item : null;
    }),
    extras: str(raw.extras, LIMITS.longText),
  };
}

/** 給模型的指示：說明要寫什麼、寫多長、以及「不可捏造」的規則 */
function buildPrompt(form: ResumeForm) {
  return `你是一位專業的履歷顧問，請根據使用者提供的資料，用繁體中文撰寫履歷中需要文字潤飾的部分。

【共同規則】
- 只能使用使用者提供的資訊，不可捏造公司、數字、成果、技能或經歷。使用者沒有提供數字，就不要自己加數字。
- 語氣專業、精簡、具體，適合放在一頁 A4 的履歷上。
- 使用台灣常用的職場用語。

【要產生的欄位】
- summary：個人簡介，2–3 句、80–120 字，以應徵職位「${form.basics.title}」為核心，結合年資、個人特色、職涯目標與最相關的經歷。
- experiences：與輸入的工作經歷「相同數量、相同順序」（共 ${form.experiences.length} 段）。每段的 bullets 為 2–${LIMITS.bulletsPerExperience} 點，
  每點以動詞開頭、一句話（約 20–40 字），優先呈現成果與數字；若該段沒有填寫工作內容，bullets 為空陣列。
- projects：與輸入的專案「相同數量、相同順序」（共 ${form.projects.length} 個），每個 description 精簡為一句話（40 字內）。
- skills：從使用者填寫的技能整理出最多 ${LIMITS.skills} 項，去除重複、統一寫法，依與應徵職位的相關程度排序。不可加入使用者沒寫的技能。
- extras：從「其他經歷」整理出最多 3 點簡短條目；沒有則為空陣列。

【使用者資料（JSON）】
${JSON.stringify(
  {
    應徵職位: form.basics.title,
    求職條件: form.preferences,
    個人特色: form.profile.traits,
    職涯目標: form.profile.goal,
    工作經歷: form.experiences.map((e) => ({
      公司: e.company,
      職稱: e.role,
      期間: formatPeriod(e.start, e.end, e.current),
      工作內容: e.description,
    })),
    學歷: form.educations.map((e) => `${e.school} ${e.major} ${e.degree}`),
    技能: form.skills,
    證照: form.certifications,
    語言: form.languages,
    專案: form.projects,
    其他經歷: form.extras,
  },
  null,
  2,
)}`;
}

/** 模型回覆的 JSON Schema（strict 模式保證格式正確） */
const RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "experiences", "projects", "skills", "extras"],
  properties: {
    summary: { type: "string" },
    experiences: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["bullets"],
        properties: { bullets: { type: "array", items: { type: "string" } } },
      },
    },
    projects: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["description"],
        properties: { description: { type: "string" } },
      },
    },
    skills: { type: "array", items: { type: "string" } },
    extras: { type: "array", items: { type: "string" } },
  },
};

type AiResult = {
  summary: string;
  experiences: { bullets: string[] }[];
  projects: { description: string }[];
  skills: string[];
  extras: string[];
};

/**
 * 合併：事實資料來自表單，文字內容來自 AI。
 * AI 回傳的筆數若與表單不一致，用 index 對應，缺的部分退回使用者原本的文字。
 */
function mergeResume(form: ResumeForm, ai: AiResult): ResumeData {
  const { basics, preferences } = form;
  return {
    name: basics.name,
    title: basics.title,
    contacts: { email: basics.email, phone: basics.phone, location: basics.location, link: basics.link },
    summary: ai.summary.trim(),
    // 求職條件組成簡短標籤，空的欄位不顯示
    preferences: [
      preferences.experienceYears && `年資：${preferences.experienceYears}`,
      preferences.jobType,
      preferences.availability && `可上班：${preferences.availability}`,
      preferences.salary && `期望待遇：${preferences.salary}`,
    ].filter((v): v is string => Boolean(v)),
    experiences: form.experiences.map((e, i) => ({
      company: e.company,
      role: e.role,
      period: formatPeriod(e.start, e.end, e.current),
      bullets: (ai.experiences[i]?.bullets ?? [])
        .map((b) => b.trim())
        .filter(Boolean)
        .slice(0, LIMITS.bulletsPerExperience),
    })),
    educations: form.educations.map((e) => ({
      school: e.school,
      degree: e.degree,
      major: e.major,
      period: formatPeriod(e.start, e.end),
    })),
    // AI 整理過的技能若是空的，就退回使用者原本輸入的清單
    skills: (ai.skills.length ? ai.skills : splitList(form.skills)).slice(0, LIMITS.skills),
    languages: form.languages,
    certifications: splitList(form.certifications),
    projects: form.projects.map((p, i) => ({
      name: p.name,
      description: ai.projects[i]?.description?.trim() || p.description,
    })),
    extras: ai.extras.map((x) => x.trim()).filter(Boolean).slice(0, 3),
  };
}

/**
 * POST /api/resume
 * Request：{ form: ResumeForm }
 * Response：{ resume: ResumeData }，錯誤時 { error: string }
 */
export async function POST(request: Request) {
  // ---------- 步驟 1：讀取並驗證表單 ----------
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return badRequest("請求格式錯誤，需為 JSON。");
  }
  if (!body.form || typeof body.form !== "object") return badRequest("缺少履歷資料。");

  const form = sanitizeForm(body.form as Record<string, unknown>);
  if (!form.basics.name) return badRequest("請填寫姓名。");
  if (!form.basics.title) return badRequest("請填寫應徵職位。");
  if (!form.basics.email && !form.basics.phone) return badRequest("Email 與電話請至少填寫一項。");

  if (!process.env.OPENAI_API_KEY) {
    return Response.json({ error: "伺服器尚未設定 OPENAI_API_KEY。" }, { status: 500 });
  }

  try {
    // ---------- 步驟 2：請 AI 撰寫文字內容 ----------
    const client = new OpenAI();
    const completion = await client.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: buildPrompt(form) }],
      response_format: {
        type: "json_schema",
        json_schema: { name: "resume_content", strict: true, schema: RESPONSE_SCHEMA },
      },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("模型沒有回傳內容");
    const ai = JSON.parse(content) as AiResult;

    // ---------- 步驟 3：合併事實資料與 AI 文字，回傳給前端 ----------
    const resume: ResumeData = mergeResume(form, ai);
    return Response.json({ resume });
  } catch (err) {
    console.error("[/api/resume]", err);
    const status = err instanceof OpenAI.APIError && err.status ? err.status : 500;
    const message =
      err instanceof OpenAI.APIError && err.status === 401
        ? "OpenAI API key 無效或已過期，請更新 .env.local。"
        : "履歷產生失敗，請稍後再試。";
    return Response.json({ error: message }, { status: status >= 400 && status < 600 ? status : 500 });
  }
}
