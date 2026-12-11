"use client";

// 35회차(Tailwind CSS 개념과 간단한 사용법) 5절: 화면 폭에 따라 카페 앱 레이아웃이 바뀌는 모습.
// 앱의 두 줄: 바깥 main은 `grid gap-6 p-6 lg:grid-cols-3`(메뉴 영역 `lg:col-span-2`, 장바구니 1칸),
// 메뉴 카드 목록은 `grid gap-4 sm:grid-cols-2`.
// 실측(맥 크롬, Tailwind 4.3.5, Vite 8.4):
//   375, 639: 바깥 1칸, 카드 1열 / 640: 카드 2열(288px 288px) / 768: 카드 2열(352px 352px)
//   1023: 바깥 1칸, 카드 2열 / 1024: 바깥 3칸(메뉴 2칸 + 장바구니 1칸), 카드 2열(313px 313px)
// 카드 칸 너비는 실측한 폭(640, 768, 1024)에서만 보여 준다.

import { useState } from "react";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

const MIN = 320;
const MAX = 1280;
const PRESETS = [375, 640, 768, 1024, 1280];
const MEASURED: Record<number, string> = {
  640: "288px 288px",
  768: "352px 352px",
  1024: "313px 313px",
};
const MENUS = [
  { name: "아이스아메리카노", price: 5000 },
  { name: "카페모카", price: 4000 },
  { name: "자몽티", price: 3000 },
];

type Prefix = { id: string; label: string; min: number | null; rule: string; classes: string[]; unused?: boolean };
const PREFIXES: Prefix[] = [
  { id: "base", label: "접두사 없음", min: null, rule: "늘 켜짐", classes: ["grid", "gap-6", "p-6", "gap-4"] },
  { id: "sm", label: "sm:", min: 640, rule: "@media (width>=40rem)", classes: ["sm:grid-cols-2"] },
  { id: "md", label: "md:", min: 768, rule: "@media (width>=48rem)", classes: [], unused: true },
  { id: "lg", label: "lg:", min: 1024, rule: "@media (width>=64rem)", classes: ["lg:grid-cols-3", "lg:col-span-2"] },
];

const isOn = (p: Prefix, w: number) => p.min === null || w >= p.min;
const pct = (w: number) => ((w - MIN) / (MAX - MIN)) * 100;

// 클래스 칩: 켜진 접두사면 진하게, 꺼진 접두사면 흐리게 줄을 긋는다.
function Cls({ name, on }: { name: string; on: boolean }) {
  return (
    <span
      data-cls={name}
      data-on={on}
      className={`border px-1.5 py-px font-mono text-label ${
        on
          ? "border-action bg-action/10 font-semibold dark:border-action-dark dark:bg-action-dark/15"
          : `border-dashed border-line line-through dark:border-line-dark ${MUTED}`
      }`}
    >
      {name}
    </span>
  );
}

