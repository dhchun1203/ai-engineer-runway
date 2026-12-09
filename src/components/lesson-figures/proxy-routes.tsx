"use client";

// 33회차(React 카페 앱 셋째 날) 4절: 브라우저(http://localhost:5173)가 fetch("/api/menus.json")을 보낼 때의
// 길 세 가지. proxy가 있으면 Vite가 파이썬 http.server(8000)로 넘겨주고, 없으면 Vite가 index.html로 대신 답하고,
// 파이썬 주소로 바로 보내면 출처(origin)가 달라 브라우저가 막는다.
// 오류 글자와 서버 로그, 메뉴 값은 맥 크롬에서 직접 확인한 실제 값이다.

import { useState } from "react";
import { AppWindow, ArrowDown, Server, SquareTerminal, type LucideIcon } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const MONO_BOX = "bg-surface-2 px-2.5 py-1.5 font-mono text-label leading-snug [overflow-wrap:anywhere] dark:bg-surface-2-dark";

type Hop = { icon: LucideIcon; who: string; where: string; text: string; skipped?: boolean };
type Route = {
  id: string;
  tab: string;
  call: string;
  hops: Hop[];
  arrow: string;
  ok: boolean;
  result: string;
  logLabel?: string;
  log?: string;
};

const ROUTES: Route[] = [
  {
    id: "proxy",
    tab: "proxy 있음",
    call: `fetch("/api/menus.json")`,
    arrow: "같은 출처(5173)로 보내요",
    hops: [
      { icon: AppWindow, who: "브라우저(browser)", where: "http://localhost:5173", text: "주소 앞부분이 없으니 지금 출처(5173)로 물어요." },
      {
        icon: Server,
        who: "Vite 개발 서버(dev server)",
        where: "5173",
        text: '`/api`로 시작해서 `vite.config.ts`의 프록시(proxy) `"/api": "http://127.0.0.1:8000"`에 걸려요. 8000으로 넘겨줘요.',
      },
      { icon: SquareTerminal, who: "파이썬 `http.server`", where: "8000", text: "`api/menus.json` 파일을 그대로 돌려줘요." },
    ],
    ok: true,
    result: "상태 코드(status code) `200`, 메뉴 3개: 아이스아메리카노 5,000원, 카페모카 4,000원, 자몽티 3,000원",
    logLabel: "파이썬 터미널",
    log: `"GET /api/menus.json HTTP/1.1" 200 -`,
  },
  {
    id: "none",
    tab: "proxy 없음",
    call: `fetch("/api/menus.json")`,
    arrow: "같은 출처(5173)로 보내요",
    hops: [
      { icon: AppWindow, who: "브라우저(browser)", where: "http://localhost:5173", text: "지금 출처(5173)로 물어요." },
      {
        icon: Server,
        who: "Vite 개발 서버(dev server)",
        where: "5173",
        text: "프록시 설정이 없어 모르는 주소예요. 대신 `index.html`을 `200`으로 돌려줘요(SPA 폴백, SPA fallback).",
      },
      { icon: SquareTerminal, who: "파이썬 `http.server`", where: "8000", text: "요청이 오지 않아요.", skipped: true },
    ],
    ok: false,
    result: "`res.json()`이 HTML의 첫 글자 `<`를 JSON으로 읽다가 멈춰요.",
    logLabel: "콘솔",
    log: `Unexpected token '<', "<!doctype "... is not valid JSON`,
  },
  {
    id: "direct",
    tab: "파이썬 주소 직접",
    call: `fetch("http://127.0.0.1:8000/api/menus.json")`,
    arrow: "다른 출처(8000)로 바로 보내요",
    hops: [
      { icon: AppWindow, who: "브라우저(browser)", where: "http://localhost:5173", text: "5173에서 8000으로, 다른 출처(cross-origin)에 물어요." },
      { icon: Server, who: "Vite 개발 서버(dev server)", where: "5173", text: "거치지 않아요.", skipped: true },
      {
        icon: SquareTerminal,
        who: "파이썬 `http.server`",
        where: "8000",
        text: "답은 하지만 응답 헤더(response header)에 `Access-Control-Allow-Origin`이 없어요.",
      },
    ],
    ok: false,
    result: "브라우저가 답을 막아요(CORS). 화면에는 `Failed to fetch`가 떠요.",
    logLabel: "콘솔",
    log: `blocked by CORS policy: No 'Access-Control-Allow-Origin' header`,
  },
];

