/**
 * 面試結果的數據圖表
 *
 *   AbilityMeters      能力分析：六個能力維度各一條量表（名稱 + 橫條 + 分數 + 一句說明）
 *   QuestionScoreChart 逐題得分：每道主問題一條橫條，滑鼠移上去看題目與分數
 *
 * 【為什麼用橫條，而不是雷達圖？】
 * 每個能力都是「一個分數對滿分 100」，對齊在同一條起點的橫條最容易比較長短；
 * 雷達圖的面積與角度會讓人誤判差距，而且維度順序一換，形狀就完全不同。
 *
 * 【配色】只用網站的橘色一個顏色：填色 = 橘（accent）、底軌 = 淡橘（accent-soft）。
 * 文字一律用文字色，不用橘色，確保可讀性。強項／待加強用文字標籤標示，不靠顏色區分。
 *
 * 兩個圖表都提供「表格」檢視，方便無法看清圖形或需要精確數字的使用者。
 */
"use client";

import { useState } from "react";
import { ABILITIES, type Ability, type QuestionFeedback } from "@/lib/interview";

/* ------------------------------------------------------------------ */
/* 共用：區塊標題 + 圖表／表格切換                                          */
/* ------------------------------------------------------------------ */

function ChartHeader({
  title,
  subtitle,
  view,
  onViewChange,
}: {
  title: string;
  subtitle: string;
  view: "chart" | "table";
  onViewChange: (v: "chart" | "table") => void;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h3 className="font-bold">{title}</h3>
        <p className="mt-0.5 text-xs text-ink-soft">{subtitle}</p>
      </div>
      {/* 圖表／表格切換（segmented control） */}
      <div role="group" aria-label={`${title}檢視方式`} className="flex rounded-full bg-paper-deep p-0.5 text-xs">
        {(["chart", "table"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => onViewChange(v)}
            className={`rounded-full px-3 py-1 transition ${view === v ? "bg-white font-medium shadow-sm" : "text-ink-soft hover:text-ink"}`}
          >
            {v === "chart" ? "圖表" : "表格"}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 能力分析：量表列表                                                     */
/* ------------------------------------------------------------------ */

export function AbilityMeters({ abilities }: { abilities: Ability[] }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  if (abilities.length === 0) return null;

  // 找出最高與最低分的維度，用文字標籤標示（分數相同時不標示，避免誤導）
  const scores = abilities.map((a) => a.score);
  const max = Math.max(...scores);
  const min = Math.min(...scores);
  const hasSpread = max !== min;
  const descriptionOf = (key: Ability["key"]) => ABILITIES.find((a) => a.key === key)?.description ?? "";

  return (
    <section className="flex flex-col gap-5">
      <ChartHeader title="能力分析" subtitle="依整場面試的回答（含追問）評估，滿分 100" view={view} onViewChange={setView} />

      {view === "chart" ? (
        <ul className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
          {abilities.map((a) => (
            <li
              key={a.key}
              tabIndex={0}
              aria-label={`${a.label} ${a.score} 分。${a.comment}`}
              className="group relative rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
            >
              {/* 名稱 + 標籤 + 分數 */}
              <div className="flex items-baseline justify-between gap-3">
                <p className="flex items-center gap-2 text-sm font-medium">
                  {a.label}
                  {hasSpread && a.score === max && <Tag>最強項</Tag>}
                  {hasSpread && a.score === min && <Tag>優先加強</Tag>}
                </p>
                <p className="font-mono text-sm font-medium tabular-nums">{a.score}</p>
              </div>

              {/* 量表：底軌淡橘、填色橘，寬度 = 分數 % */}
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-accent-soft">
                <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${a.score}%` }} />
              </div>

              {/* 一句話說明為什麼是這個分數 */}
              <p className="mt-2 text-xs leading-5 text-ink-soft">{a.comment}</p>

              {/* 滑鼠移上去／鍵盤聚焦時，顯示這個能力的評估標準 */}
              <div
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-0 z-10 mb-2 w-64 rounded-xl bg-ink px-3 py-2 text-xs leading-5 text-paper opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <span className="font-medium">{a.label}</span>：{descriptionOf(a.key)}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <DataTable
          headers={["能力", "分數", "說明"]}
          rows={abilities.map((a) => [a.label, String(a.score), a.comment])}
        />
      )}
    </section>
  );
}

/** 中性的文字標籤（不使用顏色區分意義） */
function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full border border-line px-2 py-px text-[10px] font-normal text-ink-soft">{children}</span>;
}

/* ------------------------------------------------------------------ */
/* 逐題得分：橫條圖                                                       */
/* ------------------------------------------------------------------ */

const TICKS = [0, 25, 50, 75, 100]; // X 軸刻度

export function QuestionScoreChart({ questions }: { questions: QuestionFeedback[] }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const [hovered, setHovered] = useState<number | null>(null);
  // 只有一題時，一條橫條沒有比較的意義，逐題回饋卡片已經有分數，所以不顯示
  if (questions.length < 2) return null;

  return (
    <section className="flex flex-col gap-5">
      <ChartHeader title="逐題得分" subtitle="每一道主問題的分數（已包含追問的表現）" view={view} onViewChange={setView} />

      {view === "chart" ? (
        <div className="grid grid-cols-[3rem_1fr] gap-x-3">
          {/* 每一題一列：左側題號、右側橫條 */}
          {questions.map((q, i) => (
            <div key={i} className="contents">
              <span className="flex h-9 items-center font-mono text-xs text-ink-soft">Q{i + 1}</span>
              <div
                className="relative flex h-9 items-center"
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
                tabIndex={0}
                aria-label={`第 ${i + 1} 題 ${q.score} 分${q.followUp ? "，含追問" : ""}`}
              >
                {/* 背景格線（不搶視覺） */}
                {TICKS.map((t) => (
                  <span key={t} aria-hidden className="absolute inset-y-0 w-px bg-line/70" style={{ left: `${t}%` }} />
                ))}
                {/* 橫條：從 0 開始，資料端圓角 4px */}
                <div
                  className={`relative h-4 rounded-r-[4px] bg-accent transition-[width,opacity] duration-700 ${
                    hovered !== null && hovered !== i ? "opacity-40" : ""
                  }`}
                  style={{ width: `${Math.max(q.score, 0.5)}%` }}
                />
                {/* 提示框：題目、分數、是否有追問 */}
                {hovered === i && (
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute bottom-full left-0 z-10 mb-1 w-72 max-w-[80vw] rounded-xl bg-ink px-3 py-2 text-xs leading-5 text-paper shadow-lg"
                  >
                    <p className="font-mono">
                      Q{i + 1}・<span className="font-medium">{q.score} 分</span>
                      {q.followUp && <span className="text-paper/60">・含追問</span>}
                    </p>
                    <p className="mt-1 line-clamp-3 text-paper/80">{q.question}</p>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* X 軸刻度 */}
          <span />
          <div className="relative mt-1 h-4 font-mono text-[10px] tabular-nums text-ink-soft">
            {TICKS.map((t) => (
              <span
                key={t}
                className="absolute"
                style={{ left: `${t}%`, transform: t === 0 ? "none" : t === 100 ? "translateX(-100%)" : "translateX(-50%)" }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <DataTable
          headers={["題號", "分數", "追問", "題目"]}
          rows={questions.map((q, i) => [`Q${i + 1}`, String(q.score), q.followUp ? "有" : "—", q.question])}
        />
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 表格檢視                                                              */
/* ------------------------------------------------------------------ */

function DataTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-left text-sm">
        <thead className="bg-paper-deep/60 text-xs text-ink-soft">
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col" className="whitespace-nowrap px-4 py-2.5 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j} className={`px-4 py-2.5 align-top ${j === 1 ? "font-mono tabular-nums" : ""} ${j === 0 ? "whitespace-nowrap font-medium" : "text-ink-soft"}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
