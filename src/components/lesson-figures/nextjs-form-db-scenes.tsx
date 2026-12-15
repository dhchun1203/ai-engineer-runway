"use client";

// 37회차(36회차 my-blog에 이어서: 글 작성 폼, DB 확인 주소, 오류 화면, next/image) 2절의 장면 그림.
// 공용 틀 SceneStepper 위에 장면 그림만 그린다. 파랑(accent)은 서버에서 일어나는 일, 주황(action)은 브라우저에서
// 일어나는 일, 노랑(warn)은 지금 보고 있는 곳이다. DB는 서버 바깥의 회색 상자로 그린다.
// 주소, 화면 글자, 시간(37ms, 2,089ms), 바이트 수, 상태 코드, 터미널 글은 공유 노트 c37-measurements.md의
// 실측값 그대로다(맥 크롬, Next 16.5.1, pg 8.23.1, 개발 모드).

import type { ReactNode } from "react";
import {
  CircleAlert,
  Database,
  File as FileIcon,
  Folder,
  Globe,
  Image as ImageIcon,
  Lock,
  PowerOff,
  Send,
  SquareTerminal,
  Ticket,
} from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";
import { Mark, Reveal, SceneStepper, Swap, useSceneStep } from "@/components/lesson-figures/scene-stepper";
import type { Scene } from "@/components/lesson-figures/scene-stepper";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const LINK = "text-accent underline dark:text-accent-dark";

const PILL = "inline-flex items-center gap-1 rounded-sm px-1.5 py-px text-[0.78rem] font-bold leading-snug";
const MONO = "font-mono";
const PILL_SERVER = `${PILL} bg-accent text-surface dark:bg-accent-dark dark:text-background-dark`;
const PILL_CLIENT = `${PILL} bg-action text-surface dark:bg-action-dark dark:text-background-dark`;
const PILL_MARK = `${PILL} bg-warn/25 text-foreground ring-1 ring-warn dark:bg-warn-dark/25 dark:text-foreground-dark dark:ring-warn-dark`;
const PILL_GRAY = `${PILL} bg-surface-2 text-foreground dark:bg-surface-2-dark dark:text-foreground-dark`;
const PILL_BAD = `${PILL} bg-destructive text-surface dark:bg-destructive-dark dark:text-background-dark`;

// ---------- 공통 조각 ----------

function Browser({ url, children }: { url: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 border-2 border-foreground bg-background dark:border-foreground-dark dark:bg-background-dark">
      <div className="flex min-w-0 items-center gap-2 border-b border-line px-2.5 py-1.5 dark:border-line-dark">
        <Globe className={`h-3.5 w-3.5 shrink-0 ${MUTED}`} aria-hidden="true" />
        <span className="min-w-0 flex-1 font-mono text-label [overflow-wrap:anywhere]">{url}</span>
      </div>
      <div className="relative min-h-[9.5rem] px-3 pt-2.5 pb-9 text-label">{children}</div>
    </div>
  );
}

// 37회차 메뉴: 36회차 세 개에 "글 작성"이 더해졌다. marks는 [홈, 글 목록, 소개, 글 작성]에 노랑을 칠할 단계.
function Nav({ marks }: { marks?: [string, string, string, string] }) {
  const items = ["홈", "글 목록", "소개", "글 작성"];
  const on = marks ?? ["99", "99", "99", "99"];
  return (
    <p className="mb-1.5 border-b border-dashed border-line pb-1.5 dark:border-line-dark">
      {items.map((name, i) => (
        <span key={name}>
          {i > 0 ? <span className={MUTED}> | </span> : null}
          <Mark on={on[i]}>
            <span className={LINK}>{name}</span>
          </Mark>
        </span>
      ))}
    </p>
  );
}

function Wait({ children }: { children: ReactNode }) {
  return <p className={`text-label ${MUTED}`}>{children}</p>;
}

