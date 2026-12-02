"use client";

// "HTTP 뜯어보기" 시뮬레이터 공용 부품. 편마다 시뮬레이터를 새로 만들되 틀, 메시지 글자 칸,
// 단계 넘기기 버튼은 여기서 같이 써서 6편이 한 벌처럼 보이게 한다.

import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { STAGE_TONE, type Stage } from "@/components/http/http-tones";

export const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

// 시뮬레이터 바깥 틀. 본문 글꼴 규칙(prose)을 끊고, 수업 레슨 그림(Figure)과 같은 판 모양이다.
export function SimPanel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div data-figure className="not-prose panel my-6 flex min-w-0 flex-col gap-4 p-4 sm:p-5">
      <p className={`text-label font-bold ${MUTED}`}>{label}</p>
      {children}
    </div>
  );
}

// 오가는 글자 그대로(HTTP 메시지, DNS 답 등). 긴 줄은 이 칸 안에서만 가로로 밀린다.
// stage를 주면 방향과 상관없이 그 단계 색으로 칠한다(재생기처럼 단계 색이 이미 정해진 곳).
export function MessageText({
  title,
  dir,
  stage,
  children,
}: {
  title: string;
  dir?: "out" | "in";
  stage?: Stage;
  children: string;
}) {
  const tone = stage
    ? STAGE_TONE[stage].left
    : dir === "out"
      ? "border-l-accent dark:border-l-accent-dark"
      : dir === "in"
        ? "border-l-action dark:border-l-action-dark"
        : "border-l-line dark:border-l-line-dark";
  const titleTone = stage
    ? STAGE_TONE[stage].text
    : dir === "out"
      ? "text-accent dark:text-accent-dark"
      : dir === "in"
        ? "text-action dark:text-action-dark"
        : "";
  return (
    <div className={`min-w-0 border border-l-4 border-line bg-surface dark:border-line-dark dark:bg-surface-dark ${tone}`}>
      <p className={`flex items-center gap-1.5 px-3 pt-2 text-label font-semibold ${titleTone}`}>
        {dir === "out" ? <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
        {dir === "in" ? <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
        {title}
      </p>
      <pre className="m-0 overflow-x-auto bg-transparent px-3 pt-1 pb-2.5 font-mono text-label leading-relaxed whitespace-pre">
        {children}
      </pre>
    </div>
  );
}

// 단계 넘기기: 이전, 다음(끝이면 처음부터), "2 / 5 단계". lead를 주면 왼쪽의 "2 / 5 단계"
// 자리에 그 단추(예: 재생)를 놓는다.
export function StepNav({
  i,
  count,
  onChange,
  unit = "단계",
  lead,
}: {
  i: number;
  count: number;
  onChange: (next: number) => void;
  unit?: string;
  lead?: ReactNode;
}) {
  const atEnd = i === count - 1;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {lead ?? (
        <span className={`text-label tabular-nums ${MUTED}`}>
          {i + 1} / {count} {unit}
        </span>
      )}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, i - 1))}
          disabled={i === 0}
          className="btn tap-feedback min-h-11 text-label disabled:cursor-not-allowed disabled:opacity-50"
        >
          이전
        </button>
        {atEnd ? (
          <button type="button" onClick={() => onChange(0)} className="btn tap-feedback min-h-11 text-label">
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            처음부터
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onChange(Math.min(count - 1, i + 1))}
            className="btn-action tap-feedback min-h-11 text-label"
          >
            다음
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

// 둘 이상 중 하나 고르기(토글 단추 줄). 단추는 44px 높이.
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; text: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`tap-feedback min-h-11 px-3 text-label font-semibold ${value === o.value ? "btn-action" : "btn"}`}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
}
