"use client";

// 30회차(JavaScript 비동기): 코드를 한 단계씩 넘기며 "실행 중", "맡겨 둔 일(Web API)", "대기 줄" 세 칸과
// 콘솔이 어떻게 바뀌는지 본다. 진짜로 실행하는 것이 아니라 미리 적어 둔 단계를 재생한다(네트워크를 쓰지 않는다).
// 콘솔에 쌓이는 글자와 순서는 Node.js 26으로 같은 코드를 직접 돌려 확인한 것과 같다.
// 대기 줄은 하나로 그렸다(실제로는 Promise용 줄과 타이머용 줄이 따로 있지만, 이 예제들의 순서는 같다).

import { useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

type PromiseState = "pending" | "fulfilled" | "rejected";
type Step = {
  // 지금 강조할 코드 줄(0부터)
  lines: number[];
  // 실행 중 칸. null이면 비어 있음
  running: string | null;
  // await에서 멈춰 자리를 비킨 함수
  paused?: string;
  api: string[];
  queue: string[];
  // 이 단계에서 콘솔에 새로 찍히는 줄
  out?: string[];
  note: string;
  state?: PromiseState;
  // 건너뛴 줄(실패면 then, 성공이면 catch)
  skipped?: number[];
};
type Scenario = { code: string[]; steps: Step[]; stateName?: string };

const START: Step = {
  lines: [],
  running: null,
  api: [],
  queue: [],
  note: "**다음 단계**를 눌러 한 줄씩 따라가요. 세 칸과 콘솔이 어떻게 바뀌는지 보세요.",
};

const TIMER: Scenario = {
  code: [`console.log("1. 시작");`, `setTimeout(() => console.log("3. 타이머 (1000ms)"), 1000);`, `console.log("2. 종료");`],
  steps: [
    START,
    {
      lines: [0],
      running: `console.log("1. 시작")`,
      api: [],
      queue: [],
      out: ["1. 시작"],
      note: "첫 줄은 바로 실행돼요. 콘솔에 `1. 시작`이 찍혀요.",
    },
    {
      lines: [1],
      running: "setTimeout(콜백, 1000)",
      api: ["타이머 1000ms (끝나면 콜백)"],
      queue: [],
      note: "`setTimeout`은 타이머를 브라우저에 **맡기기만** 해요. 1초를 기다리지 않고 바로 다음 줄로 가요.",
    },
    {
      lines: [2],
      running: `console.log("2. 종료")`,
      api: ["타이머 1000ms (끝나면 콜백)"],
      queue: [],
      out: ["2. 종료"],
      note: "타이머가 도는 동안 다음 줄이 먼저 실행돼요. 그래서 `2. 종료`가 `3`보다 먼저 찍혀요.",
    },
    {
      lines: [],
      running: null,
      api: ["타이머 1000ms (끝나면 콜백)"],
      queue: [],
      note: "코드는 끝까지 다 달렸어요. 실행 중 칸은 비었고, 타이머만 브라우저에서 돌고 있어요.",
    },
    {
      lines: [],
      running: null,
      api: [],
      queue: [`콜백: console.log("3. 타이머 (1000ms)")`],
      note: "1초가 지났어요. 브라우저는 콜백을 바로 실행하지 않고 **대기 줄**에 세워요.",
    },
    {
      lines: [1],
      running: `콜백: console.log("3. 타이머 (1000ms)")`,
      api: [],
      queue: [],
      out: ["3. 타이머 (1000ms)"],
      note: "실행 중 칸이 비어 있으니 대기 줄의 콜백을 꺼내 실행해요. 지금 코드가 다 끝난 뒤에야 차례가 와요.",
    },
  ],
};

function promiseScenario(ok: boolean): Scenario {
  const call = ok ? `resolve("작업완료")` : `reject("작업실패")`;
  const settled: PromiseState = ok ? "fulfilled" : "rejected";
  const handlerLine = ok ? 5 : 6;
  const skippedLine = ok ? 6 : 5;
  const handler = ok ? "then에 걸어 둔 함수" : "catch에 걸어 둔 함수";
  const timer = `타이머 1000ms (끝나면 ${ok ? "resolve" : "reject"})`;
  return {
    stateName: "success",
    code: [
      `const success = new Promise((resolve, reject) => {`,
      `  setTimeout(() => ${call}, 1000);`,
      `});`,
      `console.log("Promise 생성 :", success);`,
      `success`,
      `  .then((result) => console.log("작업완료 후 처리: ", result))`,
      `  .catch((error) => console.log("작업실패 후 처리: ", error))`,
      `  .finally(() => console.log("비동기 처리 완료"));`,
    ],
    steps: [
      START,
      {
        lines: [0, 1, 2],
        running: "new Promise(함수)",
        api: [timer],
        queue: [],
        state: "pending",
        note: "`new Promise`에 넘긴 함수는 **바로** 실행돼요. 타이머를 맡기고 끝나요. 결과가 아직 없어서 상태는 `pending`(기다리는 중)이에요.",
      },
      {
        lines: [3],
        running: `console.log("Promise 생성 :", success)`,
        api: [timer],
        queue: [],
        out: ["Promise 생성 : Promise { <pending> }"],
        state: "pending",
        note: "지금 찍으면 값이 아니라 `Promise { <pending> }`이 나와요. Promise는 **나중에 올 결과를 담을 상자**예요.",
      },
      {
        lines: [4, 5, 6, 7],
        running: ".then(), .catch(), .finally()로 함수 걸어 두기",
        api: [timer],
        queue: [],
        state: "pending",
        note: "`then`, `catch`, `finally`는 지금 실행되지 않아요. 결과가 나오면 부를 함수를 **걸어 두기만** 해요.",
      },
      {
        lines: [],
        running: null,
        api: [timer],
        queue: [],
        state: "pending",
        note: "코드는 끝까지 다 달렸어요. 타이머가 끝나기를 기다려요.",
      },
      {
        lines: [],
        running: null,
        api: [],
        queue: [`타이머 콜백: ${call}`],
        state: "pending",
        note: "1초가 지나 타이머 콜백이 대기 줄에 섰어요.",
      },
      {
        lines: [1],
        running: call,
        api: [],
        queue: [handler],
        state: settled,
        note: ok
          ? "`resolve`가 불려 상태가 `fulfilled`(성공)로 바뀌어요. `then`에 걸어 둔 함수가 대기 줄에 서요."
          : "`reject`가 불려 상태가 `rejected`(실패)로 바뀌어요. `then`은 건너뛰고 `catch`에 걸어 둔 함수가 대기 줄에 서요.",
        skipped: ok ? [] : [skippedLine],
      },
      {
        lines: [handlerLine],
        running: handler,
        api: [],
        queue: ["finally에 걸어 둔 함수"],
        out: [ok ? "작업완료 후 처리:  작업완료" : "작업실패 후 처리:  작업실패"],
        state: settled,
        note: ok
          ? "성공이라 `then`의 함수가 `resolve`에 넣은 값을 받아 실행돼요. `catch`는 건너뛰어요."
          : "실패라 `catch`의 함수가 `reject`에 넣은 값을 받아 실행돼요. `then`은 실행되지 않았어요.",
        skipped: [skippedLine],
      },
      {
        lines: [7],
        running: "finally에 걸어 둔 함수",
        api: [],
        queue: [],
        out: ["비동기 처리 완료"],
        state: settled,
        note: "`finally`는 성공이든 실패든 마지막에 실행돼요.",
        skipped: [skippedLine],
      },
    ],
  };
}

const AWAIT: Scenario = {
  code: [
    `async function main() {`,
    `  const response = await fetch("https://jsonplaceholder.typicode.com/users/1");`,
    `  console.log(response.status);`,
    `  const user = await response.json();`,
    `  console.log(user.name);`,
    `}`,
    `main();`,
    `console.log("main을 불렀어요");`,
  ],
  steps: [
    START,
    {
      lines: [6],
      running: "main()",
      api: [],
      queue: [],
      note: "함수를 만든 것만으로는 아무 일도 없어요. `main()`을 불러야 안으로 들어가요.",
    },
    {
      lines: [1],
      running: "main(): fetch(주소)",
      api: ["서버 요청: users/1"],
      queue: [],
      note: "`fetch`가 서버 요청을 브라우저에 맡겨요. 응답은 아직 없어요.",
    },
    {
      lines: [7],
      running: `console.log("main을 불렀어요")`,
      paused: "main (2번째 줄의 await)",
      api: ["서버 요청: users/1"],
      queue: [],
      out: ["main을 불렀어요"],
      note: "`await`를 만나면 `main`은 그 자리에서 멈추고 **자리를 비켜요**. 멈추는 것은 `main` 안뿐이라 바깥 코드는 계속 가요.",
    },
    {
      lines: [],
      running: null,
      paused: "main (2번째 줄의 await)",
      api: ["서버 요청: users/1"],
      queue: [],
      note: "바깥 코드는 끝까지 다 달렸어요. `main`은 응답을 기다리며 멈춰 있어요.",
    },
    {
      lines: [],
      running: null,
      paused: "main (2번째 줄의 await)",
      api: [],
      queue: ["main 이어서 하기 (응답 도착)"],
      note: "응답이 도착했어요. **main을 이어서 하는 일**이 대기 줄에 서요.",
    },
    {
      lines: [1, 2],
      running: "main(): console.log(response.status)",
      api: [],
      queue: [],
      out: ["200"],
      note: "멈췄던 자리에서 이어 가요. `response`에 응답이 담기고, 상태 코드 `200`이 찍혀요.",
    },
    {
      lines: [3],
      running: "main(): response.json()",
      api: ["본문 읽기 (JSON으로 바꾸기)"],
      queue: [],
      note: "본문을 끝까지 읽어 객체로 바꾸는 것도 기다리는 일이에요. 이것도 브라우저에 맡겨요.",
    },
    {
      lines: [],
      running: null,
      paused: "main (4번째 줄의 await)",
      api: ["본문 읽기 (JSON으로 바꾸기)"],
      queue: [],
      note: "두 번째 `await`예요. `main`이 다시 멈추고 자리를 비켜요.",
    },
    {
      lines: [],
      running: null,
      paused: "main (4번째 줄의 await)",
      api: [],
      queue: ["main 이어서 하기 (본문 다 읽음)"],
      note: "본문을 다 읽었어요. `main`을 이어서 하는 일이 다시 대기 줄에 서요.",
    },
    {
      lines: [3, 4],
      running: "main(): console.log(user.name)",
      api: [],
      queue: [],
      out: ["Leanne Graham"],
      note: "`user`에 객체가 담기고 이름이 찍혀요. 코드는 위에서 아래로 읽히지만, `main`은 중간에 두 번 자리를 비켰어요.",
    },
  ],
};

const STATE_CHIP: Record<PromiseState, string> = {
  pending: "bg-warn text-surface dark:bg-warn-dark dark:text-background-dark",
  fulfilled: "bg-ok text-surface dark:bg-ok-dark dark:text-background-dark",
  rejected: "bg-destructive text-surface dark:bg-destructive-dark dark:text-background-dark",
};
const STATE_LABEL: Record<PromiseState, string> = {
  pending: "pending (기다리는 중)",
  fulfilled: "fulfilled (성공)",
  rejected: "rejected (실패)",
};

const LANE = {
  run: {
    title: "실행 중",
    box: "border-action bg-action/8 dark:border-action-dark dark:bg-action-dark/12",
    head: "text-action dark:text-action-dark",
    ring: "ring-action/50 dark:ring-action-dark/60",
  },
  api: {
    title: "맡겨 둔 일 (Web API)",
    box: "border-accent bg-accent/8 dark:border-accent-dark dark:bg-accent-dark/12",
    head: "text-accent dark:text-accent-dark",
    ring: "ring-accent/50 dark:ring-accent-dark/60",
  },
  queue: {
    title: "대기 줄",
    box: "border-warn bg-warn/8 dark:border-warn-dark dark:bg-warn-dark/12",
    head: "text-warn dark:text-warn-dark",
    ring: "ring-warn/50 dark:ring-warn-dark/60",
  },
} as const;

function Lane({ kind, items, changed, extra }: { kind: keyof typeof LANE; items: string[]; changed: boolean; extra?: string }) {
  const lane = LANE[kind];
  return (
    <div className={`min-w-0 rounded-md border px-3 py-2 ${lane.box} ${changed ? `ring-2 ${lane.ring}` : ""}`}>
      <p className={`text-label font-bold ${lane.head}`}>{lane.title}</p>
      <div className="mt-1 flex min-h-11 flex-col justify-center gap-1">
        {items.length === 0 ? (
          <span className={`text-label ${MUTED}`}>비어 있음</span>
        ) : (
          items.map((item) => (
            <span
              key={item}
              className="rounded-sm bg-surface px-2 py-1 font-mono text-label leading-snug break-words dark:bg-surface-dark"
            >
              {item}
            </span>
          ))
        )}
      </div>
      {extra ? <p className={`mt-1 text-label leading-snug ${MUTED}`}>멈춰 있는 함수: {extra}</p> : null}
    </div>
  );
}

function Flow() {
  return (
    <div className={`flex items-center justify-center ${MUTED}`} aria-hidden="true">
      <ArrowDown className="h-4 w-4 md:hidden" />
      <ArrowRight className="hidden h-4 w-4 md:block" />
    </div>
  );
}

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export function AsyncTimeline({ preset = "timer" }: { preset?: "timer" | "promise" | "await" }) {
  const [ok, setOk] = useState(true);
  const [index, setIndex] = useState(0);
  const scenario = preset === "timer" ? TIMER : preset === "await" ? AWAIT : promiseScenario(ok);
  const last = scenario.steps.length - 1;
  const step = scenario.steps[index];
  const prev = index > 0 ? scenario.steps[index - 1] : null;
  const printed = scenario.steps.slice(0, index + 1).flatMap((s) => s.out ?? []);
  const fresh = step.out?.length ?? 0;
  const runItems = step.running ? [step.running] : [];
  const prevRun = prev?.running ? [prev.running] : [];

  return (
    <div data-figure className="not-prose panel my-6 p-4 sm:p-5">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <div className="text-label font-bold">
          한 단계씩 보는 비동기
          <span className={`ml-2 font-mono font-semibold ${MUTED}`}>
            {index} / {last}
          </span>
        </div>
        <div className="flex gap-1.5">
          {index > 0 ? (
            <button type="button" onClick={() => setIndex(0)} className="btn tap-feedback min-h-11 px-3 text-label font-semibold">
              처음부터
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setIndex((i) => Math.min(last, i + 1))}
            disabled={index === last}
            className="btn-action tap-feedback min-h-11 px-4 text-label font-semibold"
          >
            {index === last ? "끝" : "다음 단계"}
          </button>
        </div>
      </div>

      {preset === "promise" ? (
        <div className="mt-1 flex flex-wrap items-center gap-1.5" role="group" aria-label="작업 결과 고르기">
          <span className={`mr-1 text-label ${MUTED}`}>1초 뒤 결과</span>
          {[true, false].map((v) => (
            <button
              key={String(v)}
              type="button"
              onClick={() => {
                setOk(v);
                setIndex(0);
              }}
              aria-pressed={ok === v}
              className={`tap-feedback min-h-11 px-4 text-label font-semibold ${ok === v ? "btn-action" : "btn"}`}
            >
              {v ? "성공 (resolve)" : "실패 (reject)"}
            </button>
          ))}
        </div>
      ) : null}

      <div className="mt-2 rounded-md border border-line bg-surface-2 py-2 dark:border-line-dark dark:bg-surface-2-dark">
        <ol className="font-mono text-label leading-relaxed">
          {scenario.code.map((text, i) => {
            const active = step.lines.includes(i);
            const skipped = step.skipped?.includes(i) ?? false;
            return (
              <li
                key={i}
                aria-current={active ? "step" : undefined}
                className={`flex border-l-4 pr-3 ${
                  active ? "border-action bg-action/12 dark:border-action-dark dark:bg-action-dark/18" : "border-transparent"
                }`}
              >
                <span className={`w-8 shrink-0 pr-2 text-right select-none ${MUTED}`}>{i + 1}</span>
                {/* 긴 줄은 칸 안에서 줄을 바꾼다. 넘어간 줄은 원래 들여쓰기보다 두 칸 더 들여 "같은 줄의 이어짐"으로 보이게 한다. */}
                <span
                  className={`min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] ${skipped ? "opacity-45" : ""}`}
                  style={{ paddingLeft: `${text.length - text.trimStart().length + 2}ch`, textIndent: "-2ch" }}
                >
                  {text.trimStart()}
                </span>
                {skipped ? (
                  <span className="ml-2 self-center rounded-sm bg-surface px-1.5 font-sans text-[0.8em] font-semibold dark:bg-surface-dark">
                    건너뜀
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>

      {scenario.stateName && step.state ? (
        <p className="mt-2 flex flex-wrap items-center gap-2 text-label">
          <span className="font-mono font-semibold">{scenario.stateName}</span>
          <span className={MUTED}>의 상태</span>
          <span className={`rounded-sm px-2 py-0.5 font-mono font-semibold ${STATE_CHIP[step.state]}`}>{STATE_LABEL[step.state]}</span>
        </p>
      ) : null}

      <div className="mt-2 grid grid-cols-1 gap-1.5 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch">
        <Lane kind="run" items={runItems} changed={prev !== null && !same(runItems, prevRun)} extra={step.paused} />
        <Flow />
        <Lane kind="api" items={step.api} changed={prev !== null && !same(step.api, prev.api)} />
        <Flow />
        <Lane kind="queue" items={step.queue} changed={prev !== null && !same(step.queue, prev.queue)} />
      </div>
      <p className={`mt-1 text-label leading-snug ${MUTED}`}>대기 줄의 일은 실행 중 칸이 비어야 꺼내져요.</p>

      <div
        className="mt-2 min-h-14 overflow-x-auto rounded-md bg-foreground px-3 py-2 font-mono text-label leading-relaxed text-surface dark:bg-background-dark dark:text-foreground-dark"
        aria-live="polite"
        aria-label="콘솔 출력"
      >
        {printed.length === 0 ? (
          <span className="opacity-70">콘솔에 찍히는 순서가 여기에 쌓여요.</span>
        ) : (
          printed.map((text, i) => (
            <div key={i} className={`whitespace-pre ${i >= printed.length - fresh ? "font-bold" : "opacity-80"}`}>
              {text}
            </div>
          ))
        )}
      </div>

      <p className="mt-2 min-h-12 text-label leading-relaxed" aria-live="polite">
        {rich(step.note)}
      </p>
    </div>
  );
}
