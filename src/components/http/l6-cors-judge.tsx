"use client";

// 6편 주인공: CORS 판정기. 페이지 출처, 요청 종류, 서버의 허락 목록을 고르고 fetch를 실행하면
// 페이지의 JavaScript, 브라우저, 서버 셋이 차례로 한 일이 한 줄씩 나타난다.
// 핵심은 "서버는 200으로 답했는데 브라우저가 JavaScript에게 건네주지 않는다"는 장면이다.
//
// 글자는 모두 2026-12-02 이 맥에서 받은 원문이다(date: 줄만 뺐다).
// - 요청과 응답: curl 8.7.1로 브라우저와 같은 Origin, Access-Control-Request-* 헤더를 달아 카페 API
//   (FastAPI 0.165.0, CORSMiddleware)에 보낸 것. "5173과 5174 둘 다 허락"은 서버 사본의 허락 목록에
//   5174를 더해 띄우고 같은 요청을 다시 보내 받았다.
// - 브라우저의 판정, 콘솔 문구, TypeError, 서버 로그: Chromium에서 http://localhost:5173, 5174 페이지를
//   열고 fetch를 직접 실행해 본 결과(허락 목록을 넓힌 서버에서는 5174도 GET 200, POST 201을 받았다).
// - 로그의 포트 번호는 그때 찍힌 번호다.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { Check, Code2, Globe, RotateCcw, Send, Server, ShieldAlert, ShieldCheck, X, type LucideIcon } from "lucide-react";
import { Choice, MUTED, SimPanel } from "@/components/http/http-kit";
import { TermList, type TermItem } from "@/components/http/http-term";
import { C, Msg, ON_SOLID, TINT, logLine, type Tint } from "@/components/http/l5-kit";

type Page = "5173" | "5174";
type Kind = "get" | "post";
type Allow = "one" | "both";

const API = "http://127.0.0.1:8000";
const HEAD = "Host: 127.0.0.1:8000\nUser-Agent: curl/8.7.1\nAccept: */*";
const MENU = '{"menu_id":1,"name":"아메리카노","price":4500}';
const ORDER = '{"order_id":7,"menu_id":1,"qty":2}';
const VARY_PREFLIGHT = "vary: Origin, Access-Control-Request-Method, Access-Control-Request-Headers, Access-Control-Request-Private-Network";
const ALLOW_METHODS = "access-control-allow-methods: DELETE, GET, HEAD, OPTIONS, PATCH, POST, PUT, QUERY";

const origin = (page: Page) => `http://localhost:${page}`;
const acao = (page: Page) => `access-control-allow-origin: ${origin(page)}`;

const TEXT = {
  getReq: (page: Page) => `GET /menus/1 HTTP/1.1\n${HEAD}\nOrigin: ${origin(page)}\n`,
  getRes: (page: Page, ok: boolean) =>
    `HTTP/1.1 200 OK\nserver: uvicorn\ncontent-length: 51\ncontent-type: application/json${ok ? `\n${acao(page)}` : ""}\nvary: Origin\n\n${MENU}`,
  preReq: (page: Page) =>
    `OPTIONS /orders HTTP/1.1\n${HEAD}\nOrigin: ${origin(page)}\nAccess-Control-Request-Method: POST\nAccess-Control-Request-Headers: content-type\n`,
  preRes: (page: Page, ok: boolean) =>
    ok
      ? `HTTP/1.1 200 OK\nserver: uvicorn\n${VARY_PREFLIGHT}\n${ALLOW_METHODS}\naccess-control-max-age: 600\n${acao(page)}\naccess-control-allow-headers: content-type\ncontent-length: 2\ncontent-type: text/plain; charset=utf-8\n\nOK`
      : `HTTP/1.1 400 Bad Request\nserver: uvicorn\n${VARY_PREFLIGHT}\n${ALLOW_METHODS}\naccess-control-max-age: 600\naccess-control-allow-headers: content-type\ncontent-length: 22\ncontent-type: text/plain; charset=utf-8\n\nDisallowed CORS origin`,
  postReq: (page: Page) =>
    `POST /orders HTTP/1.1\n${HEAD}\nOrigin: ${origin(page)}\nContent-Type: application/json\nContent-Length: 24\n\n{"menu_id": 1, "qty": 2}`,
  postRes: (page: Page) =>
    `HTTP/1.1 201 Created\nserver: uvicorn\ncontent-length: 34\ncontent-type: application/json\nlocation: /orders/7\n${acao(page)}\nvary: Origin\n\n${ORDER}`,
  consoleGet: (page: Page) =>
    `Access to fetch at '${API}/menus/1' from origin '${origin(page)}' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.\nFailed to load resource: net::ERR_FAILED`,
  consolePost: (page: Page) =>
    `Access to fetch at '${API}/orders' from origin '${origin(page)}' has been blocked by CORS policy: Response to preflight request doesn't pass access control check: No 'Access-Control-Allow-Origin' header is present on the requested resource.\nFailed to load resource: net::ERR_FAILED`,
};

