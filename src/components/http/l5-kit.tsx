"use client";

// HTTP 뜯어보기 5, 6편 시뮬레이터가 같이 쓰는 작은 부품.
// (공용 http-kit은 다른 편과 같이 쓰는 파일이라 고치지 않고, 5, 6편에만 필요한 것은 여기 둔다.)
// - Msg: 요청, 응답 원문 한 통. http-kit의 MessageText와 같은 모양에, 짚을 헤더 줄을 굵게 칠하고
//   상태 코드 배지를 붙일 수 있다.
// - ServerLog: uvicorn이 찍는 줄을 그대로 보여 주는 서버 로그 칸.
// - StatusBadge: 상태 코드 첫 자리로 색을 정한 배지.
// - Missions: "해 볼 것" 목록. 해낸 줄에 체크가 켜진다.

import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Terminal } from "lucide-react";
import { MUTED } from "@/components/http/http-kit";

export type Tint = "blue" | "rust" | "ok" | "amber" | "red" | "ink";

export const TINT: Record<Tint, { text: string; left: string; border: string; solid: string; soft: string }> = {
  blue: {
    text: "text-accent dark:text-accent-dark",
    left: "border-l-accent dark:border-l-accent-dark",
    border: "border-accent dark:border-accent-dark",
    solid: "bg-accent dark:bg-accent-dark",
    soft: "bg-accent/8 dark:bg-accent-dark/12",
  },
  rust: {
    text: "text-action dark:text-action-dark",
    left: "border-l-action dark:border-l-action-dark",
    border: "border-action dark:border-action-dark",
    solid: "bg-action dark:bg-action-dark",
    soft: "bg-action/8 dark:bg-action-dark/12",
  },
  ok: {
    text: "text-ok dark:text-ok-dark",
    left: "border-l-ok dark:border-l-ok-dark",
    border: "border-ok dark:border-ok-dark",
    solid: "bg-ok dark:bg-ok-dark",
    soft: "bg-ok/8 dark:bg-ok-dark/12",
  },
  amber: {
    text: "text-warn dark:text-warn-dark",
    left: "border-l-warn dark:border-l-warn-dark",
    border: "border-warn dark:border-warn-dark",
    solid: "bg-warn dark:bg-warn-dark",
    soft: "bg-warn/10 dark:bg-warn-dark/15",
  },
  red: {
    text: "text-destructive dark:text-destructive-dark",
    left: "border-l-destructive dark:border-l-destructive-dark",
    border: "border-destructive dark:border-destructive-dark",
    solid: "bg-destructive dark:bg-destructive-dark",
    soft: "bg-destructive/8 dark:bg-destructive-dark/12",
  },
  ink: {
    text: "text-foreground dark:text-foreground-dark",
    left: "border-l-foreground dark:border-l-foreground-dark",
    border: "border-foreground dark:border-foreground-dark",
    solid: "bg-foreground dark:bg-foreground-dark",
    soft: "bg-surface-2 dark:bg-surface-2-dark",
  },
};

// 꽉 찬 색 면 위의 글자색(라이트는 흰 패널색, 다크는 먹색 지면색).
export const ON_SOLID = "text-surface dark:text-background-dark";

// 2xx 초록, 3xx 파랑, 4xx 빨강, 5xx 빨강.
export function statusTint(status: number): Tint {
  if (status < 300) return "ok";
  if (status < 400) return "blue";
  return "red";
}

export function StatusBadge({ status, text }: { status: number; text?: string }) {
  return (
    <span className={`rounded-sm px-1.5 py-0.5 font-mono text-label font-bold whitespace-nowrap ${ON_SOLID} ${TINT[statusTint(status)].solid}`}>
      {text ?? status}
    </span>
  );
}

