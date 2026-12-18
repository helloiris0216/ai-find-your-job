/**
 * 履歷產生器：前後端共用的型別、題目選項與上限
 *
 * 資料分兩種：
 *   ResumeForm → 使用者在表單填寫的「原始答案」（前端 → API）
 *   ResumeData → 整理好、可以直接套進履歷範本的資料（API → 前端）
 *
 * 為了一張 A4 放得下，每個可重複的區塊都有數量上限（見 LIMITS）。
 */

// ---------- 數量與長度上限（控制在一頁 A4 內） ----------
export const LIMITS = {
  experiences: 3, // 工作經歷最多 3 段
  educations: 2, // 學歷最多 2 筆
  languages: 3, // 語言最多 3 種
  projects: 2, // 專案／作品最多 2 個
  bulletsPerExperience: 4, // 每段工作經歷最多 4 點
  skills: 12, // 技能最多 12 項
  shortText: 100, // 一般單行欄位字數
  longText: 600, // 多行描述欄位字數
} as const;

// ---------- 下拉選單選項 ----------
export const EXPERIENCE_YEARS = ["應屆畢業／無經驗", "1 年以下", "1–3 年", "3–5 年", "5–10 年", "10 年以上"];
export const JOB_TYPES = ["全職", "兼職", "實習", "約聘", "遠端工作", "接案"];
export const AVAILABILITY = ["隨時", "一週內", "兩週內", "一個月內", "需另行協調"];
export const DEGREES = ["博士", "碩士", "學士", "副學士／二專", "高中職", "其他"];
export const LANGUAGES = ["中文", "英文", "日文", "韓文", "台語", "粵語", "法文", "德文", "西班牙文", "其他"];
export const LANGUAGE_LEVELS = ["母語", "精通", "流利", "中等", "基礎"];
export const LOCATIONS = [
  "台北市", "新北市", "基隆市", "桃園市", "新竹市", "新竹縣", "苗栗縣", "台中市", "彰化縣", "南投縣",
  "雲林縣", "嘉義市", "嘉義縣", "台南市", "高雄市", "屏東縣", "宜蘭縣", "花蓮縣", "台東縣", "澎湖縣",
  "金門縣", "連江縣", "海外",
];

// ---------- 表單（使用者的原始答案） ----------
export type ExperienceInput = {
  company: string;
  role: string;
  start: string; // "YYYY-MM"（<input type="month"> 的格式）
  end: string; // "YYYY-MM"，在職中時為空
  current: boolean; // 是否仍在職
  description: string; // 工作內容與成就（自由輸入，AI 會改寫成條列）
};

export type EducationInput = {
  school: string;
  major: string;
  degree: string;
  start: string; // "YYYY-MM"
  end: string; // "YYYY-MM"
};

export type LanguageInput = { language: string; level: string };
export type ProjectInput = { name: string; description: string };

export type ResumeForm = {
  basics: {
    name: string;
    title: string; // 應徵職位
    email: string;
    phone: string;
    location: string;
    link: string; // LinkedIn／作品集／個人網站
  };
  preferences: {
    experienceYears: string;
    jobType: string;
    availability: string;
    salary: string;
  };
  profile: {
    traits: string; // 用幾個詞形容自己
    goal: string; // 職涯目標／想在新工作發揮什麼
  };
  experiences: ExperienceInput[];
  educations: EducationInput[];
  skills: string; // 以逗號或頓號分隔
  certifications: string; // 以逗號或頓號分隔
  languages: LanguageInput[];
  projects: ProjectInput[];
  extras: string; // 得獎、社團、志工等
};

// ---------- 履歷資料（套進範本用） ----------
export type ResumeData = {
  name: string;
  title: string;
  contacts: { email: string; phone: string; location: string; link: string };
  summary: string; // AI 撰寫的個人簡介
  preferences: string[]; // 求職條件，例如「全職」「可上班：一週內」
  experiences: { company: string; role: string; period: string; bullets: string[] }[];
  educations: { school: string; degree: string; major: string; period: string }[];
  skills: string[];
  languages: { language: string; level: string }[];
  certifications: string[];
  projects: { name: string; description: string }[];
  extras: string[];
};