export function BreakpointSlider() {
  const [w, setW] = useState(375);
  const sm = w >= 640;
  const lg = w >= 1024;
  const measured = MEASURED[w];
  const Icon = w >= 1024 ? Monitor : w >= 640 ? Tablet : Smartphone;

  return (
    <div data-figure className="not-prose panel @container my-6 min-w-0 p-4 sm:p-5">
      <div className="text-label font-bold">화면 폭에 따라 바뀌는 카페 앱</div>

      {/* 폭 고르기 */}
      <label className="mt-2 flex flex-col gap-1">
        <span className="flex items-center gap-2 text-label font-semibold">
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          화면 폭
          <span data-width className="font-mono tabular-nums">
            {w}px
          </span>
        </span>
        <input
          type="range"
          min={MIN}
          max={MAX}
          step={1}
          value={w}
          onChange={(e) => setW(Number(e.target.value))}
          className="h-11 w-full cursor-pointer touch-manipulation accent-action dark:accent-action-dark"
          aria-label="화면 폭"
        />
      </label>

      {/* 중단점 눈금 */}
      <div className="relative mx-1 h-6" aria-hidden="true">
        <div className="absolute inset-x-0 top-1 h-1 bg-line dark:bg-line-dark" />
        <div className="absolute top-1 left-0 h-1 bg-action dark:bg-action-dark" style={{ width: `${pct(w)}%` }} />
        {[640, 768, 1024].map((b) => (
          <div key={b} className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${pct(b)}%` }}>
            <span className="h-3 w-0.5 bg-foreground dark:bg-foreground-dark" />
            <span className="font-mono text-[0.75rem] leading-none">{b}</span>
          </div>
        ))}
      </div>

      <div className="mt-1 flex flex-wrap gap-1.5" role="group" aria-label="폭 바로 고르기">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            data-preset={p}
            aria-pressed={w === p}
            onClick={() => setW(p)}
            className={`tap-feedback min-h-11 min-w-14 justify-center px-3 font-mono text-label font-semibold ${w === p ? "btn-action" : "btn"}`}
          >
            {p}
          </button>
        ))}
      </div>

      {/* 접두사 표 */}
      <div className="mt-3 border border-line dark:border-line-dark">
        <p className="border-b border-line bg-surface-2/40 px-3 py-1.5 text-label font-bold dark:border-line-dark dark:bg-surface-2-dark/40">
          중단점(breakpoint)과 미디어 쿼리(media query)
        </p>
        {PREFIXES.map((p) => {
          const on = isOn(p, w);
          return (
            <div
              key={p.id}
              data-prefix={p.id}
              data-on={on}
              className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-line px-3 py-1.5 last:border-b-0 dark:border-line-dark"
            >
              <span
                className={`min-w-[3.25rem] rounded-sm px-1.5 py-px text-center text-[0.8rem] font-semibold ${
                  on
                    ? "bg-ok text-surface dark:bg-ok-dark dark:text-background-dark"
                    : "border border-line dark:border-line-dark " + MUTED
                }`}
              >
                {on ? "켜짐" : "꺼짐"}
              </span>
              <span className={`min-w-[5.5rem] text-label font-bold ${p.min === null ? "" : "font-mono"}`}>{p.label}</span>
              <span className={`min-w-0 text-label ${MUTED}`}>
                {p.min === null ? "늘 켜짐" : `${p.min}px 이상 `}
                {p.min === null ? null : <span className="font-mono [overflow-wrap:anywhere]">{p.rule}</span>}
              </span>
              <span className="flex flex-wrap gap-1">
                {p.unused ? (
                  <span className={`text-label ${MUTED}`}>이 앱에서는 안 써요</span>
                ) : (
                  p.classes.map((c) => <Cls key={c} name={c} on={on} />)
                )}
              </span>
            </div>
          );
        })}
      </div>

      {/* 앱 모형 */}
      <div className="mt-3 border-2 border-foreground bg-background p-2 dark:border-foreground-dark dark:bg-background-dark">
        <div className="mb-1.5 flex flex-wrap items-center gap-1">
          <span className="font-mono text-label font-bold">{"<main>"}</span>
          {["grid", "gap-6", "p-6"].map((c) => (
            <Cls key={c} name={c} on />
          ))}
          <Cls name="lg:grid-cols-3" on={lg} />
        </div>
        <div data-outer={lg ? 3 : 1} className={`grid gap-2 ${lg ? "grid-cols-3" : "grid-cols-1"}`}>
          <div className={`min-w-0 border border-line bg-surface p-1.5 dark:border-line-dark dark:bg-surface-dark ${lg ? "col-span-2" : ""}`}>
            <div className="mb-1 flex flex-wrap items-center gap-1">
              <span className="text-label font-bold">메뉴</span>
              <Cls name="lg:col-span-2" on={lg} />
            </div>
            <div className="mb-1 flex flex-wrap gap-1">
              {["grid", "gap-4"].map((c) => (
                <Cls key={c} name={c} on />
              ))}
              <Cls name="sm:grid-cols-2" on={sm} />
            </div>
            <div data-cards={sm ? 2 : 1} className={`grid gap-1.5 ${sm ? "grid-cols-2" : "grid-cols-1"}`}>
              {MENUS.map((m) => (
                <div key={m.name} className="min-w-0 border border-line bg-surface-2/50 px-1.5 py-1 dark:border-line-dark dark:bg-surface-2-dark/50">
                  <p className="text-[0.8rem] font-bold leading-tight">{m.name}</p>
                  <p className={`text-[0.75rem] tabular-nums ${MUTED}`}>{m.price.toLocaleString()}원</p>
                </div>
              ))}
            </div>
          </div>
          <div className="min-w-0 border border-line bg-surface p-1.5 dark:border-line-dark dark:bg-surface-dark">
            <p className="text-label font-bold">장바구니</p>
            <p className={`text-[0.8rem] leading-tight ${MUTED}`}>장바구니가 비어있습니다.</p>
          </div>
        </div>
      </div>

      <div className="mt-2 border border-line bg-surface-2/40 px-3 py-2 dark:border-line-dark dark:bg-surface-2-dark/40" aria-live="polite">
        <p data-result className="text-label font-bold">
          바깥 {lg ? "3칸(메뉴 2칸 + 장바구니 1칸)" : "1칸"}, 카드 {sm ? "2열" : "1열"}
        </p>
        <p className={`text-label leading-snug ${MUTED}`}>
          {measured
            ? rich(`크롬 실측 카드 칸 너비: \`${measured}\``)
            : rich("카드 칸 너비는 `640`, `768`, `1024` 버튼에서 크롬 실측값을 보여 줘요.")}
        </p>
      </div>

      <p className={`mt-3 text-label leading-snug ${MUTED}`}>
        {rich(
          "모바일 우선(mobile-first): 접두사 없는 클래스로 가장 좁은 화면을 먼저 만들고, `sm:`, `lg:`는 그 폭 이상에서만 맞는 미디어 쿼리(media query)로 덧씌워요. `639`에서 `640`, `1023`에서 `1024`로 넘어가는 순간을 슬라이더로 확인해 봐요.",
        )}
      </p>
      <p className="mt-2.5 border-t border-line pt-2.5 text-center text-body font-bold dark:border-line-dark">
        접두사 없는 클래스가 가장 작은 화면의 모습이고, sm, lg는 그 폭 이상에서 덮어쓴다
      </p>
    </div>
  );
}
