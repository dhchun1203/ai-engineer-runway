"use client";

// 35회차(Tailwind CSS 개념과 간단한 사용법) 2절: 클래스 이름 하나가 CSS 규칙 하나가 되는 해부도.
// 탭마다 클래스 이름을 조각으로 나눠 공식 명칭을 달고, 빌드된 CSS 규칙과 크롬 계산값(computed value)을 보여 준다.
// 빌드 CSS와 계산값은 맥 크롬(Tailwind 4.3.5, Vite 8.4)에서 직접 잰 값을 글자 그대로 옮겼다.
// 빌드 CSS는 한 줄로 압축돼 나오므로 중괄호에서만 줄을 나눴다(글자는 그대로).

import { useState } from "react";
import { MousePointer2, MousePointerClick } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

type Tone = "variant" | "utility" | "property" | "value" | "theme" | "media";

const TONE: Record<Tone, { term: string; text: string; bar: string }> = {
  variant: {
    term: "변형(variant)",
    text: "text-warn dark:text-warn-dark",
    bar: "border-b-warn dark:border-b-warn-dark",
  },
  utility: {
    term: "유틸리티(utility)",
    text: "text-action dark:text-action-dark",
    bar: "border-b-action dark:border-b-action-dark",
  },
  property: {
    term: "속성(property)",
    text: "text-accent dark:text-accent-dark",
    bar: "border-b-accent dark:border-b-accent-dark",
  },
  value: {
    term: "값(value)",
    text: "text-ok dark:text-ok-dark",
    bar: "border-b-ok dark:border-b-ok-dark",
  },
  theme: {
    term: "테마 변수(theme variable)",
    text: "text-foreground dark:text-foreground-dark",
    bar: "border-b-foreground dark:border-b-foreground-dark",
  },
  media: {
    term: "미디어 쿼리(media query)",
    text: "text-destructive dark:text-destructive-dark",
    bar: "border-b-destructive dark:border-b-destructive-dark",
  },
};

// 클래스 이름의 한 조각. term이 있으면 기본 명칭 대신 쓴다.
type Part = { text: string; tone: Tone; term?: string; note: string };
// CSS 한 줄: 들여쓰기 칸 수와, 색을 입힐 조각들.
type Seg = string | [string, Tone];
type Line = { indent: number; segs: Seg[] };

type Tab = {
  id: string;
  cls: string;
  whole: string;
  parts: (Part | "-")[];
  css: Line[];
  theme?: string;
};

const TABS: Tab[] = [
  {
    id: "p-5",
    cls: "p-5",
    whole: "`p-5` 전체가 유틸리티(utility) 하나예요.",
    parts: [
      { text: "p", tone: "property", note: "`padding`(안쪽 여백)의 약자" },
      "-",
      { text: "5", tone: "value", note: "간격 단위(spacing scale) 5칸" },
    ],
    css: [
      { indent: 0, segs: [".p-5{"] },
      { indent: 1, segs: [["padding", "property"], ":", ["calc(var(--spacing) * 5)", "value"]] },
      { indent: 0, segs: ["}"] },
    ],
    theme: "--spacing:.25rem",
  },
  {
    id: "bg-stone-900",
    cls: "bg-stone-900",
    whole: "`bg-stone-900` 전체가 유틸리티(utility) 하나예요.",
    parts: [
      { text: "bg", tone: "property", note: "`background-color`(배경색)" },
      "-",
      { text: "stone", tone: "value", term: "값(value), 색 이름(color)", note: "돌 색 계열" },
      "-",
      { text: "900", tone: "value", term: "값(value), 진하기(shade)", note: "`50`(옅음)부터 `950`(진함)까지" },
    ],
    css: [
      { indent: 0, segs: [".bg-stone-900{"] },
      { indent: 1, segs: [["background-color", "property"], ":", ["var(--color-stone-900)", "value"]] },
      { indent: 0, segs: ["}"] },
    ],
    theme: "--color-stone-900:oklch(21.6% .006 56.043)",
  },
  {
    id: "hover",
    cls: "hover:bg-stone-700",
    whole: "변형(variant) 하나 + 유틸리티(utility) 하나예요.",
    parts: [
      { text: "hover:", tone: "variant", note: "마우스를 올렸을 때만" },
      { text: "bg-stone-700", tone: "utility", note: "배경색을 `stone-700`으로" },
    ],
    css: [
      { indent: 0, segs: [["@media (hover:hover)", "media"], "{"] },
      { indent: 1, segs: [".hover\\:bg-stone-700", [":hover", "variant"], "{"] },
      { indent: 2, segs: [["background-color", "property"], ":", ["var(--color-stone-700)", "value"]] },
      { indent: 1, segs: ["}"] },
      { indent: 0, segs: ["}"] },
    ],
  },
  {
    id: "sm",
    cls: "sm:grid-cols-2",
    whole: "반응형 변형(breakpoint variant) 하나 + 유틸리티(utility) 하나예요.",
    parts: [
      { text: "sm:", tone: "variant", term: "반응형 변형(breakpoint variant)", note: "화면 폭 `640px` 이상에서만" },
      { text: "grid-cols-2", tone: "utility", note: "그리드(grid)를 2열로" },
    ],
    css: [
      { indent: 0, segs: [["@media (width>=40rem)", "media"], "{"] },
      { indent: 1, segs: [".sm\\:grid-cols-2{"] },
      { indent: 2, segs: [["grid-template-columns", "property"], ":", ["repeat(2,minmax(0,1fr))", "value"]] },
      { indent: 1, segs: ["}"] },
      { indent: 0, segs: ["}"] },
    ],
  },
];

