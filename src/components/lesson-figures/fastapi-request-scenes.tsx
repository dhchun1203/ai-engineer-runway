"use client";

// 39회차(FastAPI 첫 API) 2절의 장면 그림. 주장 하나: 주소 하나에 파이썬 함수 하나가 걸려 있고,
// 함수가 돌려준 dict가 JSON이 되어 돌아온다.
// 공용 틀 SceneStepper 위에 장면 그림만 그린다. 파랑(accent)은 서버(FastAPI)에서 일어나는 일, 주황(action)은
// 브라우저에서 일어나는 일, 노랑(warn)은 지금 보고 있는 곳이다.
// 주소, 터미널 글, 상태 코드, 응답 본문, /docs 화면 글자는 브리프의 실측값 그대로다
// (맥, fastapi 0.170.4, uvicorn 0.58.0, Python 3.15.2). 코드는 수업 파일의 줄 그대로다.

import type { ReactNode } from "react";
import { ArrowRight, Check, Globe, Reply, Send, SquareTerminal, X } from "lucide-react";
import { CodeBlock, CodeLines, MarkLines } from "@/components/lesson-figures/code-lines";
import { rich } from "@/components/lesson-figures/figures";
import { MARK_ON, Mark, Reveal, SceneStepper, Swap, inStepRange, useSceneStep } from "@/components/lesson-figures/scene-stepper";
import type { Scene } from "@/components/lesson-figures/scene-stepper";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

const PILL = "inline-flex items-center gap-1 rounded-sm px-1.5 py-px text-[0.78rem] font-bold leading-snug";
const MONO = "font-mono";
const PILL_SERVER = `${PILL} bg-accent text-surface dark:bg-accent-dark dark:text-background-dark`;
const PILL_GRAY = `${PILL} bg-surface-2 text-foreground dark:bg-surface-2-dark dark:text-foreground-dark`;
const PILL_BAD = `${PILL} bg-destructive text-surface dark:bg-destructive-dark dark:text-background-dark`;

// 작은 글 안의 코드 칩은 둘레 글자 크기에 맞춘다.
const SMALL_CODE = "leading-5 [&_code]:align-baseline! [&_code]:leading-none! [&_code]:text-[0.95em]!";

const HOST = "127.0.0.1:8000";

// ---------- 공통 조각 ----------

function Browser({ url, children }: { url: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 border-2 border-foreground bg-background dark:border-foreground-dark dark:bg-background-dark">
      <div className="flex min-w-0 items-center gap-2 border-b border-line px-2.5 py-1.5 dark:border-line-dark">
        <Globe className={`h-3.5 w-3.5 shrink-0 ${MUTED}`} aria-hidden="true" />
        <span className="min-w-0 flex-1 font-mono text-label [overflow-wrap:anywhere]">{url}</span>
      </div>
      <div className="relative min-h-[7rem] px-3 pt-2.5 pb-9 text-label">{children}</div>
    </div>
  );
}

function Wait({ children }: { children: ReactNode }) {
  return <p className={`text-label ${MUTED}`}>{children}</p>;
}

function Corner({ children }: { children: ReactNode }) {
  return <span className="absolute right-2 bottom-2">{children}</span>;
}

function Lane({ side, title, sub, children }: { side: "server" | "client"; title: string; sub: string; children: ReactNode }) {
  const server = side === "server";
  return (
    <div
      className={`flex min-w-0 flex-col gap-2.5 border-2 p-2.5 ${
        server
          ? "border-accent bg-accent/8 dark:border-accent-dark dark:bg-accent-dark/12"
          : "border-action bg-action/8 dark:border-action-dark dark:bg-action-dark/12"
      }`}
    >
      <p
        className={`flex flex-wrap items-baseline gap-x-2 text-label font-extrabold ${
          server ? "text-accent dark:text-accent-dark" : "text-action dark:text-action-dark"
        }`}
      >
        {title}
        <span className={`text-[0.8rem] font-medium ${SMALL_CODE} ${MUTED}`}>{rich(sub)}</span>
      </p>
      {children}
    </div>
  );
}