function HopBox({ hop }: { hop: Hop }) {
  const Icon = hop.icon;
  return (
    <div
      data-hop
      className={`grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-2.5 border px-3 py-2.5 ${
        hop.skipped
          ? "border-dashed border-line bg-surface-2/40 opacity-60 dark:border-line-dark dark:bg-surface-2-dark/40"
          : "border-line bg-surface dark:border-line-dark dark:bg-surface-dark"
      }`}
    >
      <Icon className="mt-0.5 h-5 w-5" aria-hidden="true" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-label font-bold">{rich(hop.who)}</span>
          <span className={`font-mono text-label ${MUTED}`}>{hop.where}</span>
        </div>
        <p className="mt-0.5 text-label leading-snug">{rich(hop.text)}</p>
      </div>
    </div>
  );
}

export function ProxyRoutes() {
  const [pick, setPick] = useState(0);
  const r = ROUTES[pick];

  return (
    <div data-figure className="not-prose panel my-6 min-w-0 p-4 sm:p-5">
      <div className="text-label font-bold">fetch 한 번이 지나가는 길 세 가지</div>

      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="길 고르기">
        {ROUTES.map((route, i) => (
          <button
            key={route.id}
            type="button"
            onClick={() => setPick(i)}
            aria-pressed={pick === i}
            data-route={route.id}
            className={`tap-feedback min-h-11 px-3 text-label font-semibold ${pick === i ? "btn-action" : "btn"}`}
          >
            {route.tab}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-col" aria-live="polite">
        <p className={MONO_BOX}>{r.call}</p>
        <div className={`flex items-center gap-1.5 py-1.5 pl-3 text-label ${MUTED}`}>
          <ArrowDown className="h-4 w-4 shrink-0 text-foreground dark:text-foreground-dark" aria-hidden="true" />
          {r.arrow}
        </div>
        {r.hops.map((hop, i) => (
          <div key={i} className="flex flex-col">
            {i > 0 ? (
              <div className="flex py-1 pl-3" aria-hidden="true">
                <ArrowDown className={`h-4 w-4 ${hop.skipped ? MUTED : "text-foreground dark:text-foreground-dark"}`} />
              </div>
            ) : null}
            <HopBox hop={hop} />
          </div>
        ))}

        <div
          data-result={r.ok ? "ok" : "fail"}
          className={`mt-3 border-2 px-3 py-2.5 ${
            r.ok
              ? "border-ok bg-ok/8 dark:border-ok-dark dark:bg-ok-dark/12"
              : "border-destructive bg-destructive/8 dark:border-destructive-dark dark:bg-destructive-dark/12"
          }`}
        >
          <p
            className={`text-label font-bold ${r.ok ? "text-ok dark:text-ok-dark" : "text-destructive dark:text-destructive-dark"}`}
          >
            {r.ok ? "성공" : "실패"}
          </p>
          <p className="mt-0.5 text-label leading-snug">{rich(r.result)}</p>
          {r.log ? (
            <div className="mt-2">
              <p className={`text-label ${MUTED}`}>{r.logLabel}</p>
              <p className={`mt-0.5 ${MONO_BOX}`}>{r.log}</p>
            </div>
          ) : null}
        </div>
      </div>

      <p className={`mt-3 text-label leading-snug ${MUTED}`}>
        {rich(
          "출처(origin)는 스킴(scheme), 호스트(host), 포트(port) 세 가지가 모두 같을 때만 같은 출처예요. `http://localhost:5173`과 `http://127.0.0.1:8000`은 호스트도 포트도 달라요.",
        )}
      </p>
      <p className="mt-2.5 border-t border-line pt-2.5 text-center text-body font-bold dark:border-line-dark">
        브라우저는 같은 출처(5173)에만 묻고, 넘겨주는 일은 Vite가 한다
      </p>
    </div>
  );
}