const STONE_900 = "oklch(0.216 0.006 56.043)";
const STONE_700 = "oklch(0.374 0.01 67.558)";

function Swatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-9 w-12 shrink-0 border border-line dark:border-line-dark"
      style={{ backgroundColor: color }}
    />
  );
}

function Computed({ tab }: { tab: Tab }) {
  const [hovered, setHovered] = useState(false);

  if (tab.id === "p-5") {
    return (
      <>
        <p className="font-mono text-body font-bold">padding: 20px</p>
        <p className={`mt-1 text-label leading-snug ${MUTED}`}>
          {rich("`--spacing`이 `.25rem`이라 5칸은 `1.25rem`, 글자 크기 16px 기준으로 `20px`이에요.")}
        </p>
      </>
    );
  }
  if (tab.id === "bg-stone-900") {
    return (
      <>
        <div className="flex items-center gap-2.5">
          <Swatch color={STONE_900} />
          <p className="min-w-0 font-mono text-label font-bold [overflow-wrap:anywhere]">
            background-color: {STONE_900}
          </p>
        </div>
        <p className={`mt-1 text-label leading-snug ${MUTED}`}>
          {rich("테마의 `21.6%`를 크롬은 `0.216`처럼 소수로 다시 적어요. 같은 색이에요.")}
        </p>
      </>
    );
  }
  if (tab.id === "hover") {
    return (
      <>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-hover-toggle
            onClick={() => setHovered((h) => !h)}
            aria-pressed={hovered}
            className={`tap-feedback min-h-11 px-3 text-label font-semibold ${hovered ? "btn-action" : "btn"}`}
          >
            {hovered ? (
              <MousePointerClick className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <MousePointer2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {hovered ? "마우스 올림" : "올리기 전"}
          </button>
          <div className="flex min-w-0 items-center gap-2.5">
            <Swatch color={hovered ? STONE_700 : STONE_900} />
            <p data-hover-value className="min-w-0 font-mono text-label font-bold [overflow-wrap:anywhere]">
              {hovered ? STONE_700 : STONE_900}
            </p>
          </div>
        </div>
        <p className={`mt-1 text-label leading-snug ${MUTED}`}>
          {rich(
            "버튼을 눌러 마우스를 올린 상태로 바꿔 봐요. `(hover:hover)`는 마우스처럼 올려 둘 수 있는 기기에서만 맞는 미디어 쿼리(media query)라, 터치가 기본인 기기에서는 이 규칙이 켜지지 않아요.",
          )}
        </p>
      </>
    );
  }
  return (
    <>
      <p className="font-mono text-body font-bold">40rem = 640px</p>
      <p className={`mt-1 text-label leading-snug ${MUTED}`}>
        {rich(
          "화면 폭이 `640px` 이상일 때만 규칙이 켜져 2열이 되고, 그보다 좁으면 이 규칙이 없어 원래 모습(1열)으로 남아요.",
        )}
      </p>
    </>
  );
}

export function ClassAnatomy() {
  const [tabId, setTabId] = useState(TABS[0].id);
  const tab = TABS.find((t) => t.id === tabId) ?? TABS[0];

  return (
    <div data-figure className="not-prose panel @container my-6 min-w-0 p-4 sm:p-5">
      <div className="text-label font-bold">클래스 이름 하나 해부하기</div>

      <div className="mt-2 flex flex-wrap gap-1.5" role="tablist" aria-label="클래스 고르기">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            data-tab={t.id}
            aria-selected={t.id === tab.id}
            onClick={() => setTabId(t.id)}
            className={`tap-feedback min-h-11 px-3 font-mono text-label font-semibold ${t.id === tab.id ? "btn-action" : "btn"}`}
          >
            {t.cls}
          </button>
        ))}
      </div>

      {/* 클래스 이름 조각 */}
      <div className="mt-3 border border-line bg-surface px-3 py-3 dark:border-line-dark dark:bg-surface-dark">
        <p className={`text-label ${MUTED}`}>클래스 이름</p>
        <div className="mt-1.5 flex flex-wrap items-start gap-x-1 gap-y-3">
          {tab.parts.map((p, i) =>
            p === "-" ? null : (
              // 앞 조각과 잇는 하이픈은 이 조각에 붙여, 줄이 바뀌어도 하이픈만 홀로 남지 않게 한다.
              <div key={i} className="flex min-w-0 items-start gap-1">
                {tab.parts[i - 1] === "-" ? (
                  <span className={`font-mono text-[1.35rem] font-bold leading-none ${MUTED}`}>-</span>
                ) : null}
                <div data-part={p.tone} className="flex min-w-0 max-w-[13rem] flex-col">
                  <span className={`border-b-4 pb-1 font-mono text-[1.35rem] font-bold leading-none ${TONE[p.tone].bar}`}>
                    {p.text}
                  </span>
                  <span className={`mt-1 text-label font-bold leading-snug ${TONE[p.tone].text}`}>
                    {p.term ?? TONE[p.tone].term}
                  </span>
                  <span className={`text-label leading-snug ${MUTED}`}>{rich(p.note)}</span>
                </div>
              </div>
            ),
          )}
        </div>
        <p className="mt-2.5 text-label leading-snug">{rich(tab.whole)}</p>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 @xl:grid-cols-2">
        {/* 빌드된 CSS */}
        <div className="min-w-0 border border-line bg-surface-2/40 px-3 py-2.5 dark:border-line-dark dark:bg-surface-2-dark/40">
          <p className="text-label font-bold">빌드된 CSS 규칙(CSS rule)</p>
          <div data-css className="mt-1.5 font-mono text-label leading-relaxed [overflow-wrap:anywhere]">
            {tab.css.map((line, i) => (
              <div key={i} style={{ paddingLeft: `${line.indent}rem` }}>
                {line.segs.map((s, j) =>
                  typeof s === "string" ? (
                    <span key={j}>{s}</span>
                  ) : (
                    <span key={j} className={`font-bold ${TONE[s[1]].text}`}>
                      {s[0]}
                    </span>
                  ),
                )}
              </div>
            ))}
          </div>
          {tab.theme ? (
            <div className="mt-2 border-t border-line pt-2 dark:border-line-dark">
              <p className={`text-label font-bold ${TONE.theme.text}`}>{TONE.theme.term}</p>
              <p className="font-mono text-label leading-relaxed [overflow-wrap:anywhere]">{tab.theme}</p>
            </div>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-line pt-2 dark:border-line-dark">
            {Array.from(new Set(tab.css.flatMap((l) => l.segs.filter((s): s is [string, Tone] => typeof s !== "string").map((s) => s[1])))).map(
              (tone) => (
                <span key={tone} className={`text-label font-semibold ${TONE[tone].text}`}>
                  {TONE[tone].term}
                </span>
              ),
            )}
          </div>
        </div>

        {/* 크롬 계산값 */}
        <div className="min-w-0 border border-line bg-surface px-3 py-2.5 dark:border-line-dark dark:bg-surface-dark">
          <p className="text-label font-bold">크롬 계산값(computed value)</p>
          <div className="mt-1.5">
            <Computed key={tab.id} tab={tab} />
          </div>
        </div>
      </div>

      <p className={`mt-3 text-label leading-snug ${MUTED}`}>
        {rich("빌드할 때 Tailwind는 소스 코드에 실제로 쓴 클래스 이름만 찾아 CSS 규칙으로 바꿔요. 안 쓴 클래스는 CSS 파일에 없어요.")}
      </p>
      <p className="mt-2.5 border-t border-line pt-2.5 text-center text-body font-bold dark:border-line-dark">
        클래스 하나 = CSS 규칙 하나, 쓴 클래스만 CSS로 만들어진다
      </p>
    </div>
  );
}
