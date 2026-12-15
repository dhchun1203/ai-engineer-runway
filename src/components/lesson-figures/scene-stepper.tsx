"use client";

// 수업 레슨 "뜯어보기" 방식 1절의 틀: 장면 여러 개를 탭, 이전, 재생, 다음으로 넘겨 본다.
// 장면마다 단계별 설명 글(captions)이 있고, 장면 그림은 render(step)이 그린다.
// 장면 안 요소는 아래 Reveal, Swap, Mark로 "몇 번째 단계부터 보인다"를 적는다.
//   show 문법: "2"는 2단계만, "2-"는 2단계부터 끝까지, "0-3"은 0~3단계, "1,4-"처럼 쉼표로 여러 구간.
//   단계 번호는 0부터 센다(captions의 순서와 같다).
// 재생은 한 단계씩 자동으로 넘기고 마지막에서 멈춘다. 다른 버튼을 누르면 멈춘다.
// 움직임 줄이기 설정(prefers-reduced-motion)이면 재생은 단계를 넘기되 전환 애니메이션은 없다.

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const STEP_MS = 2800;

export type Scene = {
  title: string;
  captions: string[];
  render: (step: number) => ReactNode;
};

// 지금 단계. 장면 밖에서 Reveal 등을 쓰면 -1이라 아무것도 켜지지 않는다.
const StepContext = createContext(-1);

export function useSceneStep() {
  return useContext(StepContext);
}

export function inStepRange(spec: string, n: number) {
  return spec.split(",").some((part) => {
    const m = part.trim().match(/^(\d+)(-)?(\d+)?$/);
    if (!m) return false;
    const a = Number(m[1]);
    if (!m[2]) return n === a;
    return n >= a && (m[3] === undefined || n <= Number(m[3]));
  });
}

// 자리는 지키고 흐리게 있다가 나타난다(아티팩트의 .rv).
export function Reveal({
  show,
  children,
  inline = false,
  className = "",
}: {
  show: string;
  children: ReactNode;
  inline?: boolean;
  className?: string;
}) {
  const on = inStepRange(show, useSceneStep());
  const Tag = inline ? "span" : "div";
  return (
    <Tag
      data-on={on}
      aria-hidden={on ? undefined : true}
      className={`transition-[opacity,translate] duration-450 motion-reduce:transition-none ${
        on ? "opacity-100" : "pointer-events-none translate-y-2 opacity-0"
      } ${className}`}
    >
      {children}
    </Tag>
  );
}

// 켜진 단계에만 있다(아티팩트의 .sw). 나타날 때 살짝 떠오른다.
export function Swap({
  show,
  children,
  inline = false,
  className = "",
}: {
  show: string;
  children: ReactNode;
  inline?: boolean;
  className?: string;
}) {
  const on = inStepRange(show, useSceneStep());
  if (!on) return null;
  const Tag = inline ? "span" : "div";
  return (
    <Tag
      className={`transition-[opacity,translate] duration-450 starting:translate-y-1.5 starting:opacity-0 motion-reduce:transition-none ${
        inline ? "inline" : "block"
      } ${className}`}
    >
      {children}
    </Tag>
  );
}

// 지금 보고 있는 곳을 노란 바탕으로 칠한다(아티팩트의 .hl).
// 글자가 붙어 있는 곳(주소)은 고리 대신 바탕과 밑줄로 칠해 옆 글자를 덮지 않는다.
const MARK_TIGHT = "bg-warn/25 text-foreground shadow-[inset_0_-2px_0] shadow-warn dark:bg-warn-dark/25 dark:text-foreground-dark dark:shadow-warn-dark";
export const MARK_ON = "bg-warn/25 text-foreground ring-2 ring-warn dark:bg-warn-dark/25 dark:text-foreground-dark dark:ring-warn-dark";

// tight: 주소처럼 글자가 붙어 있어야 하는 곳에서는 옆 여백 없이 칠한다.
export function Mark({
  on,
  children,
  tight = false,
  className = "",
}: {
  on: string;
  children: ReactNode;
  tight?: boolean;
  className?: string;
}) {
  const lit = inStepRange(on, useSceneStep());
  return (
    <span
      data-mark={lit}
      className={`transition-[background-color,box-shadow] duration-350 motion-reduce:transition-none ${
        tight ? "" : "rounded-sm px-0.5"
      } ${lit ? (tight ? MARK_TIGHT : MARK_ON) : ""} ${className}`}
    >
      {children}
    </span>
  );
}