// 요청(out) 또는 응답(in) 원문 한 통. mark에 준 글자로 시작하는 줄(대소문자 무시)은 굵게 칠한다.
// 긴 줄은 이 칸 안에서만 가로로 밀린다.
export function Msg({
  title,
  dir,
  text,
  mark = [],
  markTint,
  status,
  aside,
}: {
  title: string;
  dir: "out" | "in";
  text: string;
  mark?: string[];
  markTint?: Tint;
  status?: number;
  aside?: ReactNode;
}) {
  const tint: Tint = dir === "out" ? "blue" : "rust";
  const hi = TINT[markTint ?? tint];
  const lines = text.split("\n");
  const marked = (l: string) => mark.some((m) => l.toLowerCase().startsWith(m.toLowerCase()));
  return (
    <div className={`flex min-w-0 flex-col border border-l-4 border-line bg-surface dark:border-line-dark dark:bg-surface-dark ${TINT[tint].left}`}>
      <p className={`flex flex-wrap items-center gap-x-1.5 gap-y-1 px-3 pt-2 text-label font-semibold ${TINT[tint].text}`}>
        {dir === "out" ? <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /> : <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />}
        <span>{title}</span>
        {status ? <StatusBadge status={status} /> : null}
        {aside ? <span className={`ml-auto font-normal ${MUTED}`}>{aside}</span> : null}
      </p>
      <pre className="m-0 overflow-x-auto bg-transparent px-3 pt-1 pb-2.5 font-mono text-label leading-relaxed whitespace-pre">
        {lines.map((l, i) => (
          <span key={i}>
            {i > 0 ? "\n" : null}
            {marked(l) ? <strong className={`${hi.text} ${hi.soft}`}>{l}</strong> : l}
          </span>
        ))}
      </pre>
    </div>
  );
}

// 요청이 나가지 않았을 때 Msg 자리에 놓는 빈 칸.
export function NoMsg({ children }: { children: ReactNode }) {
  return (
    <div className={`flex min-h-24 min-w-0 items-center justify-center border-2 border-dashed border-line px-3 py-3 text-center text-label leading-relaxed break-keep dark:border-line-dark ${MUTED}`}>
      <span>{children}</span>
    </div>
  );
}

// 서버 로그. 줄은 uvicorn이 찍은 모양 그대로다. fresh 번째부터의 줄은 방금 찍힌 줄이라 굵게 보인다.
export function ServerLog({ lines, fresh, empty, title = "서버 로그" }: { lines: string[]; fresh?: number; empty: string; title?: string }) {
  return (
    <div className="flex min-w-0 flex-col border border-line bg-surface-2 dark:border-line-dark dark:bg-surface-2-dark">
      <p className={`flex items-center gap-1.5 px-3 pt-2 text-label font-semibold ${MUTED}`}>
        <Terminal className="h-4 w-4 shrink-0" aria-hidden="true" />
        {title}
        <span className="ml-auto font-mono font-normal tabular-nums">{lines.length}줄</span>
      </p>
      {lines.length === 0 ? (
        <p className={`px-3 pt-1 pb-2.5 text-label leading-relaxed break-keep ${MUTED}`}>{empty}</p>
      ) : (
        <pre className="m-0 max-h-40 overflow-auto bg-transparent px-3 pt-1 pb-2.5 font-mono text-label leading-relaxed whitespace-pre">
          {lines.map((l, i) => (
            <span key={i} className={fresh !== undefined && i >= fresh ? "font-bold" : MUTED}>
              {i > 0 ? "\n" : null}
              {l}
            </span>
          ))}
        </pre>
      )}
    </div>
  );
}

// uvicorn 로그 한 줄.
export function logLine(port: number, requestLine: string, status: string) {
  return `INFO:     127.0.0.1:${port} - "${requestLine} HTTP/1.1" ${status}`;
}

// "해 볼 것" 목록.
export function Missions({ items, done }: { items: { key: string; text: ReactNode }[]; done: ReadonlySet<string> }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className={`text-label font-bold ${MUTED}`}>
        해 볼 것 {items.filter((m) => done.has(m.key)).length} / {items.length}
      </p>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
        {items.map((m) => {
          const ok = done.has(m.key);
          return (
            <li key={m.key} className={`flex min-w-0 items-start gap-2 text-label leading-snug break-keep ${ok ? "" : MUTED}`}>
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                  ok ? `${TINT.ok.border} ${TINT.ok.solid} ${ON_SOLID}` : "border-line dark:border-line-dark"
                }`}
                aria-hidden="true"
              >
                {ok ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
              </span>
              <span className="min-w-0">
                {m.text}
                <span data-scroll-ok className="sr-only">
                  {ok ? " (해냄)" : " (아직)"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// 본문 안의 짧은 코드 칩(시뮬레이터 설명 글에서 쓴다).
export function C({ children }: { children: ReactNode }) {
  return <code className="rounded-sm bg-surface-2 px-1 font-mono text-[0.92em] dark:bg-surface-2-dark">{children}</code>;
}
