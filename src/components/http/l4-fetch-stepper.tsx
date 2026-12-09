"use client";

// 4편 시뮬레이터 2(주인공): fetch-demo.mjs의 여섯 장면을 한 걸음씩 실행한다.
// await가 있는 줄은 두 걸음이다: "기다리는 중"과 "도착". 그래서 fetch가 머리(첫 줄과 헤더)에서
// 한 번, res.json()이 본문에서 한 번 더 기다린다는 것, 404에도 에러가 안 던져진다는 것,
// 에러가 던져지는 두 때(본문을 못 풀 때, 응답이 아예 안 올 때)가 걸음마다 보인다.
//
// 코드는 fetch-demo.mjs 그대로, 콘솔 출력은 2026-12-02 이 맥에서 Node.js v26.14.0으로 돌린
// 출력 그대로다(l4-fetch-demo-output.txt). 응답의 머리와 본문은 같은 카페 API에서 받은 값이다
// (date: 줄은 뺐다. 라벨 없는 POST의 답은 content-length 172).

import { useState } from "react";
import { AlertTriangle, Hourglass } from "lucide-react";
import { SimPanel, StepNav } from "@/components/http/http-kit";
import { Term, TermList } from "@/components/http/http-term";
import { FAMILY, MUTED, ON_SOLID, familyOf } from "@/components/http/l2-wire";

type HeadState = "wait" | "here" | "never";
type BodyState = "idle" | "wait" | "read" | "failed";
type Step = {
  lines: number[];
  head: HeadState;
  body: BodyState;
  vars: [string, string][];
  out?: string;
  thrown?: string;
  say: string;
};
type Scene = { key: string; tab: string; code: string[]; status?: number; head?: string; body?: string; steps: Step[] };