function Box({ head, children }: { head?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 border border-line bg-surface px-2.5 py-2 text-label dark:border-line-dark dark:bg-surface-dark">
      {head ? <div className={`mb-1 flex flex-wrap items-center gap-1.5 text-[0.8rem] ${MUTED}`}>{head}</div> : null}
      {children}
    </div>
  );
}

// 파일 코드가 든 장면은 위아래로 쌓아 코드가 전체 폭을 쓰게 한다. 코드가 없는 장면만 pair로 나란히 둔다.
function Lanes({ pair = false, children }: { pair?: boolean; children: ReactNode }) {
  return (
    <div className={`grid grid-cols-1 gap-3 ${pair ? "@xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}`}>{children}</div>
  );
}

function Column({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-3">{children}</div>;
}

// uv run fastapi dev를 띄운 터미널.
function Terminal({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0 border border-foreground/40 bg-surface-2 px-2.5 py-2 dark:border-foreground-dark/40 dark:bg-surface-2-dark">
      <p className={`mb-1 flex items-center gap-1.5 text-[0.8rem] font-bold ${MUTED}`}>
        <SquareTerminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        터미널
      </p>
      <div className="flex flex-col gap-0.5 font-mono text-[0.82rem] leading-relaxed [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}

function RequestBox({ children }: { children: ReactNode }) {
  return (
    <Box
      head={
        <>
          <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          받은 요청
        </>
      }
    >
      <CodeLines>{children}</CodeLines>
    </Box>
  );
}

function ResponseBox({ children }: { children: ReactNode }) {
  return (
    <Box
      head={
        <>
          <Reply className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          돌려준 응답
        </>
      }
    >
      <CodeLines>{children}</CodeLines>
    </Box>
  );
}

// ---------- 경로 표: app에 걸린 주소와 함수 ----------

type Route = { method: string; path: string; fn: string; show?: string; mark?: string };

const ROUTES: Route[] = [
  { method: "GET", path: "/", fn: "root" },
  { method: "GET", path: "/ping", fn: "check_server" },
  { method: "GET", path: "/items/{item_id}", fn: "read_item" },
];

// rows의 show는 그 줄이 보이기 시작하는 단계, mark는 노랑을 칠할 단계.
function RouteTable({ rows }: { rows: Route[] }) {
  const step = useSceneStep();
  return (
    <div className="min-w-0">
      <p className={`mb-0.5 text-[0.78rem] ${MUTED}`}>경로 표: 주소마다 걸린 함수</p>
      <ul className="flex flex-col font-mono text-[0.82rem]">
        {rows.map((r) => {
          const shown = r.show ? inStepRange(r.show, step) : true;
          const lit = shown && r.mark ? inStepRange(r.mark, step) : false;
          return (
            <li
              key={r.path}
              className={`flex min-h-8 flex-wrap items-center gap-x-1.5 border-t border-line/60 px-1.5 py-1 transition-opacity duration-350 motion-reduce:transition-none dark:border-line-dark/60 ${
                shown ? "" : "opacity-0"
              } ${lit ? MARK_ON : ""}`}
            >
              <span className={lit ? "" : MUTED}>{r.method}</span>
              <span>{r.path}</span>
              <ArrowRight className={`h-3.5 w-3.5 shrink-0 ${lit ? "" : MUTED}`} aria-hidden="true" />
              <span className="font-bold">{r.fn}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function routes(marks: [string?, string?, string?], shows?: [string?, string?, string?]): Route[] {
  return ROUTES.map((r, i) => ({ ...r, mark: marks[i], show: shows?.[i] }));
}

// ---------- 장면 1. 서버 켜기 ----------

function SceneBoot() {
  return (
    <Lanes>
      <Column>
        <Terminal>
          <span>
            <Mark on="0" tight>uv run fastapi dev</Mark>
          </span>
          <Reveal show="1-">
            <Mark on="1" tight>Using import string: main:app</Mark>
          </Reveal>
          <Reveal show="4-">
            <Mark on="4" tight>{`Uvicorn running on http://${HOST}`}</Mark>
          </Reveal>
        </Terminal>
        <Reveal show="1-">
          <Box head={<span className={MONO}>main.py</span>}>
            <CodeBlock>
              <Mark on="1" tight>{'app = FastAPI(title="상품 API")'}</Mark>
              {"\n\n"}
              <Mark on="2" tight>{"@app.get('/ping')"}</Mark>
              {"\n"}
              <Mark on="2" tight>{"def check_server():"}</Mark>
              {'\n  return {"status" : "pong"}\n\n'}
              <Mark on="3" tight>{"app.include_router(items_router)"}</Mark>
            </CodeBlock>
          </Box>
        </Reveal>
        <Reveal show="3-">
          <Box head={<span className={MONO}>routers/items.py</span>}>
            <CodeBlock>
              <MarkLines
                on="3"
                text={[
                  "router = APIRouter(prefix=\"/items\", tags=['상품'])",
                  "",
                  '@router.get("/{item_id}")',
                  "def read_item(item_id : int, q: str | None = None):",
                  '  return {"item_id" : item_id, "q" : q}',
                ].join("\n")}
              />
            </CodeBlock>
          </Box>
        </Reveal>
      </Column>
      <Lane side="server" title="서버" sub="Uvicorn 위에서 도는 FastAPI 앱 `app`">
        <Swap show="0">
          <Wait>아직 켜지지 않았어요.</Wait>
        </Swap>
        <Swap show="1">
          <Wait>{rich("`main.py`에서 `app`을 찾았어요. 아직 걸린 주소는 없어요.")}</Wait>
        </Swap>
        <Swap show="2-">
          <Box>
            <RouteTable rows={routes(["2", "2", "3"], [undefined, undefined, "3-"])} />
          </Box>
        </Swap>
        <Swap show="4-">
          <p className="flex flex-wrap items-center gap-1.5 text-label font-semibold">
            <span className={`${MONO} ${PILL_SERVER}`}>{HOST}</span>
            에서 요청을 기다리는 중이에요.
          </p>
        </Swap>
      </Lane>
    </Lanes>
  );
}

// ---------- 장면 2. /ping 한 바퀴 ----------

function ScenePing() {
  return (
    <Lanes>
      <Lane side="client" title="브라우저" sub="주소를 치는 곳">
        <Browser
          url={
            <>
              {HOST}
              <Mark on="0" tight>/ping</Mark>
            </>
          }
        >
          <Swap show="0-3">
            <Wait>서버의 답을 기다리는 중이에요.</Wait>
          </Swap>
          <Swap show="4-">
            <CodeLines>
              <Mark on="4" tight>{'{"status":"pong"}'}</Mark>
            </CodeLines>
            <Corner>
              <span className={`${MONO} ${PILL_SERVER}`}>200 OK</span>
            </Corner>
          </Swap>
        </Browser>
      </Lane>
      <Lane side="server" title="서버" sub="FastAPI가 함수를 찾아 돌리는 곳">
        <Swap show="0">
          <Wait>아직 받은 요청이 없어요.</Wait>
        </Swap>
        <Reveal show="1-">
          <RequestBox>
            <Mark on="1" tight>GET /ping</Mark>
          </RequestBox>
        </Reveal>
        <Reveal show="2-">
          <Box>
            <RouteTable rows={routes([undefined, "2", undefined])} />
          </Box>
        </Reveal>
        <Reveal show="3-">
          <Box head={<span className={MONO}>main.py</span>}>
            <CodeBlock>
              {"@app.get('/ping')\ndef check_server():\n  "}
              <Mark on="3" tight>{'return {"status" : "pong"}'}</Mark>
            </CodeBlock>
          </Box>
        </Reveal>
        <Reveal show="4-">
          <ResponseBox>
            <Mark on="4" tight>200 OK</Mark>
            {"\ncontent-type: application/json\n\n"}
            {'{"status":"pong"}'}
          </ResponseBox>
        </Reveal>
        <Reveal show="4-">
          <Terminal>
            <span>{'"GET /ping HTTP/1.1" 200 OK'}</span>
          </Terminal>
        </Reveal>
      </Lane>
    </Lanes>
  );
}

// ---------- 장면 3. /items/123?q=abc ----------

function UrlPart({ text, name, term, mark, gone }: { text: string; name: string; term?: string; mark: string; gone?: boolean }) {
  return (
    <span className="flex min-w-0 flex-col items-start gap-0.5">
      <Mark on={mark}>
        <span className={`${MONO} text-body font-bold ${gone ? `line-through ${MUTED}` : ""}`}>{text}</span>
      </Mark>
      <span className="text-[0.78rem] leading-snug font-semibold">{name}</span>
      {term ? <span className={`text-[0.75rem] leading-snug ${MUTED}`}>{term}</span> : null}
    </span>
  );
}

function UrlParts() {
  const step = useSceneStep();
  return (
    <Box head="주소를 조각으로 나누면">
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <UrlPart text="/items" name="라우터의 prefix" mark="0-1" />
        <UrlPart text="/123" name="경로 매개변수" term="Path Parameter" mark="0,2" />
        <UrlPart text="?q=abc" name="쿼리 매개변수" term="Query Parameter" mark="0,2,4" gone={step >= 4} />
      </div>
    </Box>
  );
}

function ItemValues() {
  const step = useSceneStep();
  const noQuery = step >= 4;
  return (
    <Box head="함수에 들어가는 값">
      <div className="flex flex-col gap-1">
        <p className="flex flex-wrap items-center gap-1.5">
          <span className={`${MONO} font-bold`}>item_id</span>
          <span className={`${MONO} ${PILL_GRAY}`}>&quot;123&quot;</span>
          <ArrowRight className={`h-3.5 w-3.5 shrink-0 ${MUTED}`} aria-hidden="true" />
          <Mark on="2">
            <span className={MONO}>123</span>
          </Mark>
          <span className={`${MONO} ${PILL_SERVER}`}>int</span>
        </p>
        <p className="flex flex-wrap items-center gap-1.5">
          <span className={`${MONO} font-bold`}>q</span>
          <Mark on="2,4">
            <span className={MONO}>{noQuery ? "None" : '"abc"'}</span>
          </Mark>
          {noQuery ? <span className={PILL_GRAY}>주소에 없어서 기본값</span> : null}
        </p>
        {step >= 3 ? (
          <CodeLines>
            <Mark on="3-4" tight>{noQuery ? "read_item(123, None)" : 'read_item(123, "abc")'}</Mark>
          </CodeLines>
        ) : null}
      </div>
    </Box>
  );
}

function SceneItems() {
  return (
    <Lanes>
      <Lane side="client" title="브라우저" sub="주소를 치는 곳">
        <Browser
          url={
            <>
              {HOST}/items/123
              <Swap show="0-3" inline>?q=abc</Swap>
            </>
          }
        >
          <Swap show="0-2">
            <Wait>서버의 답을 기다리는 중이에요.</Wait>
          </Swap>
          <Swap show="3">
            <CodeLines>
              <Mark on="3" tight>{'{"item_id":123,"q":"abc"}'}</Mark>
            </CodeLines>
          </Swap>
          <Swap show="4">
            <CodeLines>
              {'{"item_id":123,"q":'}
              <Mark on="4" tight>null</Mark>
              {"}"}
            </CodeLines>
          </Swap>
        </Browser>
        <UrlParts />
      </Lane>
      <Lane side="server" title="서버" sub="`read_item`이 도는 곳">
        <Swap show="0">
          <Wait>아직 받은 요청이 없어요.</Wait>
        </Swap>
        <Reveal show="1-">
          <Box>
            <RouteTable rows={routes([undefined, undefined, "1"])} />
          </Box>
        </Reveal>
        <Reveal show="1-">
          <Box head={<span className={MONO}>routers/items.py</span>}>
            <CodeBlock>
              {"router = APIRouter("}
              <Mark on="1" tight>{'prefix="/items"'}</Mark>
              {", tags=['상품'])\n\n"}
              <Mark on="1" tight>{'@router.get("/{item_id}")'}</Mark>
              {"\ndef read_item("}
              <Mark on="2" tight>item_id : int</Mark>
              {", "}
              <Mark on="2,4" tight>q: str | None = None</Mark>
              {"):\n  "}
              <Mark on="3" tight>{'return {"item_id" : item_id, "q" : q}'}</Mark>
            </CodeBlock>
          </Box>
        </Reveal>
        <Reveal show="2-">
          <ItemValues />
        </Reveal>
      </Lane>
    </Lanes>
  );
}

// ---------- 장면 4. /items/abc ----------

const BAD_REQ = ["GET /items/abc", "GET /items/abc", "GET /items/abc", "GET /nope", "POST /ping"];

function CheckRow({ label, state }: { label: ReactNode; state: "ok" | "bad" | "skip" | "wait" }) {
  return (
    <li className={`flex min-h-7 flex-wrap items-center gap-1.5 ${state === "skip" || state === "wait" ? MUTED : ""}`}>
      {state === "ok" ? (
        <Check className="h-4 w-4 shrink-0 text-accent dark:text-accent-dark" aria-hidden="true" />
      ) : state === "bad" ? (
        <X className="h-4 w-4 shrink-0 text-destructive dark:text-destructive-dark" aria-hidden="true" />
      ) : (
        <i className="inline-block h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span className={state === "bad" ? `${MARK_ON} rounded-sm px-0.5` : ""}>{label}</span>
      {state === "ok" ? <span className="sr-only">통과</span> : null}
      {state === "bad" ? <span className="sr-only">걸림</span> : null}
    </li>
  );
}

// FastAPI가 요청을 받으면 순서대로 보는 세 가지. 어디서 걸리느냐에 따라 상태 코드가 달라진다.
function Checks() {
  const step = useSceneStep();
  const path = step === 3 ? "bad" : "ok";
  const method = step === 3 ? "skip" : step === 4 ? "bad" : "ok";
  const type = step >= 3 ? "skip" : step === 0 ? "wait" : "bad";
  return (
    <Box head="FastAPI가 차례로 보는 것">
      <ul className="flex flex-col">
        <CheckRow label="맞는 경로가 있나" state={path} />
        <CheckRow label="메서드가 맞나" state={method} />
        <CheckRow label={rich("값을 타입 힌트대로 바꿀 수 있나")} state={type} />
      </ul>
      <p className="mt-1 flex flex-wrap items-center gap-1.5">
        {step === 0 ? <span className={PILL_GRAY}>같은 함수 read_item을 찾음</span> : null}
        {step === 1 || step === 2 ? <span className={PILL_BAD}>함수는 실행되지 않음</span> : null}
        {step === 2 ? <span className={`${MONO} ${PILL_BAD}`}>422</span> : null}
        {step === 3 ? <span className={`${MONO} ${PILL_BAD}`}>404</span> : null}
        {step === 4 ? <span className={`${MONO} ${PILL_BAD}`}>405</span> : null}
      </p>
    </Box>
  );
}

function BadTable() {
  const step = useSceneStep();
  const marks: [string?, string?, string?] = step <= 2 ? [undefined, undefined, "0-2"] : step === 4 ? [undefined, "4", undefined] : [];
  return (
    <Box>
      <RouteTable rows={routes(marks)} />
    </Box>
  );
}

function BadClient() {
  const step = useSceneStep();
  const [method, path] = (BAD_REQ[step] ?? BAD_REQ[0]).split(" ");
  return (
    <>
      <Box
        head={
          <>
            <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            보낸 요청
          </>
        }
      >
        <CodeLines>
          {step === 4 ? <Mark on="4" tight>{method}</Mark> : method}{" "}
          <Mark on="0,3" tight>{path}</Mark>
        </CodeLines>
      </Box>
      <Box
        head={
          <>
            <Reply className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            받은 응답
          </>
        }
      >
        {step <= 1 ? <Wait>서버의 답을 기다리는 중이에요.</Wait> : null}
        {step === 2 ? (
          <>
            <p className="mb-1">
              <span className={`${MONO} ${PILL_BAD}`}>422 Unprocessable Content</span>
            </p>
            <CodeLines>
              {'{"detail":[{\n "type":"int_parsing",\n "loc":["path","item_id"],\n "msg":"Input should be a valid integer, unable to parse string as an integer",\n '}
              <Mark on="2" tight>{'"input":"abc"'}</Mark>
              {"}]}"}
            </CodeLines>
          </>
        ) : null}
        {step === 3 ? (
          <>
            <p className="mb-1">
              <span className={`${MONO} ${PILL_BAD}`}>404</span>
            </p>
            <CodeLines>
              <Mark on="3" tight>{'{"detail":"Not Found"}'}</Mark>
            </CodeLines>
          </>
        ) : null}
        {step === 4 ? (
          <>
            <p className="mb-1">
              <span className={`${MONO} ${PILL_BAD}`}>405</span>
            </p>
            <CodeLines>
              <Mark on="4" tight>{'{"detail":"Method Not Allowed"}'}</Mark>
            </CodeLines>
          </>
        ) : null}
      </Box>
    </>
  );
}

function SceneBad() {
  return (
    <Lanes pair>
      <Lane side="client" title="브라우저" sub="요청을 보내는 쪽">
        <BadClient />
      </Lane>
      <Lane side="server" title="서버" sub="요청을 걸러 내는 곳">
        <BadTable />
        <Checks />
        <Swap show="0-2">
          <Box head="바꿔 보려는 값">
            <p className="flex flex-wrap items-center gap-1.5">
              <span className={`${MONO} font-bold`}>item_id : int</span>
              <Mark on="1">
                <span className={MONO}>&quot;abc&quot;</span>
              </Mark>
              <Reveal show="1-" inline>
                <span className={PILL_BAD}>숫자로 못 바꿈</span>
              </Reveal>
            </p>
          </Box>
        </Swap>
      </Lane>
    </Lanes>
  );
}

// ---------- 장면 5. /docs가 저절로 ----------

function DocsOp({ path, name, mark, tryIt }: { path: string; name: string; mark?: string; tryIt?: boolean }) {
  const body = (
    <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 border border-accent/60 bg-accent/8 px-1.5 py-1 dark:border-accent-dark/60 dark:bg-accent-dark/12">
      <span className={`${MONO} ${PILL_SERVER}`}>GET</span>
      <span className={`${MONO} font-bold [overflow-wrap:anywhere]`}>{path}</span>
      <span className={MUTED}>{name}</span>
      {tryIt ? (
        <Reveal show="4-" inline>
          <span className={`inline-flex min-h-7 items-center rounded-sm px-2 text-[0.78rem] font-bold ${MARK_ON}`}>Try it out</span>
        </Reveal>
      ) : null}
    </span>
  );
  return mark ? (
    <Mark on={mark} className="block">
      {body}
    </Mark>
  ) : (
    body
  );
}

function SceneDocs() {
  return (
    <Lanes>
      <Lane side="server" title="서버" sub="코드에서 설명서를 만드는 곳">
        <Box head="코드에 이미 적어 둔 것">
          <CodeBlock>
            <Mark on="0" tight>{'app = FastAPI(title="상품 API")'}</Mark>
            {"\n\n"}
            <Mark on="0" tight>{"router = APIRouter(prefix=\"/items\", tags=['상품'])"}</Mark>
            {"\n\n"}
            <Mark on="0" tight>{'@router.get("/{item_id}")'}</Mark>
            {"\ndef read_item("}
            <Mark on="0,2" tight>item_id : int</Mark>
            {", "}
            <Mark on="0,2" tight>q: str | None = None</Mark>
            {"):"}
          </CodeBlock>
        </Box>
        <Reveal show="1-">
          <Box head={<span className={MONO}>/openapi.json</span>}>
            <CodeLines>
              <Mark on="1" tight>{'"openapi": "3.1.0"'}</Mark>
              {"\n"}
              <Mark on="1" tight>{'"title": "상품 API"'}</Mark>
            </CodeLines>
            <Reveal show="2-">
              <ul className="mt-1.5 flex flex-col gap-1.5 border-t border-line/60 pt-1.5 dark:border-line-dark/60">
                <li className="flex flex-wrap items-center gap-1.5">
                  <span className={`${MONO} font-bold`}>item_id</span>
                  <span className={`${MONO} ${PILL_GRAY}`}>in: path</span>
                  <span className={`${MONO} ${PILL_GRAY}`}>required: true</span>
                  <span className={`${MONO} ${PILL_GRAY}`}>integer</span>
                </li>
                <li className="flex flex-wrap items-center gap-1.5">
                  <span className={`${MONO} font-bold`}>q</span>
                  <span className={`${MONO} ${PILL_GRAY}`}>in: query</span>
                  <span className={`${MONO} ${PILL_GRAY}`}>required: false</span>
                </li>
              </ul>
            </Reveal>
          </Box>
        </Reveal>
      </Lane>
      <Lane side="client" title="브라우저" sub="설명서를 보는 곳">
        <Browser
          url={
            <>
              {HOST}
              <Mark on="3" tight>/docs</Mark>
            </>
          }
        >
          <Swap show="0-2">
            <Wait>아직 열지 않았어요.</Wait>
          </Swap>
          <Swap show="3-">
            <div className="flex flex-col gap-1.5">
              <p className="text-body font-bold">
                <Mark on="3">상품 API</Mark>
              </p>
              <p className={`${MONO} text-[0.8rem] font-bold`}>default</p>
              <DocsOp path="/" name="Root" />
              <DocsOp path="/ping" name="Check Server" />
              <p className="mt-1 text-[0.8rem] font-bold">
                <Mark on="3">상품</Mark>
              </p>
              <DocsOp path="/items/{item_id}" name="Read Item" tryIt />
            </div>
            <Corner>
              <span className={PILL_GRAY}>Swagger UI</span>
            </Corner>
          </Swap>
        </Browser>
      </Lane>
    </Lanes>
  );
}

// ---------- 장면 목록과 설명 글 ----------

const SCENES: Scene[] = [
  {
    title: "서버 켜기",
    captions: [
      "터미널에서 `uv run fastapi dev`를 쳐요. Next.js의 `npm run dev`처럼 개발용 서버를 켜는 명령이에요.",
      "`Using import string: main:app`이 찍혀요. `main.py` 안의 `app`을 찾았다는 뜻이에요. `app = FastAPI(...)`로 만든 이 `app`이 API 전체예요.",
      "`@app.get('/ping')`은 바로 아래 함수를 `GET /ping`에 걸어 두는 **경로 동작 데코레이터(Path Operation Decorator)**예요. `GET /`에는 `root`, `GET /ping`에는 `check_server`가 걸려요.",
      "`app.include_router(items_router)`가 `routers/items.py`의 **라우터(APIRouter)**를 붙여요. 표에 `GET /items/{item_id}`와 `read_item`이 더해져요.",
      "`Uvicorn running on http://127.0.0.1:8000`이 찍히면 준비 끝이에요. **Uvicorn**은 요청을 받는 서버 프로그램이고, FastAPI는 그 위에서 도는 앱이에요.",
    ],
    render: () => <SceneBoot />,
  },
  {
    title: "/ping 한 바퀴",
    captions: [
      "브라우저 주소창에 `127.0.0.1:8000/ping`을 쳐요.",
      "브라우저가 `GET /ping` 요청을 보내요. 주소창에 친 주소는 늘 `GET`이에요.",
      "FastAPI가 경로 표에서 메서드와 경로가 둘 다 맞는 줄을 찾아요. `check_server`예요.",
      '`check_server()`가 돌고 파이썬 dict `{"status" : "pong"}`을 돌려줘요.',
      'FastAPI가 dict를 JSON으로 바꿔 보내요. 상태 코드는 `200 OK`, `content-type`은 `application/json`이에요. 터미널에는 `"GET /ping HTTP/1.1" 200 OK`가 찍혀요.',
    ],
    render: () => <ScenePing />,
  },
  {
    title: "/items/123?q=abc",
    captions: [
      "이번 주소는 세 조각이에요. `/items`는 라우터의 `prefix`, `123`은 **경로 매개변수(Path Parameter)**, `?` 뒤의 `q=abc`는 **쿼리 매개변수(Query Parameter)**예요.",
      '`prefix="/items"`와 `"/{item_id}"`가 이어져 `GET /items/{item_id}`가 돼요. 이 주소에 걸린 함수는 `read_item`이에요.',
      '주소에서 온 값은 글자 "123"이에요. 매개변수에 `item_id : int`라고 **타입 힌트(Type Hint)**를 적어 둬서 FastAPI가 숫자 123으로 바꿔 줘요.',
      '`read_item(123, "abc")`가 돌고, 돌려준 dict가 `{"item_id":123,"q":"abc"}`로 와요. 123에 따옴표가 없어요. 숫자예요.',
      "`?q=abc`를 빼고 보내면 `q`는 기본값 `None`이에요. 파이썬의 `None`은 JSON에서 `null`이 돼요.",
    ],
    render: () => <SceneItems />,
  },
  {
    title: "/items/abc",
    captions: [
      "숫자 자리에 글자를 넣어 `/items/abc`를 보내요. 경로와 메서드는 맞아서 같은 함수 `read_item`을 찾아요.",
      '그런데 "abc"는 `int`로 바꿀 수 없어요. 이 **유효성 검사(Validation)**에서 걸리면 함수는 실행되지 않아요.',
      "FastAPI가 대신 `422 Unprocessable Content`를 돌려줘요. `loc`이 어디가 틀렸는지(`path`의 `item_id`), `input`이 받은 값을 알려 줘요.",
      '비교해 봐요. `/nope`는 맞는 주소가 표에 없어요. 그래서 `404`, `{"detail":"Not Found"}`예요.',
      '`POST /ping`은 주소는 있는데 걸린 메서드가 `GET`뿐이에요. 그래서 `405`, `{"detail":"Method Not Allowed"}`예요.',
    ],
    render: () => <SceneBad />,
  },
  {
    title: "/docs가 저절로",
    captions: [
      "지금까지 코드에 적은 것을 다시 봐요. 제목, 묶음 이름(`tags`), 데코레이터의 주소, 매개변수의 타입 힌트예요.",
      "FastAPI는 이것들을 모아 `/openapi.json`을 만들어요. API를 설명하는 표준 형식 **OpenAPI** 3.1.0 문서예요.",
      "매개변수도 들어 있어요. `item_id`는 경로에 있고 꼭 필요한 정수, `q`는 쿼리에 있고 없어도 돼요. 타입 힌트와 기본값에서 나온 내용이에요.",
      "`/docs`를 열면 이 문서를 화면으로 그린 **Swagger UI**가 보여요. 제목은 상품 API, 묶음 `default`와 `상품` 아래에 주소가 나열돼요.",
      "주소를 펼쳐 Try it out을 누르면 값을 넣고 바로 요청을 보내 볼 수 있어요. 설명서를 따로 쓴 적은 없어요.",
    ],
    render: () => <SceneDocs />,
  },
];

export function FastapiRequestScenes() {
  return (
    <div className="my-6">
      <div className={`not-prose mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.8rem] ${MUTED}`}>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-3 w-3 bg-accent dark:bg-accent-dark" aria-hidden="true" />
          파랑은 서버(FastAPI)에서 일어나는 일
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-3 w-3 bg-action dark:bg-action-dark" aria-hidden="true" />
          주황은 브라우저에서 일어나는 일
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-3 w-3 bg-warn dark:bg-warn-dark" aria-hidden="true" />
          노랑은 지금 보고 있는 곳
        </span>
      </div>
      <SceneStepper scenes={SCENES} label="39회차 장면 고르기" />
    </div>
  );
}