function Title({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-body font-bold">{children}</p>;
}

function Corner({ children }: { children: ReactNode }) {
  return <span className="absolute right-2 bottom-2">{children}</span>;
}

type TreeRow = { name: string; depth: number; dir?: boolean; mark?: string; extra?: ReactNode };

function Tree({ rows, label }: { rows: TreeRow[]; label: string }) {
  return (
    <ul
      aria-label={label}
      className="flex min-w-0 flex-col gap-0.5 border border-line bg-surface px-2.5 py-2 dark:border-line-dark dark:bg-surface-dark"
    >
      {rows.map((r, i) => {
        const Icon = r.dir ? Folder : FileIcon;
        const body = <span className={`font-mono text-label ${r.dir ? "font-bold" : ""}`}>{r.name}</span>;
        return (
          <li
            key={`${r.name}-${i}`}
            style={{ marginLeft: `${r.depth * 1.1}rem` }}
            className="flex min-h-8 min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 px-1 py-0.5"
          >
            <Icon className={`h-4 w-4 shrink-0 ${MUTED}`} aria-hidden="true" />
            {r.mark ? <Mark on={r.mark}>{body}</Mark> : body}
            {r.extra}
          </li>
        );
      })}
    </ul>
  );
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
        <span className={`text-[0.8rem] font-medium ${MUTED}`}>{rich(sub)}</span>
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

function FileHead({ path, pill }: { path: string; pill?: ReactNode }) {
  return (
    <>
      <span className={MONO}>{path}</span>
      {pill}
    </>
  );
}

function CodeLines({ children }: { children: ReactNode }) {
  return (
    <code className="block font-mono text-[0.82rem] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
      {children}
    </code>
  );
}

function Lanes({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">{children}</div>;
}

// npm run dev를 띄운 터미널. 서버의 console.log와 개발 모드 로그가 여기에 찍힌다.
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

// 기다림 막대. active 단계에서 ms 동안 차고, 그 뒤 단계에서는 꽉 차 있다. 움직임 줄이기면 바로 꽉 찬다.
function WaitBar({ active, ms }: { active: number; ms: number }) {
  const step = useSceneStep();
  return (
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-line dark:bg-line-dark">
      {step === active ? (
        <i
          key="run"
          style={{ transitionDuration: `${ms}ms` }}
          className="block h-full w-full bg-accent transition-[width] ease-linear starting:w-0 motion-reduce:transition-none dark:bg-accent-dark"
        />
      ) : (
        <i className={`block h-full bg-accent dark:bg-accent-dark ${step > active ? "w-full" : "w-0"}`} />
      )}
    </div>
  );
}

// 서버 함수를 부를 수 있는 표. 함수 코드 대신 이것이 브라우저로 넘어간다.
function ActionTicket({ children }: { children: ReactNode }) {
  return (
    <span className={`${PILL_MARK} font-sans`}>
      <Ticket className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {children}
    </span>
  );
}

// ---------- 글 작성 폼 ----------

type FormState = {
  title?: string;
  content?: string;
  // 공백만 넣은 칸. 눈에 보이게 점선 자리로 그린다.
  blank?: boolean;
  pending?: boolean;
  message?: string;
  bubble?: boolean;
  markButton?: boolean;
};

function Field({ label, value, blank, tall }: { label: string; value?: string; blank?: boolean; tall?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className={`text-[0.75rem] ${MUTED}`}>{label}</span>
      <span
        className={`flex min-w-0 border border-line bg-surface px-2 py-1 dark:border-line-dark dark:bg-surface-dark ${
          tall ? "min-h-14 items-start" : "min-h-8 items-center"
        }`}
      >
        {blank ? (
          <span className={`font-mono text-[0.78rem] ${MUTED}`}>(공백만)</span>
        ) : (
          <span className="[overflow-wrap:anywhere]">{value ?? ""}</span>
        )}
      </span>
    </div>
  );
}

function PostFormView({ title, content, blank, pending, message, bubble, markButton }: FormState) {
  return (
    <div className="mt-1 flex flex-col gap-2">
      <Field label="제목 칸" value={title} blank={blank} />
      {bubble ? (
        <span className="-mt-1 inline-flex w-fit items-center gap-1.5 border border-foreground/30 bg-surface px-2 py-1 text-[0.8rem] shadow-sm transition-[opacity,translate] duration-450 starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none dark:border-foreground-dark/30 dark:bg-surface-dark">
          <CircleAlert className="h-4 w-4 shrink-0 text-action dark:text-action-dark" aria-hidden="true" />
          이 입력란을 작성하세요.
        </span>
      ) : null}
      <Field label="내용 칸" value={content} blank={blank} tall />
      <span className="flex flex-wrap items-center gap-2">
        <Mark on={markButton ? "0-" : "99"}>
          <span
            className={`inline-flex min-h-9 items-center border-[1.5px] px-3.5 font-bold ${
              pending
                ? `border-line bg-surface-2 ${MUTED} opacity-70 dark:border-line-dark dark:bg-surface-2-dark`
                : "border-action bg-action text-surface dark:border-action-dark dark:bg-action-dark dark:text-background-dark"
            }`}
          >
            {pending ? "저장 중..." : "저장"}
          </span>
        </Mark>
        {pending ? <span className={`text-[0.78rem] ${MUTED}`}>눌리지 않음</span> : null}
      </span>
      {message ? <p className="font-semibold">{message}</p> : null}
    </div>
  );
}

// ---------- 장면 1. 글 작성 화면 ----------

function SceneOpenForm() {
  return (
    <Lanes>
      <Lane side="server" title="서버" sub="화면을 만들고 표를 건네는 곳">
        <Reveal show="1-">
          <Box head={<FileHead path="app/posts/new/page.tsx" pill={<span className={PILL_SERVER}>서버 컴포넌트</span>} />}>
            <CodeLines>{"<PostForm action={createPost} />"}</CodeLines>
          </Box>
        </Reveal>
        <Reveal show="2-">
          <Box head={<FileHead path="app/posts/action.ts" pill={<span className={`${MONO} ${PILL_SERVER}`}>&quot;use server&quot;</span>} />}>
            <CodeLines>{"createPost(_prev, formData)"}</CodeLines>
            <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span>브라우저로 보내는 것:</span>
              <ActionTicket>createPost를 부를 표</ActionTicket>
            </p>
          </Box>
        </Reveal>
      </Lane>
      <Lane side="client" title="브라우저" sub="내가 보는 화면">
        <Browser
          url={
            <>
              localhost:3000
              <Mark on="0" tight>/posts/new</Mark>
            </>
          }
        >
          <Nav marks={["99", "99", "99", "0"]} />
          <Swap show="0-3">
            <Wait>{rich("`app/posts/new/page.tsx`가 화면을 만드는 중이에요.")}</Wait>
          </Swap>
          <Swap show="4-">
            <PostFormView markButton />
          </Swap>
        </Browser>
        <Reveal show="3-">
          <Box head={<FileHead path="components/PostForm.tsx" pill={<span className={`${MONO} ${PILL_CLIENT}`}>&quot;use client&quot;</span>} />}>
            <CodeLines>{'useActionState(action, "")'}</CodeLines>
            <CodeLines>{"[state, formAction, pending]"}</CodeLines>
            <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span>받은 것:</span>
              <ActionTicket>createPost를 부를 표</ActionTicket>
            </p>
          </Box>
        </Reveal>
      </Lane>
    </Lanes>
  );
}

// ---------- 장면 2. 저장 누르기 ----------

function SaveForm() {
  const step = useSceneStep();
  if (step === 0) return <PostFormView bubble markButton />;
  if (step === 1) return <PostFormView title="첫 글" content="서버 액션으로 보냈어요" markButton />;
  return <PostFormView title="첫 글" content="서버 액션으로 보냈어요" pending markButton={step === 2} />;
}

function SceneSubmit() {
  return (
    <Lanes>
      <Lane side="client" title="브라우저" sub="저장을 누르는 곳">
        <Browser url="localhost:3000/posts/new">
          <Nav />
          <SaveForm />
          <Swap show="0">
            <Corner>
              <span className={PILL_GRAY}>보낸 요청 0개</span>
            </Corner>
          </Swap>
          <Swap show="2-">
            <Corner>
              <span className={`${MONO} ${PILL_CLIENT}`}>37ms</span>
            </Corner>
          </Swap>
        </Browser>
      </Lane>
      <Lane side="server" title="서버" sub="요청을 받는 곳">
        <Swap show="0-2">
          <Wait>아직 받은 요청이 없어요.</Wait>
        </Swap>
        <Reveal show="3-">
          <Box
            head={
              <>
                <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                브라우저가 보낸 요청
              </>
            }
          >
            <CodeLines>
              <Mark on="3" tight>POST /posts/new</Mark>
              {"\nNext-Action: ...\nContent-Type:\n  multipart/form-data"}
            </CodeLines>
          </Box>
        </Reveal>
        <Reveal show="3-">
          <Box>
            {rich("`Next-Action` 헤더를 보고 부를 함수를 찾아요.")}
            <span className="mt-1.5 flex">
              <ActionTicket>createPost</ActionTicket>
            </span>
          </Box>
        </Reveal>
      </Lane>
    </Lanes>
  );
}

// ---------- 장면 3. 서버 액션 실행 ----------

function ResultForm() {
  const step = useSceneStep();
  if (step <= 2) return <PostFormView title="첫 글" content="서버 액션으로 보냈어요" pending />;
  if (step === 3) return <PostFormView message="서버전송 완료" />;
  return <PostFormView message="제목과 내용을 입력하세요." />;
}

function SceneAction() {
  return (
    <Lanes>
      <Lane side="server" title="서버" sub="`createPost`가 도는 곳">
        <Box head={<FileHead path="app/posts/action.ts" pill={<span className={`${MONO} ${PILL_SERVER}`}>&quot;use server&quot;</span>} />}>
          <CodeLines>
            <Mark on="0" tight>2초 기다림</Mark>
          </CodeLines>
          <WaitBar active={0} ms={2000} />
        </Box>
        <Reveal show="1-">
          <Box head="값 꺼내고 검사">
            <CodeLines>
              <Mark on="1" tight>formData.get(...)</Mark>
              {"\n"}
              <Mark on="1,4" tight>.trim()</Mark>
            </CodeLines>
            <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Swap show="1-3" inline>
                <span className={PILL_GRAY}>&quot;첫 글&quot;</span> <span className={PILL_SERVER}>통과</span>
              </Swap>
              <Swap show="4" inline>
                <span className={`${MONO} ${PILL_GRAY}`}>&quot;&quot;</span> <span className={PILL_BAD}>빈 글자, 걸림</span>
              </Swap>
            </p>
          </Box>
        </Reveal>
        <Swap show="2-3">
          <Terminal>
            <span>
              <Mark on="2" tight>첫 글 서버 액션으로 보냈어요</Mark>
            </span>
            <Reveal show="3" inline>
              POST /posts/new 200 in 2.0s
            </Reveal>
          </Terminal>
        </Swap>
        <Reveal show="3-">
          <Box head="돌려주는 값">
            <CodeLines>
              <Swap show="3" inline>
                <Mark on="3" tight>&quot;서버전송 완료&quot;</Mark>
              </Swap>
              <Swap show="4" inline>
                <Mark on="4" tight>&quot;제목과 내용을 입력하세요.&quot;</Mark>
              </Swap>
            </CodeLines>
          </Box>
        </Reveal>
      </Lane>
      <Lane side="client" title="브라우저" sub="`state`를 보여 주는 곳">
        <Browser url="localhost:3000/posts/new">
          <Nav />
          <ResultForm />
          <Swap show="3">
            <Corner>
              <span className={`${MONO} ${PILL_SERVER}`}>2,089ms</span>
            </Corner>
          </Swap>
        </Browser>
        <Reveal show="3-">
          <Box>
            {rich("돌아온 값이 `state`에 들어가 버튼 아래에 보여요. 제목과 내용 칸은 비워져요.")}
          </Box>
        </Reveal>
      </Lane>
    </Lanes>
  );
}

// ---------- 장면 4. DB 확인 주소 ----------

function DbBox() {
  const step = useSceneStep();
  const off = step >= 5;
  return (
    <div
      className={`flex min-w-0 flex-col gap-1.5 border-2 border-foreground/50 bg-surface-2 p-2.5 text-label dark:border-foreground-dark/50 dark:bg-surface-2-dark ${
        off ? "border-dashed" : ""
      }`}
    >
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-extrabold">
        <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
        DB (Postgres)
        <span className={`text-[0.8rem] font-medium ${MUTED}`}>서버 바깥</span>
        {off ? (
          <span className={PILL_BAD}>
            <PowerOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            꺼짐
          </span>
        ) : null}
      </p>
      <Swap show="0-2">
        <Wait>아직 받은 질문이 없어요.</Wait>
      </Swap>
      <Swap show="3-4">
        <Box head="받은 질문">
          <CodeLines>
            <Mark on="3" tight>SELECT NOW() AS now</Mark>
          </CodeLines>
        </Box>
      </Swap>
      <Swap show="4">
        <Box head="돌려준 답">
          <CodeLines>
            <Mark on="4" tight>now = 2026-12-15T05:32:37.765Z</Mark>
          </CodeLines>
        </Box>
      </Swap>
    </div>
  );
}

function SceneDbCheck() {
  return (
    <Lanes>
      <div className="flex min-w-0 flex-col gap-3">
      <Lane side="client" title="브라우저" sub="주소를 여는 곳">
        <Browser
          url={
            <>
              localhost:3000
              <Mark on="0" tight>/api/db-check</Mark>
            </>
          }
        >
          <Swap show="0-3">
            <Wait>서버의 답을 기다리는 중이에요.</Wait>
          </Swap>
          <Swap show="4">
            <CodeLines>
              <Mark on="4" tight>{'{"now":"2026-12-15T05:32:37.765Z"}'}</Mark>
            </CodeLines>
            <Corner>
              <span className={`${MONO} ${PILL_SERVER}`}>200 application/json</span>
            </Corner>
          </Swap>
          <Swap show="5">
            <Wait>(본문 없음)</Wait>
            <Corner>
              <span className={`${MONO} ${PILL_BAD}`}>500</span>
            </Corner>
          </Swap>
        </Browser>
      </Lane>
        <Tree
          label="서버 쪽에 새로 생긴 파일"
          rows={[
            { name: "app/", depth: 0, dir: true },
            { name: "api/", depth: 1, dir: true, mark: "0" },
            { name: "db-check/", depth: 2, dir: true, mark: "0" },
            { name: "route.ts", depth: 3, mark: "0-1", extra: <span className={PILL_SERVER}>Route Handler</span> },
            { name: "lib/", depth: 0, dir: true },
            { name: "db.ts", depth: 1, mark: "2" },
          ]}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <Lane side="server" title="서버" sub="`GET` 함수가 도는 곳">
          <Reveal show="1-">
            <Box head={<FileHead path="app/api/db-check/route.ts" />}>
              <CodeLines>
                <Mark on="1" tight>await connection()</Mark>
                {"\n"}
                <Mark on="3" tight>pool.query(...)</Mark>
                {"\n"}
                <Mark on="4" tight>Response.json(...)</Mark>
              </CodeLines>
            </Box>
          </Reveal>
          <Reveal show="2-">
            <Box head={<FileHead path="lib/db.ts" pill={<span className={PILL_SERVER}>Connection Pool</span>} />}>
              <CodeLines>
                {'"server-only"\nDATABASE_URL\nssl: { ca: CA 인증서 }\nmax: 5'}
              </CodeLines>
            </Box>
          </Reveal>
          <Reveal show="5">
            <Terminal>
              <span>
                <Mark on="5" tight>AggregateError [ECONNREFUSED]</Mark>
              </span>
            </Terminal>
          </Reveal>
        </Lane>
        <Reveal show="3-4">
          <p className={`flex flex-wrap items-center justify-center gap-1.5 text-[0.8rem] font-semibold ${MUTED}`}>
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            CA 인증서로 확인한 TLS 연결
          </p>
        </Reveal>
        <DbBox />
      </div>
    </Lanes>
  );
}

// ---------- 장면 5. 오류가 나면 ----------

function SceneError() {
  return (
    <Lanes>
      <Browser
        url={
          <>
            localhost:3000
            <Mark on="0" tight>/posts/500</Mark>
          </>
        }
      >
        <Nav />
        <Swap show="0-2">
          <Wait>어느 파일이 이 주소를 맡을지 찾는 중이에요.</Wait>
        </Swap>
        <Swap show="3-">
          <Mark on="3">
            <span className="font-bold">오류가 발생했습니다.</span>
          </Mark>
          <p className="mt-1.5">
            <span className={LINK}>홈으로 돌아가기</span>
          </p>
          <Corner>
            <span className={`${MONO} ${PILL_SERVER}`}>200</span>
          </Corner>
        </Swap>
      </Browser>
      <Tree
        label="app/posts 폴더 구조"
        rows={[
          { name: "app/", depth: 0, dir: true },
          { name: "layout.tsx", depth: 1, extra: <Reveal show="3-" inline><span className={PILL_MARK}>메뉴는 그대로</span></Reveal> },
          { name: "posts/", depth: 1, dir: true },
          { name: "page.tsx", depth: 2 },
          {
            name: "loading.tsx",
            depth: 2,
            mark: "3",
            extra: <Reveal show="3-" inline><span className={PILL_GRAY}>그래서 200</span></Reveal>,
          },
          {
            name: "error.tsx",
            depth: 2,
            mark: "2-",
            extra: <Reveal show="2-" inline><span className={`${MONO} ${PILL_CLIENT}`}>&quot;use client&quot;</span></Reveal>,
          },
          { name: "new/", depth: 2, dir: true },
          { name: "[id]/", depth: 2, dir: true, mark: "0" },
          {
            name: "page.tsx",
            depth: 3,
            mark: "0-1",
            extra: <Reveal show="1-" inline><span className={`${MONO} ${PILL_BAD}`}>throw</span></Reveal>,
          },
        ]}
      />
    </Lanes>
  );
}

// ---------- 장면 6. 사진 줄이기 ----------

const PNG_BYTES = 284915;

function SizeBar({ label, bytes, kind, show }: { label: string; bytes: number; kind: "png" | "webp"; show: string }) {
  const pct = Math.max((bytes / PNG_BYTES) * 100, 1.2);
  return (
    <Reveal show={show}>
      <div className="flex flex-col gap-0.5">
        <span className="flex flex-wrap items-baseline justify-between gap-x-2 text-[0.8rem]">
          <span className={MONO}>{label}</span>
          <span className="font-bold">{bytes.toLocaleString("en-US")}바이트</span>
        </span>
        <span className="block h-3 bg-line dark:bg-line-dark">
          <i
            style={{ width: `${pct}%` }}
            className={`block h-full ${kind === "png" ? "bg-foreground/45 dark:bg-foreground-dark/45" : "bg-accent dark:bg-accent-dark"}`}
          />
        </span>
      </div>
    </Reveal>
  );
}

function Photo() {
  const step = useSceneStep();
  const square = step >= 5;
  return (
    <span className="relative mt-2 block w-[7.5rem]">
      {/* 200x160 자리(점선)와 실제로 그려진 200x200(칠한 상자)을 같은 비율로 줄여 그린다. */}
      <span
        className={`flex w-full items-center justify-center border border-foreground/40 bg-line/70 transition-[height] duration-450 motion-reduce:transition-none dark:border-foreground-dark/40 dark:bg-line-dark/70 ${
          square ? "h-[7.5rem]" : "h-[6rem]"
        }`}
      >
        <ImageIcon className={`h-7 w-7 ${MUTED}`} aria-hidden="true" />
      </span>
      {square ? (
        <span className="pointer-events-none absolute inset-x-0 top-0 h-[6rem] border-2 border-dashed border-warn dark:border-warn-dark" />
      ) : null}
    </span>
  );
}

function SceneImage() {
  return (
    <Lanes>
      <Lane side="client" title="브라우저" sub="사진을 받는 곳">
        <Browser url="localhost:3000/about">
          <Nav marks={["99", "99", "0", "99"]} />
          <Title>블로그 소개</Title>
          <Photo />
          <Swap show="5">
            <p className="mt-1.5 flex flex-wrap gap-1.5">
              <span className={`${MONO} ${PILL_MARK}`}>200x160 자리</span>
              <span className={`${MONO} ${PILL_GRAY}`}>실제 200x200</span>
            </p>
          </Swap>
        </Browser>
        <Reveal show="1-">
          <Box head={<>받은 <span className={MONO}>img</span>의 주소</>}>
            <CodeLines>
              {"/_next/image\n?url=%2Fimages%2Fprofile.png\n"}
              <Mark on="1-2" tight>&amp;w=256</Mark>
              {"&q=75"}
            </CodeLines>
            <Reveal show="3-">
              <CodeLines>
                {"2배 화면: "}
                <Mark on="3" tight>w=640</Mark>
              </CodeLines>
            </Reveal>
          </Box>
        </Reveal>
        <Reveal show="4-">
          <Box head="head에 붙은 줄">
            <CodeLines>
              <Mark on="4" tight>{'<link rel="preload" as="image">'}</Mark>
            </CodeLines>
          </Box>
        </Reveal>
      </Lane>
      <Lane side="server" title="서버" sub="사진을 줄여 주는 곳">
        <Box head={<FileHead path="app/about/page.tsx" pill={<span className={`${MONO} ${PILL_SERVER}`}>next/image</span>} />}>
          <CodeLines>
            {'<Image\n  src="/images/profile.png"\n  '}
            <Mark on="0,5" tight>{"width={200} height={160}"}</Mark>
            {"\n  "}
            <Mark on="4" tight>{'loading="eager"'}</Mark>
            {" />"}
          </CodeLines>
        </Box>
        <Reveal show="2-">
          <Box head="보내는 크기">
            <div className="flex flex-col gap-2">
              <SizeBar label="원본 PNG" bytes={PNG_BYTES} kind="png" show="2-" />
              <SizeBar label="w=256 webp" bytes={5628} kind="webp" show="2-" />
              <SizeBar label="w=640 webp" bytes={30866} kind="webp" show="3-" />
            </div>
          </Box>
        </Reveal>
      </Lane>
    </Lanes>
  );
}

// ---------- 장면 목록과 설명 글 ----------

const SCENES: Scene[] = [
  {
    title: "글 작성 화면",
    captions: [
      "메뉴에 새로 생긴 글 작성을 눌러요. 주소는 `/posts/new`이고, `app/posts/new/page.tsx`가 이 주소를 맡아요.",
      "`page.tsx`는 **서버 컴포넌트(Server Component)**예요. 하는 일은 `<PostForm action={createPost} />` 한 줄이에요.",
      '`createPost`는 `"use server"`가 붙은 `app/posts/action.ts`의 **서버 액션(Server Action)**이에요. 함수 코드는 브라우저로 가지 않고, 서버에서 이 함수를 부를 수 있는 표만 넘어가요.',
      '`PostForm.tsx`는 `"use client"`가 붙은 **클라이언트 컴포넌트(Client Component)**예요. `useActionState(action, "")`로 표를 받아 `state`, `formAction`, `pending` 세 개를 꺼내요.',
      "브라우저에 제목 칸, 내용 칸, 저장 버튼이 보여요. 저장을 누르면 받아 둔 표로 서버의 `createPost`를 불러요.",
    ],
    render: () => <SceneOpenForm />,
  },
  {
    title: "저장 누르기",
    captions: [
      '먼저 빈 칸 그대로 저장을 눌러요. 브라우저가 막고 "이 입력란을 작성하세요." 말풍선을 띄워요. 서버로 간 요청은 0개예요.',
      '제목에 "첫 글", 내용에 "서버 액션으로 보냈어요"를 쓰고 저장을 눌러요.',
      '37ms 만에 버튼이 "저장 중..."으로 바뀌고 눌리지 않아요. `pending`이 `true`가 된 거예요.',
      "그사이 브라우저는 `POST /posts/new`를 보내요. 주소는 지금 화면 주소 그대로이고, `Next-Action` 헤더가 어느 서버 액션을 부를지 알려 줘요. 본문은 `multipart/form-data`예요.",
    ],
    render: () => <SceneSubmit />,
  },
  {
    title: "서버 액션 실행",
    captions: [
      '서버에서 `createPost(_prev, formData)`가 돌기 시작해요. 먼저 2초를 기다려요. 그동안 버튼은 계속 "저장 중..."이에요.',
      "`formData.get(...)`으로 제목과 내용을 꺼내고 `trim()`으로 앞뒤 공백을 지워요. 그다음 둘 다 비어 있지 않은지 검사해요.",
      "검사를 통과하면 `console.log(title, content)`가 찍혀요. 브라우저 콘솔이 아니라 `npm run dev`를 띄운 터미널에 나와요.",
      '`createPost`가 돌려준 "서버전송 완료"가 `state`에 들어가요. 누른 지 2,089ms 만에 버튼은 다시 "저장"이 되고, 제목과 내용 칸은 비워져요.',
      '공백만 넣고 저장하면 `trim()` 뒤에 빈 글자가 돼 검사에 걸려요. 2초 뒤 "제목과 내용을 입력하세요."가 보이고, 이때도 칸은 비워져요.',
    ],
    render: () => <SceneAction />,
  },
  {
    title: "DB 확인 주소",
    captions: [
      "주소창에 `/api/db-check`를 쳐요. 이 폴더에는 `page.tsx` 대신 `route.ts`가 있어요. 화면 대신 데이터를 돌려주는 **Route Handler**예요.",
      "`route.ts`의 `GET` 함수가 돌아요. 첫 줄 `await connection()`은 이 주소를 요청마다 새로 실행하라는 표시예요. 그래서 빌드 표에서 `/api/db-check`는 미리 만들어 두지 않는 동적(Dynamic) 경로로 나와요.",
      '`lib/db.ts`가 DB 연결을 맡아요. `"server-only"`로 서버에서만 쓰게 막고, `DATABASE_URL`로 **커넥션 풀(Connection Pool)**을 만들어요. 연결은 최대 5개까지 열어 두고 돌려 써요.',
      "DB는 서버 바깥에 있어요(수업에서는 Supabase). `DATABASE_CA_PATH`의 CA 인증서로 진짜 DB인지 확인한 TLS 연결에서 `SELECT NOW() AS now`를 물어요.",
      '답이 오면 `Response.json`이 JSON으로 보내요. 브라우저에는 `{"now":"2026-12-15T05:32:37.765Z"}`가 보이고 상태는 200이에요. 시각은 요청마다 달라요.',
      "DB가 꺼져 있으면 500이 오고 본문은 비어 있어요. 이유는 터미널에만 `AggregateError [ECONNREFUSED]`로 찍혀요. 인증서가 다르면 `unable to verify the first certificate`가 찍혀요.",
    ],
    render: () => <SceneDbCheck />,
  },
  {
    title: "오류가 나면",
    captions: [
      "이번에는 `/posts/500`을 열어요. `[id]/page.tsx`가 맡는 주소예요. 실습에서는 이 파일의 `throw` 줄 주석을 풀어 일부러 오류를 내요.",
      "`page.tsx`가 화면을 다 만들기 전에 `throw`로 오류를 던져요.",
      'Next.js는 위 폴더로 올라가며 가장 가까운 `error.tsx`를 찾아요. `app/posts/error.tsx`예요. 이 파일이 **오류 경계(Error Boundary)**이고, 꼭 `"use client"`여야 해요.',
      '"오류가 발생했습니다."와 홈으로 돌아가기가 보이고 메뉴는 그대로예요. 상태 코드는 200이에요. 같은 폴더의 `loading.tsx` 때문이고, `loading.tsx`를 지우면 500이 돼요.',
    ],
    render: () => <SceneError />,
  },
  {
    title: "사진 줄이기",
    captions: [
      "`/about`의 사진은 `<img>` 대신 `next/image`의 `Image`로 그려요. 원본은 `public/images/profile.png`이고 `width={200}`, `height={160}`을 줬어요.",
      "브라우저가 받은 `img`의 주소는 원본 파일이 아니에요. `/_next/image?url=...&w=256&q=75`처럼 Next.js 서버를 거쳐요.",
      "서버가 원본 PNG 284,915바이트를 폭 256짜리 webp로 바꿔 보내요. 5,628바이트예요. 이것이 **이미지 최적화(Image Optimization)**예요.",
      "화면이 2배 촘촘한 기기에서는 `w=640`을 받아요. 그래도 webp 30,866바이트예요.",
      '`loading="eager"`를 주면 `head`에 `<link rel="preload" as="image">`가 붙어서 사진을 먼저 받아요.',
      "그런데 사진은 200x160이 아니라 200x200으로 그려져요. Tailwind 기본 CSS의 `height: auto`가 원본 비율대로 높이를 다시 정하기 때문이에요.",
    ],
    render: () => <SceneImage />,
  },
];

export function NextjsFormDbScenes() {
  return (
    <div className="my-6">
      <div className={`not-prose mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.8rem] ${MUTED}`}>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-3 w-3 bg-accent dark:bg-accent-dark" aria-hidden="true" />
          파랑은 서버에서 일어나는 일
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
      <SceneStepper scenes={SCENES} label="37회차 장면 고르기" />
    </div>
  );
}