const CODE: Record<Kind, string> = {
  get: `const res = await fetch("${API}/menus/1");\nconst menu = await res.json();`,
  post: `const res = await fetch("${API}/orders", {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify({ menu_id: 1, qty: 2 }),\n});`,
};

// 실측 때 찍힌 포트 번호: [GET, OPTIONS, POST]
function ports(page: Page, allow: Allow): [number, number, number] {
  if (page === "5173") return [54935, 54936, 54937];
  return allow === "both" ? [54944, 54945, 54946] : [52457, 52457, 52457];
}

type Actor = "js" | "browser" | "server";
const ACTOR: Record<Actor, { name: string; Icon: LucideIcon; tint: Tint }> = {
  js: { name: "페이지의 JavaScript", Icon: Code2, tint: "ink" },
  browser: { name: "브라우저", Icon: Globe, tint: "blue" },
  server: { name: "서버", Icon: Server, tint: "rust" },
};

type Stage = { actor: Actor; title: ReactNode; body?: ReactNode; verdict?: "pass" | "block" };

// 짚은 헤더 줄을 부르는 공식 명칭(Fetch 표준의 CORS 프로토콜 헤더 이름).
const ORIGIN_TERM: TermItem = { code: "Origin", note: "요청을 보낸 페이지의 출처(origin)를 알리는 요청 헤더. 브라우저가 붙여요" };
const ACAO_TERM: TermItem = { code: "Access-Control-Allow-Origin", note: "이 출처에는 응답을 읽게 해도 된다는 서버의 허락" };
const PREFLIGHT_REQ_TERMS: TermItem[] = [
  { code: "OPTIONS", ko: "사전 요청", en: "preflight request", note: "본 요청을 보내도 되는지 먼저 묻는 요청" },
  ORIGIN_TERM,
  { code: "Access-Control-Request-Method", note: "본 요청에 쓸 메서드" },
  { code: "Access-Control-Request-Headers", note: "본 요청에 달 헤더" },
];
const PREFLIGHT_RES_TERMS: TermItem[] = [
  ACAO_TERM,
  { code: "Access-Control-Allow-Methods", note: "허락하는 메서드" },
  { code: "Access-Control-Allow-Headers", note: "허락하는 헤더" },
  { code: "Access-Control-Max-Age", note: "이 허락을 기억해도 되는 시간(초). 그동안은 사전 요청을 다시 안 보내요" },
];

// wrap: 크롬 콘솔처럼 긴 줄을 칸 안에서 접어 보여 준다(콘솔 문구는 끝까지 읽혀야 해서).
function Pre({ children, tint, wrap = false }: { children: string; tint?: Tint; wrap?: boolean }) {
  return (
    <pre
      className={`m-0 border border-line bg-surface-2 px-3 py-2 font-mono text-label leading-relaxed dark:border-line-dark dark:bg-surface-2-dark ${
        wrap ? "wrap-anywhere whitespace-pre-wrap" : "overflow-x-auto whitespace-pre"
      } ${tint ? TINT[tint].text : ""}`}
    >
      {children}
    </pre>
  );
}