const SCENES: Scene[] = [
  {
    key: "ok",
    tab: "성공하는 GET",
    code: ["const res = await fetch(`${BASE}/menus`);", 'console.log(res.status, res.ok, res.headers.get("content-type"));', "const menus = await res.json();", "console.log(menus[0].name, menus.length);"],
    status: 200,
    head: 'HTTP/1.1 200 OK\nserver: uvicorn\ncontent-length: 102\ncontent-type: application/json\netag: "8521ffd82cdc"\ncache-control: max-age=60',
    body: '[{"menu_id":1,"name":"아메리카노","price":4500},{"menu_id":2,"name":"카페라테","price":5000}]',
    steps: [
      { lines: [0], head: "wait", body: "idle", vars: [], say: "요청을 보냈어요. 첫 번째 기다림: 아직 아무것도 안 왔어요." },
      { lines: [0], head: "here", body: "idle", vars: [["res", "Response { status: 200, ok: true }"]], say: "첫 줄과 헤더가 도착하자마자 fetch가 끝났어요. 본문은 아직 안 읽었어요." },
      { lines: [1], head: "here", body: "idle", vars: [["res", "Response { status: 200, ok: true }"]], out: "200 true application/json", say: "상태와 라벨은 머리에 있어서, 본문을 안 읽고도 알 수 있어요." },
      { lines: [2], head: "here", body: "wait", vars: [["res", "Response { status: 200, ok: true }"]], say: "두 번째 기다림: 본문을 끝까지 받아서 JSON으로 풀어요." },
      {
        lines: [2],
        head: "here",
        body: "read",
        vars: [
          ["res", "Response { status: 200, ok: true }"],
          ["menus", "[ { menu_id: 1, ... }, { menu_id: 2, ... } ]"],
        ],
        say: "본문 글자가 객체 두 개짜리 배열이 됐어요.",
      },
      {
        lines: [3],
        head: "here",
        body: "read",
        vars: [
          ["res", "Response { status: 200, ok: true }"],
          ["menus", "[ { menu_id: 1, ... }, { menu_id: 2, ... } ]"],
        ],
        out: "아메리카노 2",
        say: "이제야 메뉴 이름을 꺼내 쓸 수 있어요.",
      },
    ],
  },
  {
    key: "404",
    tab: "없는 메뉴 (404)",
    code: ["const missing = await fetch(`${BASE}/menus/999`);", "console.log(missing.status, missing.ok);", "console.log(await missing.json());"],
    status: 404,
    head: "HTTP/1.1 404 Not Found\nserver: uvicorn\ncontent-length: 32\ncontent-type: application/json",
    body: '{"detail":"메뉴가 없어요"}',
    steps: [
      { lines: [0], head: "wait", body: "idle", vars: [], say: "요청을 보냈어요. 첫 번째 기다림." },
      { lines: [0], head: "here", body: "idle", vars: [["missing", "Response { status: 404, ok: false }"]], say: "404지만 머리는 잘 도착했어요. fetch는 에러를 던지지 않고 그냥 끝나요." },
      { lines: [1], head: "here", body: "idle", vars: [["missing", "Response { status: 404, ok: false }"]], out: "404 false", say: "실패인지는 내가 봐야 해요. ok가 false예요." },
      { lines: [2], head: "here", body: "wait", vars: [["missing", "Response { status: 404, ok: false }"]], say: "두 번째 기다림: 404 응답에도 본문이 있어요." },
      { lines: [2], head: "here", body: "read", vars: [["missing", "Response { status: 404, ok: false }"]], out: "{ detail: '메뉴가 없어요' }", say: "서버가 적어 준 까닭이 본문에 있어요." },
    ],
  },
  {
    key: "post",
    tab: "JSON 주문 (POST)",
    code: ["const created = await fetch(`${BASE}/orders`, {", '  method: "POST",', '  headers: { "Content-Type": "application/json" },', "  body: JSON.stringify({ menu_id: 2, qty: 1 }),", "});", "console.log(created.status, await created.json());"],
    status: 201,
    head: "HTTP/1.1 201 Created\nserver: uvicorn\ncontent-length: 34\ncontent-type: application/json\nlocation: /orders/7",
    body: '{"order_id":7,"menu_id":2,"qty":1}',
    steps: [
      { lines: [0, 1, 2, 3, 4], head: "wait", body: "idle", vars: [], say: "둘째 인자인 옵션 객체(options)에 메서드, 라벨, 글자로 바꾼 본문을 실어 보냈어요. 첫 번째 기다림." },
      { lines: [0, 1, 2, 3, 4], head: "here", body: "idle", vars: [["created", "Response { status: 201, ok: true }"]], say: "머리가 왔어요. 201, 새 주문이 만들어졌어요." },
      { lines: [5], head: "here", body: "wait", vars: [["created", "Response { status: 201, ok: true }"]], say: "두 번째 기다림: 만들어진 주문 내용이 본문에 있어요." },
      { lines: [5], head: "here", body: "read", vars: [["created", "Response { status: 201, ok: true }"]], out: "201 { order_id: 7, menu_id: 2, qty: 1 }", say: "본문을 풀어 같이 찍었어요." },
    ],
  },
  {
    key: "nolabel",
    tab: "라벨 없이 (422)",
    code: ["const noLabel = await fetch(`${BASE}/orders`, {", '  method: "POST",', "  body: JSON.stringify({ menu_id: 2, qty: 1 }),", "});", 'console.log(noLabel.status, noLabel.headers.get("content-type"));', "console.log(JSON.stringify(await noLabel.json()));"],
    status: 422,
    head: "HTTP/1.1 422 Unprocessable Content\nserver: uvicorn\ncontent-length: 172\ncontent-type: application/json",
    body: '{"detail":[{"type":"model_attributes_type","loc":["body"],"msg":"Input should be a valid dictionary or object to extract fields from","input":"{\\"menu_id\\":2,\\"qty\\":1}"}]}',
    steps: [
      { lines: [0, 1, 2, 3], head: "wait", body: "idle", vars: [], say: "headers를 빼고 보냈어요. fetch가 라벨을 text/plain;charset=UTF-8로 붙여서 나가요." },
      { lines: [0, 1, 2, 3], head: "here", body: "idle", vars: [["noLabel", "Response { status: 422, ok: false }"]], say: "422가 왔어요. 이번에도 에러는 안 던져져요." },
      { lines: [4], head: "here", body: "idle", vars: [["noLabel", "Response { status: 422, ok: false }"]], out: "422 application/json", say: "응답의 라벨은 JSON이에요. 까닭을 본문에서 읽을 수 있어요." },
      { lines: [5], head: "here", body: "wait", vars: [["noLabel", "Response { status: 422, ok: false }"]], say: "두 번째 기다림." },
      {
        lines: [5],
        head: "here",
        body: "read",
        vars: [["noLabel", "Response { status: 422, ok: false }"]],
        out: '{"detail":[{"type":"model_attributes_type","loc":["body"],"msg":"Input should be a valid dictionary or object to extract fields from","input":"{\\"menu_id\\":2,\\"qty\\":1}"}]}',
        say: "input에 보낸 JSON이 글자 한 덩어리로 들어 있어요. 라벨이 틀렸다는 단서예요.",
      },
    ],
  },
  {
    key: "boom",
    tab: "500을 json()으로",
    code: ["const boom = await fetch(`${BASE}/boom`);", 'console.log(boom.status, boom.headers.get("content-type"));', "try {", "  await boom.json();", "} catch (err) {", "  console.log(err.name, err.message);", "}"],
    status: 500,
    head: "HTTP/1.1 500 Internal Server Error\nserver: uvicorn\ncontent-length: 21\ncontent-type: text/plain; charset=utf-8",
    body: "Internal Server Error",
    steps: [
      { lines: [0], head: "wait", body: "idle", vars: [], say: "요청을 보냈어요. 첫 번째 기다림." },
      { lines: [0], head: "here", body: "idle", vars: [["boom", "Response { status: 500, ok: false }"]], say: "500이어도 머리는 도착했어요. 여기까지는 에러가 없어요." },
      { lines: [1], head: "here", body: "idle", vars: [["boom", "Response { status: 500, ok: false }"]], out: "500 text/plain; charset=utf-8", say: "라벨이 JSON이 아니라 text/plain이에요. 여기서 눈치챌 수 있어요." },
      { lines: [2, 3], head: "here", body: "wait", vars: [["boom", "Response { status: 500, ok: false }"]], say: "두 번째 기다림: 그래도 json()으로 풀어 보려 해요." },
      { lines: [3], head: "here", body: "failed", vars: [["boom", "Response { status: 500, ok: false }"]], thrown: "SyntaxError", say: "본문은 다 왔지만 JSON이 아니에요. 첫 글자 I에서 막혀 에러가 던져졌어요." },
      {
        lines: [4, 5],
        head: "here",
        body: "failed",
        vars: [
          ["boom", "Response { status: 500, ok: false }"],
          ["err", "SyntaxError"],
        ],
        out: "SyntaxError Unexpected token 'I', \"Internal S\"... is not valid JSON",
        say: "catch가 받았어요. SyntaxError는 \"서버가 JSON이 아닌 걸 보냈다\"는 뜻이에요.",
      },
    ],
  },
  {
    key: "down",
    tab: "서버 꺼짐",
    code: ["try {", '  await fetch("http://127.0.0.1:8001/menus");', "} catch (err) {", "  console.log(err.name, err.message, err.cause?.code);", "}"],
    steps: [
      { lines: [0, 1], head: "wait", body: "idle", vars: [], say: "8001번으로 보냈어요. 첫 번째 기다림." },
      { lines: [1], head: "never", body: "idle", vars: [], thrown: "TypeError", say: "8001번에는 서버가 없어요. 머리조차 안 와서, 이번에는 fetch가 에러를 던져요." },
      { lines: [2, 3], head: "never", body: "idle", vars: [["err", "TypeError"]], out: "TypeError fetch failed ECONNREFUSED", say: "catch가 받았어요. fetch가 던지는 에러는 \"응답이 아예 안 왔다\"는 뜻이에요(네트워크 오류, network error)." },
    ],
  },
];