// ---------- 空白項目與初始表單 ----------
export const emptyExperience = (): ExperienceInput => ({
  company: "", role: "", start: "", end: "", current: false, description: "",
});
export const emptyEducation = (): EducationInput => ({ school: "", major: "", degree: "學士", start: "", end: "" });
export const emptyLanguage = (): LanguageInput => ({ language: "英文", level: "中等" });
export const emptyProject = (): ProjectInput => ({ name: "", description: "" });

export const emptyForm = (): ResumeForm => ({
  basics: { name: "", title: "", email: "", phone: "", location: "", link: "" },
  preferences: { experienceYears: "", jobType: "全職", availability: "", salary: "" },
  profile: { traits: "", goal: "" },
  experiences: [emptyExperience()],
  educations: [emptyEducation()],
  skills: "",
  certifications: "",
  languages: [{ language: "中文", level: "母語" }, emptyLanguage()],
  projects: [],
  extras: "",
});

/** 範例資料：讓使用者一鍵看到完整效果（虛構人物） */
export const sampleForm = (): ResumeForm => ({
  basics: {
    name: "林曉安",
    title: "前端工程師",
    email: "xiaoan.lin@example.com",
    phone: "0912-345-678",
    location: "台北市",
    link: "github.com/xiaoan-dev",
  },
  preferences: { experienceYears: "3–5 年", jobType: "全職", availability: "一個月內", salary: "年薪 120 萬以上" },
  profile: {
    traits: "注重細節、溝通清楚、喜歡用數據做決策",
    goal: "希望在重視使用者體驗的產品團隊，負責前端架構與效能優化，並帶領新人成長。",
  },
  experiences: [
    {
      company: "好物電商股份有限公司",
      role: "前端工程師",
      start: "2022-03",
      end: "",
      current: true,
      description:
        "負責電商網站前台，用 Next.js 重構首頁和商品頁，LCP 從 4.1 秒降到 1.8 秒，轉換率提升約 8%。建立元件庫給 3 個團隊共用。帶 2 位新進工程師。",
    },
    {
      company: "雲端軟體有限公司",
      role: "初階前端工程師",
      start: "2020-07",
      end: "2022-02",
      current: false,
      description: "開發後台管理系統，用 React 和 TypeScript。導入單元測試，覆蓋率從 20% 到 70%。和設計師合作改版報表頁。",
    },
  ],
  educations: [{ school: "國立台灣科技大學", major: "資訊管理系", degree: "學士", start: "2016-09", end: "2020-06" }],
  skills: "React, Next.js, TypeScript, JavaScript, HTML/CSS, Tailwind CSS, Jest, Git, Web Performance, Figma",
  certifications: "AWS Certified Cloud Practitioner",
  languages: [
    { language: "中文", level: "母語" },
    { language: "英文", level: "流利" },
  ],
  projects: [
    { name: "開源 React 表單套件", description: "個人開源專案，處理複雜表單驗證，GitHub 300+ 星。" },
  ],
  extras: "2023 公司黑客松第一名\n社區程式教學志工",
});

/** 把 "2021-03" 轉成 "2021.03"；空字串維持空字串 */
export function formatMonth(value: string) {
  return value ? value.replace("-", ".") : "";
}

/** 把起訖年月組成期間文字，例如「2021.03 – 至今」 */
export function formatPeriod(start: string, end: string, current = false) {
  const s = formatMonth(start);
  const e = current ? "至今" : formatMonth(end);
  if (s && e) return `${s} – ${e}`;
  return s || e;
}

/** 把「逗號、頓號、換行」分隔的文字切成清單，並去除空白與重複 */
export function splitList(text: string) {
  return [...new Set(text.split(/[,，、;；\n]/).map((s) => s.trim()).filter(Boolean))];
}