function buildStages(page: Page, kind: Kind, allow: Allow): Stage[] {
  const ok = page === "5173" || allow === "both";
  const [pGet, pOpt, pPost] = ports(page, allow);
  const pageOrigin = origin(page);
  const start: Stage = {
    actor: "js",
    title: (
      <>
        <C>{pageOrigin}</C> 페이지의 코드가 <C>fetch</C>를 불러요
      </>
    ),
    body: <Pre>{CODE[kind]}</Pre>,
  };
  const handOver = (data: string, status: string): Stage => ({
    actor: "browser",
    verdict: "pass",
    title: (
      <>
        허락 줄(<C>Access-Control-Allow-Origin</C>)의 출처가 페이지 출처와 같아요. 응답을 JavaScript에 건네요
      </>
    ),
    body: (
      <Pre tint="ok">{`res.status   ${status}\nres.json()   ${data}`}</Pre>
    ),
  });

  if (kind === "get") {
    return [
      start,
      {
        actor: "browser",
        title: (
          <>
            다른 출처로 가는 요청(교차 출처, cross-origin)이라 <C>Origin</C> 줄을 저절로 붙여 보내요. 단순 요청(simple request)이라 먼저 묻지 않고 바로 보내요
          </>
        ),
        body: (
          <>
            <Msg title="요청" dir="out" aside="curl로 재현한 원문(크롬은 User-Agent가 달라요)" text={TEXT.getReq(page)} mark={["origin:"]} />
            <TermList items={[ORIGIN_TERM]} />
          </>
        ),
      },
      {
        actor: "server",
        title: <>요청을 받아 일하고 200으로 답해요. 서버는 누구의 요청도 막지 않아요</>,
        body: (
          <>
            <Pre>{logLine(pGet, "GET /menus/1", "200 OK")}</Pre>
            <Msg
              title="응답"
              dir="in"
              status={200}
              text={TEXT.getRes(page, ok)}
              mark={["access-control-allow-origin:"]}
              markTint="ok"
              aside={<AllowMark ok={ok} />}
            />
            <TermList items={[ACAO_TERM]} />
          </>
        ),
      },
      ok
        ? handOver(MENU, "200")
        : {
            actor: "browser",
            verdict: "block",
            title: (
              <>
                응답은 받았지만 <C>access-control-allow-origin</C> 줄이 없어요. 동일 출처 정책(same-origin policy)대로 JavaScript에 건네지 않고 버려요
              </>
            ),
            body: (
              <>
                <Pre tint="red" wrap>{TEXT.consoleGet(page)}</Pre>
                <Pre tint="red">TypeError: Failed to fetch</Pre>
              </>
            ),
          },
    ];
  }

  const stages: Stage[] = [
    start,
    {
      actor: "browser",
      title: (
        <>
          JSON 라벨을 단 <C>POST</C>는 단순 요청(simple request)이 아니라서, 본 요청 전에 <C>OPTIONS</C>로 먼저 물어봐요 (사전 요청, preflight request)
        </>
      ),
      body: (
        <>
          <Msg
            title="사전 요청 (preflight request)"
            dir="out"
            aside="curl로 재현한 원문(크롬은 User-Agent가 달라요)"
            text={TEXT.preReq(page)}
            mark={["origin:", "access-control-request-method:", "access-control-request-headers:"]}
          />
          <TermList items={PREFLIGHT_REQ_TERMS} />
        </>
      ),
    },
    {
      actor: "server",
      title: ok ? <>허락 목록에 있는 출처라 200으로 &quot;보내도 돼요&quot;라고 답해요</> : <>허락 목록에 없는 출처라 400으로 답해요</>,
      body: (
        <>
          <Pre>{logLine(pOpt, "OPTIONS /orders", ok ? "200 OK" : "400 Bad Request")}</Pre>
          <Msg
            title="사전 요청의 응답"
            dir="in"
            status={ok ? 200 : 400}
            text={TEXT.preRes(page, ok)}
            mark={["access-control-allow-origin:"]}
            markTint="ok"
            aside={<AllowMark ok={ok} />}
          />
          <TermList items={PREFLIGHT_RES_TERMS} />
        </>
      ),
    },
  ];
  if (!ok) {
    stages.push({
      actor: "browser",
      verdict: "block",
      title: (
        <>
          허락을 못 받았어요. 본 요청 <C>POST</C>는 아예 보내지 않아요. 서버에 주문이 만들어지지 않아요
        </>
      ),
      body: (
        <>
          <Pre tint="red" wrap>{TEXT.consolePost(page)}</Pre>
          <Pre tint="red">TypeError: Failed to fetch</Pre>
        </>
      ),
    });
    return stages;
  }
  stages.push(
    {
      actor: "browser",
      title: (
        <>
          허락을 받았으니 이제 본 요청 <C>POST</C>를 보내요
        </>
      ),
      body: <Msg title="본 요청 (actual request)" dir="out" aside="curl로 재현한 원문(크롬은 User-Agent가 달라요)" text={TEXT.postReq(page)} mark={["origin:"]} />,
    },
    {
      actor: "server",
      title: <>주문을 만들고 201로 답해요</>,
      body: (
        <>
          <Pre>{logLine(pPost, "POST /orders", "201 Created")}</Pre>
          <Msg title="응답" dir="in" status={201} text={TEXT.postRes(page)} mark={["access-control-allow-origin:"]} markTint="ok" aside={<AllowMark ok />} />
        </>
      ),
    },
    handOver(ORDER, "201"),
  );
  return stages;
}