export function SceneStepper({ scenes, label = "장면 고르기" }: { scenes: Scene[]; label?: string }) {
  const [pos, setPos] = useState({ si: 0, st: 0 });
  const [playing, setPlaying] = useState(false);
  const { si, st } = pos;
  const scene = scenes[si];
  const last = scenes.length - 1;
  const atEnd = si === last && st === scenes[last].captions.length - 1;
  const atStart = si === 0 && st === 0;

  const forward = useCallback(
    (p: { si: number; st: number }) => {
      if (p.st < scenes[p.si].captions.length - 1) return { si: p.si, st: p.st + 1 };
      if (p.si < scenes.length - 1) return { si: p.si + 1, st: 0 };
      return p;
    },
    [scenes],
  );

  const backward = (p: { si: number; st: number }) => {
    if (p.st > 0) return { si: p.si, st: p.st - 1 };
    if (p.si > 0) return { si: p.si - 1, st: scenes[p.si - 1].captions.length - 1 };
    return p;
  };

  // 재생 중이면 한 단계씩 넘긴다. 끝에 닿으면 running이 꺼져 저절로 멈춘다.
  const running = playing && !atEnd;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setPos((p) => forward(p)), STEP_MS);
    return () => window.clearTimeout(t);
  }, [running, pos, forward]);

  const stopThen = (next: { si: number; st: number }) => {
    setPlaying(false);
    setPos(next);
  };

  const togglePlay = () => {
    if (running) {
      setPlaying(false);
      return;
    }
    if (atEnd) setPos({ si: 0, st: 0 });
    setPlaying(true);
  };

  return (
    <div
      data-figure
      data-scene-stepper
      className="not-prose panel @container my-6 flex min-w-0 flex-col gap-3 p-3 sm:p-4"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          stopThen(forward(pos));
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          stopThen(backward(pos));
        }
      }}
    >
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {scenes.map((s, i) => (
          <button
            key={s.title}
            type="button"
            aria-pressed={i === si}
            onClick={() => stopThen({ si: i, st: 0 })}
            className={`tap-feedback min-h-11 px-3 text-label font-semibold ${i === si ? "btn-action" : "btn"}`}
          >
            {i + 1}. {s.title}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => stopThen(backward(pos))}
          disabled={atStart}
          aria-label="이전 단계"
          className="btn tap-feedback min-h-11 px-3 text-label font-semibold disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          이전
        </button>
        <button
          type="button"
          onClick={togglePlay}
          aria-pressed={running}
          className="btn-action tap-feedback min-h-11 min-w-24 px-3 text-label font-semibold"
        >
          {running ? (
            <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {running ? "멈춤" : "재생"}
        </button>
        <button
          type="button"
          onClick={() => stopThen(forward(pos))}
          disabled={atEnd}
          aria-label="다음 단계"
          className="btn tap-feedback min-h-11 px-3 text-label font-semibold disabled:opacity-40"
        >
          다음
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-1" aria-hidden="true">
          {scene.captions.map((_, i) => (
            <i
              key={i}
              className={`block h-1.5 w-5 rounded-full transition-colors duration-300 motion-reduce:transition-none ${
                i <= st ? "bg-accent dark:bg-accent-dark" : "bg-line dark:bg-line-dark"
              }`}
            />
          ))}
        </div>
        <span data-scene-count className={`w-full font-mono text-[0.8rem] @lg:ml-auto @lg:w-auto ${MUTED}`}>
          장면 {si + 1} / {scenes.length}, 단계 {st + 1} / {scene.captions.length}
        </span>
      </div>

      <p
        aria-live="polite"
        className="min-h-[5.4em] border-l-4 border-warn bg-surface-2/60 px-3 py-2.5 text-body leading-relaxed dark:border-warn-dark dark:bg-surface-2-dark/60 [&_code]:bg-surface dark:[&_code]:bg-surface-dark"
      >
        {rich(scene.captions[st])}
      </p>

      <StepContext.Provider value={st}>
        <div key={si} data-scene={si} className="min-w-0">
          {scene.render(st)}
        </div>
      </StepContext.Provider>
    </div>
  );
}
