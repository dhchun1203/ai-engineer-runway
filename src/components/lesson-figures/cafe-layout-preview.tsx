"use client";

// 31회차(React + TypeScript + Tailwind 카페 앱): 화면 폭을 골라 보면 수업에서 만든 카페 화면의
// Tailwind 그리드가 어떻게 바뀌는지 축소해서 보여 준다.
//
// Tailwind의 `sm:`, `lg:`는 브라우저 창 폭을 보기 때문에 본문 안의 작은 칸에서는 그대로 쓸 수 없다.
// 그래서 고른 폭에서 켜지는 클래스를 직접 계산해 같은 CSS 그리드를 그린다.
// 안쪽 치수는 수업 코드의 px 값을 전부 "화면 폭 대비 비율(cqw)"로 바꿔 적었다. 틀이 좁아지면
// 글자와 여백까지 같은 비율로 줄어서, 크롬에서 잰 실제 배치와 비율이 그대로 맞는다.
// (실측: 375에서 카드 x24 y116 폭327 높이284, 장바구니 y424. 1024에서 카드 폭313, 장바구니 x691 폭309)

import { useState } from "react";
import { Coffee } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

const WIDTHS = [
  { px: 375, label: "휴대폰 375" },
  { px: 768, label: "태블릿 768" },
  { px: 1024, label: "아이패드 가로 1024" },
] as const;
type Width = (typeof WIDTHS)[number]["px"];

const SM = 640;
const LG = 1024;

type Menu = { name: string; price: string };
const DEFAULT_MENUS: Menu[] = [
  { name: "아메리카노", price: "3,000원" },
  { name: "카페라떼", price: "3,500원" },
  { name: "바닐라라떼", price: "4,000원" },
];

// "아메리카노:3,000원|카페라떼:3,500원" 꼴의 글자를 메뉴 목록으로 바꾼다.
function parseMenus(text?: string): Menu[] {
  if (!text) return DEFAULT_MENUS;
  const menus = text
    .split("|")
    .map((part) => part.split(":"))
    .filter((pair) => pair.length === 2 && pair[0].trim() && pair[1].trim())
    .map(([name, price]) => ({ name: name.trim(), price: price.trim() }));
  return menus.length > 0 ? menus : DEFAULT_MENUS;
}

// 수업 앱의 색(Tailwind 기본 팔레트). 미리보기는 앱 화면을 그린 것이라 다크 모드에서도 이 색 그대로다.
const C = {
  stone100: "#f5f5f4",
  stone500: "#78716c",
  stone800: "#292524",
  stone900: "#1c1917",
  amber100: "#fef3c7",
  amber300: "#fcd34d",
  amber700: "#b45309",
  white: "#ffffff",
};