export function CorsJudge() {
  const reduce = useReducedMotion();
  const [page, setPage] = useState<Page>("5174");
  const [kind, setKind] = useState<Kind>("get");
  const [allow, setAllow] = useState<Allow>("one");
  const [shown, setShown] = useState(0);
  const timer = useRef<number | null>(null);

  const stages = buildStages(page, kind, allow);
  const ok = page === "5173" || allow === "both";
  const done = shown >= stages.length;
  const running = shown > 0 && !done;

  const stop = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const change = <T,>(set: (v: T) => void) => (v: T) => {
    stop();
    setShown(0);
    set(v);
  };

  const run = () => {
    stop();
    if (reduce) {
      setShown(stages.length);
      return;
    }
    const total = stages.length;
    setShown(1);
    timer.current = window.setInterval(() => {
      setShown((n) => {
        if (n + 1 >= total) stop();
        return Math.min(total, n + 1);
      });
    }, 700);
  };

  // 서버에 닿은 요청 줄 수와, 서버가 실제로 한 일
  const serverDid =
    kind === "get"
      ? "메뉴를 찾아 200으로 답함"
      : ok
        ? "사전 요청에 200, 주문을 만들고 201로 답함"
        : "사전 요청에 400으로 답함 (주문은 안 만들어짐)";
  const jsGot = ok ? (kind === "get" ? "메뉴 데이터" : "주문 결과") : "TypeError: Failed to fetch";

  return (
    <SimPanel label="CORS 판정기: 고르고 fetch를 실행해 보세요">
      <div className="flex flex-col gap-2">
        <Row name="페이지 출처" en="origin">
          <Choice
            label="페이지 출처"
            value={page}
            onChange={change(setPage)}
            options={[
              { value: "5173", text: "localhost:5173" },
              { value: "5174", text: "localhost:5174" },
            ]}
          />
        </Row>
        <Row name="보낼 요청">
          <Choice
            label="요청 종류"
            value={kind}
            onChange={change(setKind)}
            options={[
              { value: "get", text: "단순 요청: GET" },
              { value: "post", text: "사전 요청 필요: JSON POST" },
            ]}
          />
        </Row>
        <Row name="서버 허락 목록">
          <Choice
            label="서버의 허락 목록"
            value={allow}
            onChange={change(setAllow)}
            options={[
              { value: "one", text: "5173만" },
              { value: "both", text: "5173과 5174" },
            ]}
          />
        </Row>
      </div>

      <p className="font-mono text-label leading-relaxed break-all">
        <span className={MUTED}>페이지 </span>
        {origin(page)}
        <span className={MUTED}> 에서 API </span>
        {API}
        <span className={MUTED}> 로 (다른 출처, cross-origin)</span>
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={run} disabled={running} className="btn-action tap-feedback min-h-11 font-mono text-label disabled:cursor-not-allowed disabled:opacity-60">
          <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
          {done ? "fetch 다시 실행" : "fetch 실행"}
        </button>
        {shown > 0 ? (
          <button
            type="button"
            onClick={() => {
              stop();
              setShown(0);
            }}
            className="btn tap-feedback min-h-11 text-label"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            지우기
          </button>
        ) : null}
        {shown > 0 ? (
          <span className={`text-label tabular-nums ${MUTED}`}>
            {Math.min(shown, stages.length)} / {stages.length}
          </span>
        ) : null}
      </div>

      {shown === 0 ? (
        <p className={`text-body leading-relaxed break-keep ${MUTED}`}>
          처음 고른 값은 본문에서 본 장면이에요. 허락받지 못한 <C>localhost:5174</C> 페이지가 메뉴를 읽으려 해요. 실행해서 누가 막는지 보세요.
        </p>
      ) : (
        <ol className="flex min-w-0 flex-col" aria-live="polite">
          {stages.slice(0, shown).map((s, i) => {
            const a = ACTOR[s.actor];
            const tint: Tint = s.verdict === "block" ? "red" : s.verdict === "pass" ? "ok" : a.tint;
            const Icon = s.verdict === "block" ? ShieldAlert : s.verdict === "pass" ? ShieldCheck : a.Icon;
            return (
              <li key={i} className="flex min-w-0 gap-2.5">
                <div className="flex shrink-0 flex-col items-center">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-sm ${ON_SOLID} ${TINT[tint].solid}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {i < stages.length - 1 ? <span className="w-0.5 flex-1 bg-line dark:bg-line-dark" aria-hidden="true" /> : null}
                </div>
                <div className={`flex min-w-0 flex-1 flex-col gap-2 ${i < stages.length - 1 ? "pb-4" : ""}`}>
                  <p className="pt-0.5 text-label leading-snug break-keep">
                    <span className={`mr-1.5 font-bold ${TINT[tint].text}`}>{a.name}</span>
                    <span className="font-semibold">{s.title}</span>
                  </p>
                  {s.body}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {/* 결과 요약 */}
      {done ? (
        <div className={`grid grid-cols-1 border-2 sm:grid-cols-3 ${ok ? TINT.ok.border : TINT.red.border}`} aria-live="polite">
          <Cell head="서버에 닿았나" good>
            {kind === "post" && ok ? "닿았어요 (로그 2줄)" : "닿았어요 (로그 1줄)"}
          </Cell>
          <Cell head="서버가 한 일" good={kind === "get" || ok}>
            {serverDid}
          </Cell>
          <Cell head="JavaScript가 받은 것" good={ok} last>
            <span className={ok ? "" : "font-mono"}>{jsGot}</span>
          </Cell>
        </div>
      ) : null}
      {done ? (
        <p className="text-body leading-relaxed font-semibold break-keep">
          {ok
            ? page === "5174"
              ? "서버 허락 목록에 5174를 넣자 응답에 허락 줄이 붙었어요. 브라우저 쪽 코드는 한 글자도 안 바꿨어요. CORS(Cross-Origin Resource Sharing)는 서버에서 고쳐요."
              : "허락 목록에 있는 출처라 응답에 허락 줄이 붙었고, 브라우저가 그대로 건네줬어요. 페이지 출처를 5174로 바꿔 보세요."
            : kind === "get"
              ? "서버는 일을 다 하고 200으로 답했어요. 막은 건 서버가 아니라 브라우저예요. curl이나 서버끼리는 이 검사가 없어서 같은 요청이 그냥 성공해요."
              : "사전 요청에서 막혀서 본 요청은 떠나지도 않았어요. 서버 로그에는 OPTIONS 한 줄뿐이에요. 허락 목록을 넓혀 다시 실행해 보세요."}
        </p>
      ) : null}
    </SimPanel>
  );
}

function AllowMark({ ok }: { ok: boolean }) {
  return <span className={`font-bold ${ok ? TINT.ok.text : TINT.red.text}`}>{ok ? "허락 줄 있음" : "허락 줄 없음"}</span>;
}

function Row({ name, en, children }: { name: string; en?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className="flex w-28 flex-col text-label leading-tight">
        <span className="font-semibold break-keep">{name}</span>
        {en ? (
          <span lang="en" className={`font-mono ${MUTED}`}>
            {en}
          </span>
        ) : null}
      </span>
      {children}
    </div>
  );
}

function Cell({ head, good, last = false, children }: { head: string; good: boolean; last?: boolean; children: ReactNode }) {
  return (
    <div className={`flex min-w-0 flex-col gap-0.5 px-3 py-2 ${last ? "" : "border-b border-line sm:border-r sm:border-b-0 dark:border-line-dark"}`}>
      <span className={`text-label font-semibold ${MUTED}`}>{head}</span>
      <span className={`flex items-start gap-1.5 text-label leading-snug font-bold break-keep ${good ? TINT.ok.text : TINT.red.text}`}>
        {good ? <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={3} aria-hidden="true" /> : <X className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={3} aria-hidden="true" />}
        <span className="min-w-0">{children}</span>
      </span>
    </div>
  );
}