const BOX = "flex min-w-0 flex-col gap-1 border-2 px-3 py-2";
const IDLE = `border-dashed border-line dark:border-line-dark ${MUTED}`;
const WAITING = "border-dashed border-foreground dark:border-foreground-dark";

function StateTag({ kind, children }: { kind: "idle" | "wait" | "ok" | "bad"; children: string }) {
  const cls =
    kind === "ok"
      ? `${ON_SOLID} ${FAMILY[2].solid}`
      : kind === "bad"
        ? `${ON_SOLID} ${FAMILY[5].solid}`
        : kind === "wait"
          ? "bg-foreground text-surface dark:bg-foreground-dark dark:text-background-dark"
          : `bg-surface-2 dark:bg-surface-2-dark ${MUTED}`;
  return (
    <span className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-label font-semibold whitespace-nowrap ${cls}`}>
      {kind === "wait" ? <Hourglass className="h-3.5 w-3.5 shrink-0 motion-safe:animate-pulse" aria-hidden="true" /> : null}
      {kind === "bad" ? <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

export function FetchStepper() {
  const [k, setK] = useState("ok");
  const [i, setI] = useState(0);
  const scene = SCENES.find((s) => s.key === k)!;
  const step = scene.steps[i];
  const outs = scene.steps.slice(0, i + 1).filter((s) => s.out);
  const fam = scene.status ? FAMILY[familyOf(scene.status)] : null;

  return (
    <SimPanel label="fetch 한 걸음씩: 장면을 고르고 다음을 눌러 보세요">
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3" role="group" aria-label="장면 고르기">
        {SCENES.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => {
              setK(s.key);
              setI(0);
            }}
            aria-pressed={k === s.key}
            className={`tap-feedback min-h-11 px-2 text-label font-semibold break-keep ${k === s.key ? "btn-action" : "btn"}`}
          >
            {s.tab}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* 왼쪽: 코드와 걸음 단추 */}
        <div className="flex min-w-0 flex-col gap-3 sm:w-7/12">
          <div data-scroll-ok className="overflow-x-auto border border-line bg-surface py-2 dark:border-line-dark dark:bg-surface-dark">
            <div className="flex w-max min-w-full flex-col font-mono text-label leading-relaxed whitespace-pre">
              {scene.code.map((line, n) => {
                const on = step.lines.includes(n);
                return (
                  <span
                    key={n}
                    className={`border-l-4 px-3 ${
                      on ? `font-semibold ${step.thrown ? `${FAMILY[5].left} ${FAMILY[5].soft}` : "border-l-action bg-action/8 dark:border-l-action-dark dark:bg-action-dark/12"}` : "border-l-transparent"
                    }`}
                  >
                    {line}
                  </span>
                );
              })}
            </div>
          </div>
          <StepNav i={i} count={scene.steps.length} onChange={setI} unit="걸음" />
          <p className="flex items-start gap-2 text-body leading-relaxed font-semibold break-keep" aria-live="polite">
            {step.thrown ? <AlertTriangle className={`mt-1 h-5 w-5 shrink-0 ${FAMILY[5].text}`} aria-hidden="true" /> : null}
            <span>{step.say}</span>
          </p>
        </div>

        {/* 오른쪽: 서버에서 오는 응답 두 덩어리와 변수 */}
        <div className="flex min-w-0 flex-col gap-2 sm:w-5/12">
          <p className={`text-label leading-snug font-bold break-keep ${MUTED}`}>
            서버에서 오는 응답과 <Term ko="프로미스" en="Promise" /> 상태
          </p>

          <div className={`${BOX} ${step.head === "here" && fam ? `${fam.border} bg-surface dark:bg-surface-dark` : step.head === "never" ? `${FAMILY[5].border} ${FAMILY[5].soft}` : WAITING}`}>
            <p className="flex flex-wrap items-center justify-between gap-1.5 text-label font-bold">
              <span className="break-keep">
                머리: <Term ko="상태줄" en="status line" />, <Term ko="헤더 필드" en="header fields" />
              </span>
              {step.head === "wait" ? (
                <StateTag kind="wait">첫 번째 기다림 (pending)</StateTag>
              ) : step.head === "here" ? (
                <StateTag kind="ok">도착 (fulfilled)</StateTag>
              ) : (
                <StateTag kind="bad">안 옴 (rejected)</StateTag>
              )}
            </p>
            <p className={`text-label leading-snug break-keep ${MUTED}`}>
              <span className="font-mono">fetch()</span>의 프로미스가 기다리는 것
            </p>
            {step.head === "here" && scene.head ? (
              <div data-scroll-ok className="overflow-x-auto">
                <p className="w-max font-mono text-label leading-relaxed whitespace-pre">
                  <span className={`font-bold ${fam?.text}`}>{scene.head.split("\n")[0]}</span>
                  {"\n" + scene.head.split("\n").slice(1).join("\n")}
                </p>
              </div>
            ) : (
              <p className="text-label leading-snug break-keep">{step.head === "never" ? "연결이 거절됐어요(ECONNREFUSED). 응답이 없어요." : "아직 아무것도 안 왔어요."}</p>
            )}
          </div>

          <div
            className={`${BOX} ${
              step.body === "read" ? `${FAMILY[2].border} bg-surface dark:bg-surface-dark` : step.body === "failed" ? `${FAMILY[5].border} ${FAMILY[5].soft}` : step.body === "wait" ? WAITING : IDLE
            }`}
          >
            <p className="flex flex-wrap items-center justify-between gap-1.5 text-label font-bold">
              <Term ko="본문" en="message body" className="break-keep" />
              {step.body === "wait" ? (
                <StateTag kind="wait">두 번째 기다림 (pending)</StateTag>
              ) : step.body === "read" ? (
                <StateTag kind="ok">받아서 풀었음 (fulfilled)</StateTag>
              ) : step.body === "failed" ? (
                <StateTag kind="bad">풀다 실패 (rejected)</StateTag>
              ) : (
                <StateTag kind="idle">{step.head === "here" ? "아직 안 읽음" : "없음"}</StateTag>
              )}
            </p>
            <p className={`text-label leading-snug break-keep ${MUTED}`}>
              <span className="font-mono">res.json()</span>의 프로미스가 기다리는 것
            </p>
            {(step.body === "read" || step.body === "failed") && scene.body ? (
              <div data-scroll-ok className="overflow-x-auto">
                <p className="w-max font-mono text-label leading-relaxed whitespace-pre">{scene.body}</p>
              </div>
            ) : (
              <p className="text-label leading-snug break-keep">
                {step.body === "wait" ? "본문을 받는 중이에요." : step.head === "here" ? "res.json()을 부르기 전까지는 꺼내지 않아요." : "머리가 와야 본문도 있어요."}
              </p>
            )}
          </div>

          <p className={`mt-1 text-label font-bold ${MUTED}`}>변수에 든 것</p>
          {step.vars.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {step.vars.map(([name, value]) => (
                <li key={name} className="flex min-w-0 items-baseline gap-2 font-mono text-label">
                  <span className="shrink-0 border border-foreground px-1.5 py-0.5 font-semibold dark:border-foreground-dark">{name}</span>
                  <span className="min-w-0 break-words">{value}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`text-label ${MUTED}`}>아직 없어요.</p>
          )}
          {step.vars.some(([, value]) => value.startsWith("Response")) ? (
            <TermList
              title="Response 객체에서 꺼내 쓰는 것"
              items={[
                { code: "status", ko: "상태 코드", en: "status code" },
                { code: "ok", note: "상태 코드가 200~299면 true" },
                { code: "headers", ko: "헤더 필드", en: "header fields" },
                { code: "json()", note: "본문을 받아 JSON으로 푸는(파싱, parsing) 메서드. 프로미스를 돌려줘요" },
              ]}
            />
          ) : null}
        </div>
      </div>

      {/* 콘솔 */}
      <div className="flex min-w-0 flex-col gap-1">
        <p className={`text-label font-bold ${MUTED}`}>콘솔에 찍힌 것</p>
        <div data-scroll-ok className="overflow-x-auto rounded-md bg-surface-2 px-3 py-2 dark:bg-surface-2-dark" aria-live="polite">
          {outs.length > 0 ? (
            <div className="flex w-max flex-col font-mono text-label leading-relaxed whitespace-pre">
              {outs.map((s, n) => (
                <span key={n} className={n === outs.length - 1 && step.out ? "font-bold" : ""}>
                  {s.out}
                </span>
              ))}
            </div>
          ) : (
            <p className={`text-label ${MUTED}`}>아직 아무것도 안 찍혔어요.</p>
          )}
        </div>
      </div>
    </SimPanel>
  );
}