export function CafeLayoutPreview({ menus }: { menus?: string }) {
  const [width, setWidth] = useState<Width>(1024);
  const [count, setCount] = useState<1 | 3>(1);
  const sm = width >= SM;
  const lg = width >= LG;
  const list = parseMenus(menus);
  const cards = Array.from({ length: count }, (_, i) => list[i % list.length]);

  // 수업 코드의 px 값을 화면 폭 대비 비율로 바꾼다.
  const u = (px: number) => `${((px / width) * 100).toFixed(4)}cqw`;
  const shadow = `0 ${u(1)} ${u(2)} rgb(0 0 0 / 0.08)`;

  const rows: { cls: string; on: boolean; need: string; text: string }[] = [
    {
      cls: "sm:grid-cols-2",
      on: sm,
      need: `${SM}px 이상`,
      text: sm
        ? "카드 칸이 **2열**이 돼요. 카드가 두 장씩 나란히 놓여요."
        : "아직 꺼져 있어요. 카드가 **한 줄에 한 장씩** 쌓여요.",
    },
    {
      cls: "lg:grid-cols-3",
      on: lg,
      need: `${LG}px 이상`,
      text: lg
        ? "`main`이 **3칸**으로 나뉘어요. 장바구니가 오른쪽으로 올라와요."
        : "아직 꺼져 있어요. `main`이 한 칸이라 장바구니가 **카드 아래**로 내려가요.",
    },
    {
      cls: "lg:col-span-2",
      on: lg,
      need: `${LG}px 이상`,
      text: lg
        ? "카드 영역이 3칸 중 **왼쪽 2칸**을 차지해요. 남은 1칸이 장바구니예요."
        : "아직 꺼져 있어요. 나눌 칸이 없어서 카드 영역이 **전체 폭**을 써요.",
    },
  ];

  const summary =
    width === 375
      ? "한 줄로 쌓여요. 카드 아래에 장바구니가 와요."
      : width === 768
        ? "카드 칸은 2열, 장바구니는 아래에 전체 폭으로 놓여요."
        : "왼쪽 2칸에 카드, 오른쪽 1칸에 장바구니가 놓여요.";

  return (
    <div data-figure className="not-prose panel my-6 min-w-0 p-4 sm:p-5">
      <div className="text-label font-bold">화면 폭에 따라 바뀌는 카페 화면</div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="화면 폭 고르기">
        <span className={`mr-1 text-label ${MUTED}`}>화면 폭</span>
        {WIDTHS.map((w) => (
          <button
            key={w.px}
            type="button"
            onClick={() => setWidth(w.px)}
            aria-pressed={width === w.px}
            className={`tap-feedback min-h-11 px-3 text-label font-semibold ${width === w.px ? "btn-action" : "btn"}`}
          >
            {w.label}
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5" role="group" aria-label="카드 수 고르기">
        <span className={`mr-1 text-label ${MUTED}`}>메뉴 카드</span>
        {([1, 3] as const).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setCount(n)}
            aria-pressed={count === n}
            className={`tap-feedback min-h-11 px-4 text-label font-semibold ${count === n ? "btn-action" : "btn"}`}
          >
            {n}장
          </button>
        ))}
      </div>

      <div className="mt-3 rounded-md border border-line bg-surface-2 p-2 sm:p-3 dark:border-line-dark dark:bg-surface-2-dark">
        <div
          role="img"
          aria-label={`폭 ${width}px 화면의 카페 앱. ${summary}`}
          data-cafe-screen
          className="mx-auto w-full overflow-hidden rounded-sm border border-line dark:border-line-dark"
          style={{ maxWidth: width, containerType: "inline-size" }}
        >
          <div aria-hidden="true" style={{ background: C.stone100, color: C.stone800, lineHeight: 1 }}>
            <div style={{ background: C.stone900, color: C.white, padding: `${u(20)} ${u(24)}` }}>
              <div
                style={{
                  fontSize: u(14),
                  lineHeight: u(20),
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  color: C.amber300,
                  whiteSpace: "nowrap",
                }}
              >
                MY CAFE
              </div>
              <div style={{ fontSize: u(24), lineHeight: u(32), fontWeight: 700, whiteSpace: "nowrap" }}>오늘의 메뉴</div>
            </div>

            <div
              data-cafe-main
              style={{
                display: "grid",
                gridTemplateColumns: lg ? "repeat(3, minmax(0, 1fr))" : "minmax(0, 1fr)",
                gap: u(24),
                padding: u(24),
              }}
            >
              <div style={{ gridColumn: lg ? "span 2 / span 2" : undefined, minWidth: 0 }}>
                <div
                  data-cafe-section
                  style={{
                    display: "grid",
                    gridTemplateColumns: sm ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)",
                    gap: u(16),
                  }}
                >
                  {cards.map((menu, i) => (
                    <div
                      key={i}
                      data-cafe-card
                      style={{
                        minWidth: 0,
                        background: C.white,
                        borderRadius: u(16),
                        padding: u(16),
                        boxShadow: shadow,
                      }}
                    >
                      <div
                        style={{
                          height: u(128),
                          borderRadius: u(12),
                          background: C.amber100,
                          color: C.amber700,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Coffee style={{ width: u(40), height: u(40) }} strokeWidth={1.5} />
                      </div>
                      <div
                        style={{
                          marginTop: u(12),
                          fontSize: u(18),
                          lineHeight: u(28),
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                        }}
                      >
                        {menu.name}
                      </div>
                      <div
                        style={{
                          fontSize: u(16),
                          lineHeight: u(24),
                          color: C.stone500,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                        }}
                      >
                        {menu.price}
                      </div>
                      <div
                        style={{
                          marginTop: u(12),
                          height: u(48),
                          borderRadius: u(12),
                          background: C.stone900,
                          color: C.white,
                          fontSize: u(16),
                          fontWeight: 600,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          whiteSpace: "nowrap",
                        }}
                      >
                        담기
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div
                data-cafe-aside
                style={{
                  minWidth: 0,
                  alignSelf: "start",
                  background: C.white,
                  borderRadius: u(16),
                  padding: u(20),
                  boxShadow: shadow,
                }}
              >
                <div style={{ fontSize: u(18), lineHeight: u(28), fontWeight: 700, whiteSpace: "nowrap" }}>장바구니</div>
                <div
                  style={{
                    marginTop: u(8),
                    fontSize: u(14),
                    lineHeight: u(20),
                    color: C.stone500,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                  }}
                >
                  메뉴를 담아 보세요.
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className={`mt-2 text-center text-label leading-snug ${MUTED}`} aria-live="polite">
          <span className="font-mono font-semibold">{width}px</span> 화면을 줄여서 그린 모습이에요. {summary}
        </p>
      </div>

      <p className="mt-3 text-label font-bold">지금 켜진 클래스</p>
      <ul className="mt-1.5 flex flex-col gap-1.5">
        {rows.map((row) => (
          <li
            key={row.cls}
            data-on={row.on}
            className={`min-w-0 rounded-md border px-3 py-2 ${
              row.on
                ? "border-ok bg-ok/8 dark:border-ok-dark dark:bg-ok-dark/12"
                : "border-line bg-surface-2/50 dark:border-line-dark dark:bg-surface-2-dark/50"
            }`}
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <code className={`font-mono text-label font-semibold ${row.on ? "" : "opacity-55"}`}>{row.cls}</code>
              <span
                className={`rounded-sm px-2 py-0.5 text-label font-semibold ${
                  row.on
                    ? "bg-ok text-surface dark:bg-ok-dark dark:text-background-dark"
                    : `bg-surface dark:bg-surface-dark ${MUTED}`
                }`}
              >
                {row.on ? "켜짐" : "꺼짐"}
              </span>
              <span className={`text-label ${MUTED}`}>폭 {row.need}일 때 켜져요</span>
            </div>
            <p className={`mt-1 text-label leading-relaxed ${row.on ? "" : MUTED}`}>{rich(row.text)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
