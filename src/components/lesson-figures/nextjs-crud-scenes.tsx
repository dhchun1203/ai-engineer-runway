"use client";

// 38회차(37회차 my-blog에 이어서: DB로 글 목록, 쓰기, 상세, 수정, 삭제) 2절의 장면 그림.
// 공용 틀 SceneStepper 위에 장면 그림만 그린다. 파랑(accent)은 서버에서 일어나는 일, 주황(action)은 브라우저에서
// 일어나는 일, 노랑(warn)은 지금 보고 있는 곳이다. DB는 서버 바깥의 회색 상자로 그린다.
// 주소, 화면 글자, 버튼 문구, 응답 헤더, 시간, 터미널 글, 오류 코드는 공유 노트 c38-measurements.md의
// 실측값 그대로다(맥 크롬, Next 16.5.1, pg 8.23.1). 코드 줄은 수업 원본 커밋의 코드를 짧게 줄인 것이다.

import type { ReactNode } from "react";
import { Database, EyeOff, Globe, Heart, Reply, Send, SquareTerminal } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";
import { MARK_ON, Mark, Reveal, SceneStepper, Swap, useSceneStep } from "@/components/lesson-figures/scene-stepper";
import type { Scene } from "@/components/lesson-figures/scene-stepper";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const LINK = "text-accent underline dark:text-accent-dark";

const PILL = "inline-flex items-center gap-1 rounded-sm px-1.5 py-px text-[0.78rem] font-bold leading-snug";
const MONO = "font-mono";
const PILL_SERVER = `${PILL} bg-accent text-surface dark:bg-accent-dark dark:text-background-dark`;
const PILL_CLIENT = `${PILL} bg-action text-surface dark:bg-action-dark dark:text-background-dark`;
const PILL_GRAY = `${PILL} bg-surface-2 text-foreground dark:bg-surface-2-dark dark:text-foreground-dark`;
const PILL_BAD = `${PILL} bg-destructive text-surface dark:bg-destructive-dark dark:text-background-dark`;

// 시드 세 글과 수업에서 새로 쓴 글. 제목은 실측 그대로다.
const SEED: DbRow[] = [
  { id: 1, title: "React 기초 강의 - 10강" },
  { id: 2, title: "Next.js 초보 강의" },
  { id: 3, title: "자바스크립트 초보 강의" },
];
const NEW_TITLE = "첫 글";
const NEW_CONTENT = "DB에 저장했어요";
const EDITED_TITLE = "첫 글 (수정)";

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

// 메뉴는 37회차와 같다. marks는 [홈, 글 목록, 소개, 글 작성]에 노랑을 칠할 단계.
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

// 오른쪽 칸: 서버 칸 아래에 DB 상자를 붙인다.
function Column({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-3">{children}</div>;
}

// npm run dev를 띄운 터미널.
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
          브라우저가 보낸 요청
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
          서버가 돌려준 응답 헤더
        </>
      }
    >
      <CodeLines>{children}</CodeLines>
    </Box>
  );
}

// ---------- DB 상자 ----------

type DbRow = { id: number; title: string; state?: "hit" | "new" | "changed" | "gone" };

function PostsTable({ rows }: { rows: DbRow[] }) {
  return (
    <table className="w-full min-w-0 table-fixed border-collapse font-mono text-[0.8rem]">
      <caption className={`mb-0.5 text-left text-[0.78rem] ${MUTED}`}>public.posts</caption>
      <colgroup>
        <col className="w-12" />
        <col />
      </colgroup>
      <thead>
        <tr className={`border-b border-line text-left dark:border-line-dark ${MUTED}`}>
          <th className="px-1.5 py-0.5 font-semibold whitespace-nowrap">id</th>
          <th className="px-1.5 py-0.5 font-semibold">title</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const gone = r.state === "gone";
          const lit = r.state === "hit" || r.state === "new" || gone;
          return (
            <tr
              key={r.id}
              className={`border-b border-line/60 dark:border-line-dark/60 ${lit ? MARK_ON : ""} ${
                gone ? "line-through" : ""
              }`}
            >
              <td className="px-1.5 py-0.5 align-top">{r.id}</td>
              <td className="px-1.5 py-0.5 align-top font-sans [overflow-wrap:anywhere]">
                {r.state === "changed" ? <span className={`${MARK_ON} px-0.5`}>{r.title}</span> : r.title}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function DbBox({ rows, children }: { rows: DbRow[]; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 border-2 border-foreground/50 bg-surface-2 p-2.5 text-label dark:border-foreground-dark/50 dark:bg-surface-2-dark">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-extrabold">
        <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
        DB (Postgres)
        <span className={`text-[0.8rem] font-medium ${MUTED}`}>서버 바깥</span>
      </p>
      <PostsTable rows={rows} />
      {children}
    </div>
  );
}

// DB가 받은 SQL. 값 자리($1, $2 ...)에 실제로 들어간 값을 아래 줄에 따로 적는다.
function Query({ sql, params, mark }: { sql: string; params?: ReactNode; mark: string }) {
  return (
    <Box head="받은 질문">
      <CodeLines>
        <Mark on={mark} tight>
          {sql}
        </Mark>
      </CodeLines>
      {params ? <p className="mt-1 flex flex-wrap items-center gap-1.5">{params}</p> : null}
    </Box>
  );
}

// $1 같은 값 자리와 실제로 들어간 값. 한글 값은 고정폭으로 쓰면 글자 사이가 벌어져 본문 글꼴로 쓴다.
function Param({ k, v }: { k: string; v: ReactNode }) {
  return (
    <span className={PILL_GRAY}>
      <span className={MONO}>{k} =</span> {v}
    </span>
  );
}

// ---------- 브라우저 화면 조각 ----------

function PostList({ titles, markFirst }: { titles: string[]; markFirst?: string }) {
  return (
    <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5">
      {titles.map((t, i) => (
        <li key={t}>
          {i === 0 && markFirst ? (
            <Mark on={markFirst}>
              <span className={LINK}>{t}</span>
            </Mark>
          ) : (
            <span className={LINK}>{t}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function Button({ label, pending, mark }: { label: string; pending?: boolean; mark?: string }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Mark on={mark ?? "99"}>
        <span
          className={`inline-flex min-h-9 items-center border-[1.5px] px-3.5 font-bold ${
            pending
              ? `border-line bg-surface-2 ${MUTED} opacity-70 dark:border-line-dark dark:bg-surface-2-dark`
              : "border-action bg-action text-surface dark:border-action-dark dark:bg-action-dark dark:text-background-dark"
          }`}
        >
          {label}
        </span>
      </Mark>
      {pending ? <span className={`text-[0.78rem] ${MUTED}`}>눌리지 않음</span> : null}
    </span>
  );
}

function Field({ label, value, tall, mark }: { label: string; value?: string; tall?: boolean; mark?: string }) {
  const text = <span className="[overflow-wrap:anywhere]">{value ?? ""}</span>;
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className={`text-[0.75rem] ${MUTED}`}>{label}</span>
      <span
        className={`flex min-w-0 border border-line bg-surface px-2 py-1 dark:border-line-dark dark:bg-surface-dark ${
          tall ? "min-h-14 items-start" : "min-h-8 items-center"
        }`}
      >
        {mark ? (
          <Mark on={mark} tight>
            {text}
          </Mark>
        ) : (
          text
        )}
      </span>
    </div>
  );
}

// 화면에는 안 보이지만 폼과 함께 서버로 가는 칸.
function HiddenField({ mark }: { mark?: string }) {
  const body = (
    <span className={`inline-flex items-center gap-1.5 border border-dashed border-foreground/40 px-2 py-0.5 text-[0.78rem] dark:border-foreground-dark/40 ${MUTED}`}>
      <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      숨은 칸 <span className={`${MONO} font-bold text-foreground dark:text-foreground-dark`}>id=4</span>
    </span>
  );
  return <span className="flex">{mark ? <Mark on={mark}>{body}</Mark> : body}</span>;
}

type FormProps = {
  title?: string;
  content?: string;
  pending?: boolean;
  message?: string;
  hidden?: boolean;
  markButton?: string;
  markHidden?: string;
  markTitle?: string;
};

function PostFormView({ title, content, pending, message, hidden, markButton, markHidden, markTitle }: FormProps) {
  return (
    <div className="mt-1 flex flex-col gap-2">
      {hidden ? <HiddenField mark={markHidden} /> : null}
      <Field label="제목 칸" value={title} mark={markTitle} />
      <Field label="내용 칸" value={content} tall />
      <Button label={pending ? "저장 중 ..." : "저장"} pending={pending} mark={markButton} />
      {message ? <p className="font-semibold">{message}</p> : null}
    </div>
  );
}

function DetailView({
  title,
  markTitle,
  markEdit,
  markDelete,
  deleting,
  message,
}: {
  title: string;
  markTitle?: string;
  markEdit?: string;
  markDelete?: string;
  deleting?: boolean;
  message?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Title>게시글 번호: 4</Title>
      <p>{markTitle ? <Mark on={markTitle}>{title}</Mark> : title}</p>
      <p>{NEW_CONTENT}</p>
      <span className="flex">
        <span className="inline-flex min-h-8 items-center gap-1 border border-line bg-surface px-2 dark:border-line-dark dark:bg-surface-dark">
          <Heart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />0
        </span>
      </span>
      <p>
        <Mark on={markEdit ?? "99"}>
          <span className={LINK}>수정</span>
        </Mark>
      </p>
      <Button label={deleting ? "삭제 중 ..." : "삭제"} pending={deleting} mark={markDelete} />
      {message ? <p className="font-semibold">{message}</p> : null}
    </div>
  );
}

function Url({ children }: { children: ReactNode }) {
  return (
    <>
      localhost:3000
      {children}
    </>
  );
}

// ---------- 장면 1. 글 목록 ----------

function ListDb() {
  const step = useSceneStep();
  const rows = SEED.map((r) => ({ ...r, state: step >= 3 ? ("hit" as const) : undefined }));
  return (
    <DbBox rows={rows}>
      <Swap show="0-1">
        <Wait>아직 받은 질문이 없어요.</Wait>
      </Swap>
      <Swap show="2-">
        <Query mark="2" sql={"SELECT id, title, content\nFROM public.posts\nORDER BY id DESC"} />
      </Swap>
    </DbBox>
  );
}

function SceneList() {
  return (
    <Lanes>
      <Lane side="client" title="브라우저" sub="목록을 보는 곳">
        <Browser
          url={
            <Url>
              <Mark on="0" tight>/posts</Mark>
            </Url>
          }
        >
          <Nav marks={["99", "0", "99", "99"]} />
          <Swap show="0-3">
            <Wait>서버가 목록을 만드는 중이에요.</Wait>
          </Swap>
          <Swap show="4-">
            <Title>게시글 목록</Title>
            <Mark on="4" className="block">
              <PostList titles={[SEED[2].title, SEED[1].title, SEED[0].title]} />
            </Mark>
          </Swap>
        </Browser>
      </Lane>
      <Column>
        <Lane side="server" title="서버" sub="목록 화면을 만드는 곳">
          <Box head={<FileHead path="app/posts/page.tsx" pill={<span className={PILL_SERVER}>서버 컴포넌트</span>} />}>
            <CodeLines>
              <Mark on="0" tight>await getPosts()</Mark>
              {"\n"}
              <Mark on="4" tight>{"posts.map(... <Link>)"}</Mark>
            </CodeLines>
          </Box>
          <Reveal show="1-">
            <Box head={<FileHead path="lib/posts.ts" pill={<span className={`${MONO} ${PILL_GRAY}`}>getPosts()</span>} />}>
              <CodeLines>
                <Mark on="1" tight>await connection()</Mark>
                {"\n"}
                <Mark on="2" tight>pool.query(SELECT ...)</Mark>
                {"\n"}
                <Mark on="3" tight>return result.rows</Mark>
              </CodeLines>
            </Box>
          </Reveal>
          <Reveal show="3-">
            <Box head={<span className={MONO}>result.rows</span>}>
              <CodeLines>
                {`{ id: 3, ... }\n{ id: 2, ... }\n{ id: 1, ... }`}
              </CodeLines>
            </Box>
          </Reveal>
        </Lane>
        <ListDb />
      </Column>
    </Lanes>
  );
}

// ---------- 장면 2. 글 쓰기 ----------

function CreateForm() {
  const step = useSceneStep();
  if (step === 0) return <PostFormView title={NEW_TITLE} content={NEW_CONTENT} markButton="0" />;
  return <PostFormView title={NEW_TITLE} content={NEW_CONTENT} pending markButton="1" />;
}

function CreateDb() {
  const step = useSceneStep();
  const rows: DbRow[] = step >= 2 ? [...SEED, { id: 4, title: NEW_TITLE, state: step === 2 ? "new" : undefined }] : SEED;
  return (
    <DbBox rows={rows}>
      <Swap show="0-1">
        <Wait>아직 받은 질문이 없어요.</Wait>
      </Swap>
      <Swap show="2-">
        <Query
          mark="2"
          sql={"INSERT INTO public.posts\n  (title, content)\nVALUES ($1, $2)"}
          params={
            <>
              <Param k="$1" v="첫 글" />
              <Param k="$2" v="DB에 저장했어요" />
            </>
          }
        />
      </Swap>
    </DbBox>
  );
}

function SceneCreate() {
  return (
    <Lanes>
      <Lane side="client" title="브라우저" sub="글을 쓰는 곳">
        <Browser
          url={
            <Url>
              <Swap show="0-4" inline>/posts/new</Swap>
              <Swap show="5" inline>
                <Mark on="5" tight>/posts</Mark>
              </Swap>
            </Url>
          }
        >
          <Nav />
          <Swap show="0-4">
            <Title>글 작성</Title>
            <CreateForm />
          </Swap>
          <Swap show="5">
            <Title>게시글 목록</Title>
            <PostList titles={[NEW_TITLE, SEED[2].title, SEED[1].title, SEED[0].title]} markFirst="5" />
          </Swap>
        </Browser>
      </Lane>
      <Column>
        <Lane side="server" title="서버" sub="`createPost`가 도는 곳">
          <Swap show="0">
            <Wait>아직 받은 요청이 없어요.</Wait>
          </Swap>
          <Reveal show="1-">
            <RequestBox>
              <Mark on="1" tight>POST /posts/new</Mark>
              {"\nNext-Action: ..."}
            </RequestBox>
          </Reveal>
          <Reveal show="2-">
            <Box head={<FileHead path="app/posts/action.ts" pill={<span className={`${MONO} ${PILL_SERVER}`}>createPost</span>} />}>
              <CodeLines>
                <Mark on="2" tight>pool.query(INSERT ...)</Mark>
                {"\n"}
                <Mark on="3" tight>{'revalidatePath("/posts")'}</Mark>
                {"\n"}
                <Mark on="4" tight>{'redirect("/posts")'}</Mark>
              </CodeLines>
            </Box>
          </Reveal>
          <Reveal show="3-">
            <ResponseBox>
              <Mark on="3" tight>x-action-revalidated: 1</Mark>
              {"\n"}
              <Reveal show="4-" inline>
                <Mark on="4" tight>x-action-redirect: /posts;push</Mark>
              </Reveal>
            </ResponseBox>
          </Reveal>
          <Reveal show="4-">
            <Terminal>
              <span>POST /posts/new 200 in 31ms</span>
              <span>{'createPost("", {}) in 4ms'}</span>
            </Terminal>
          </Reveal>
        </Lane>
        <CreateDb />
      </Column>
    </Lanes>
  );
}

// ---------- 장면 3. 상세 ----------

const DETAIL_PATH = ["/posts/4", "/posts/4", "/posts/4", "/posts/999", "/posts/abc"];
const DETAIL_ID = ["4", "4", "4", "999", "NaN"];

function DetailUrl() {
  const step = useSceneStep();
  return (
    <Url>
      <Mark on="0,3,4" tight>{DETAIL_PATH[step] ?? "/posts/4"}</Mark>
    </Url>
  );
}

function DetailValues() {
  const step = useSceneStep();
  const raw = DETAIL_PATH[step]?.slice("/posts/".length) ?? "4";
  return (
    <Box head="값">
      <CodeLines>
        {`id = "${raw}"`}
        {step >= 1 ? (
          <>
            {"\n"}
            <Mark on="1,4" tight>{`Number(id) = ${DETAIL_ID[step]}`}</Mark>
          </>
        ) : null}
        {step === 3 ? (
          <>
            {"\n"}
            <Mark on="3" tight>post = undefined</Mark>
          </>
        ) : null}
      </CodeLines>
    </Box>
  );
}

function DetailDb() {
  const step = useSceneStep();
  const rows: DbRow[] = [...SEED, { id: 4, title: NEW_TITLE, state: step === 2 ? "hit" : undefined }];
  return (
    <DbBox rows={rows}>
      <Swap show="0">
        <Wait>아직 받은 질문이 없어요.</Wait>
      </Swap>
      <Swap show="1-">
        <Query
          mark="1"
          sql={"SELECT id, title, content\nFROM public.posts\nWHERE id = $1"}
          params={
            <>
              <Param k="$1" v={DETAIL_ID[step] ?? "4"} />
              {step === 3 ? <span className={PILL_GRAY}>맞는 줄 없음</span> : null}
              {step === 4 ? <span className={`${MONO} ${PILL_BAD}`}>오류 22P02</span> : null}
            </>
          }
        />
      </Swap>
    </DbBox>
  );
}

function SceneDetail() {
  return (
    <Lanes>
      <Lane side="client" title="브라우저" sub="글 하나를 보는 곳">
        <Browser url={<DetailUrl />}>
          <Nav />
          <Swap show="0-1">
            <Wait>서버가 글을 찾는 중이에요.</Wait>
          </Swap>
          <Swap show="2">
            <Mark on="2" className="block">
              <DetailView title={NEW_TITLE} />
            </Mark>
          </Swap>
          <Swap show="3">
            <Mark on="3">
              <span className="font-bold">없는 페이지 입니다.</span>
            </Mark>
            <Corner>
              <span className={`${MONO} ${PILL_SERVER}`}>200</span>
            </Corner>
          </Swap>
          <Swap show="4">
            <Mark on="4">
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
        <Swap show="3">
          <Box>{rich("`app/not-found.tsx`가 보여 준 화면이에요.")}</Box>
        </Swap>
        <Swap show="4">
          <Box>{rich('`app/posts/error.tsx`("use client")가 보여 준 화면이에요.')}</Box>
        </Swap>
      </Lane>
      <Column>
        <Lane side="server" title="서버" sub="글 하나를 찾는 곳">
          <Box head={<FileHead path="app/posts/[id]/page.tsx" />}>
            <CodeLines>
              <Mark on="0" tight>{"const { id } = await params"}</Mark>
              {"\n"}
              <Mark on="1" tight>getPost(Number(id))</Mark>
              {"\n"}
              <Mark on="3" tight>if (!post) notFound()</Mark>
            </CodeLines>
          </Box>
          <DetailValues />
          <Swap show="4">
            <Terminal>
              <span>
                <Mark on="4" tight>{'error: invalid input syntax for type integer: "NaN"'}</Mark>
              </span>
            </Terminal>
          </Swap>
        </Lane>
        <DetailDb />
      </Column>
    </Lanes>
  );
}

// ---------- 장면 4. 수정 ----------

function EditScreen() {
  const step = useSceneStep();
  if (step === 0) return <Wait>서버가 원래 글을 찾는 중이에요.</Wait>;
  if (step === 5) return null;
  const pending = step >= 2 && step <= 4;
  return (
    <>
      <Title>글 수정</Title>
      {step === 6 ? (
        <PostFormView hidden title={EDITED_TITLE} content={NEW_CONTENT} message="수정할 글이 없습니다." />
      ) : (
        <PostFormView
          hidden
          markHidden="1"
          title={step >= 2 ? EDITED_TITLE : NEW_TITLE}
          markTitle="1-2"
          content={NEW_CONTENT}
          pending={pending}
          markButton="2"
        />
      )}
    </>
  );
}

function EditDb() {
  const step = useSceneStep();
  let rows: DbRow[];
  if (step === 6) rows = SEED;
  else if (step >= 3) rows = [...SEED, { id: 4, title: EDITED_TITLE, state: step === 3 ? "changed" : undefined }];
  else rows = [...SEED, { id: 4, title: NEW_TITLE, state: step === 0 ? "hit" : undefined }];
  return (
    <DbBox rows={rows}>
      <Swap show="0-2">
        <Query mark="0" sql={"SELECT ...\nWHERE id = $1"} params={<Param k="$1" v="4" />} />
      </Swap>
      <Swap show="3-">
        <Query
          mark="3,6"
          sql={"UPDATE public.posts\nSET title = $1, content = $2\nWHERE id = $3"}
          params={
            <>
              <Param k="$3" v="4" />
              {step === 6 ? (
                <span className={`${MONO} ${PILL_BAD}`}>rowCount = 0</span>
              ) : (
                <span className={`${MONO} ${PILL_SERVER}`}>rowCount = 1</span>
              )}
            </>
          }
        />
      </Swap>
    </DbBox>
  );
}

function SceneEdit() {
  return (
    <Lanes>
      <Lane side="client" title="브라우저" sub="글을 고치는 곳">
        <Browser
          url={
            <Url>
              <Swap show="0-4,6" inline>
                <Mark on="0" tight>/posts/4/edit</Mark>
              </Swap>
              <Swap show="5" inline>
                <Mark on="5" tight>/posts/4</Mark>
              </Swap>
            </Url>
          }
        >
          <Nav />
          <EditScreen />
          <Swap show="5">
            <DetailView title={EDITED_TITLE} markTitle="5" />
          </Swap>
          <Swap show="2-3">
            <Corner>
              <span className={`${MONO} ${PILL_CLIENT}`}>POST /posts/4/edit</span>
            </Corner>
          </Swap>
        </Browser>
        <Reveal show="1-">
          <Box head={<FileHead path="components/PostForm.tsx" pill={<span className={`${MONO} ${PILL_CLIENT}`}>&quot;use client&quot;</span>} />}>
            <CodeLines>
              <Mark on="1" tight>{'type="hidden" name="id"'}</Mark>
              {"\n"}
              <Mark on="1" tight>{"defaultValue={post?.title}"}</Mark>
            </CodeLines>
          </Box>
        </Reveal>
      </Lane>
      <Column>
        <Lane side="server" title="서버" sub="수정 화면과 `updatePost`가 도는 곳">
          <Box head={<FileHead path="app/posts/[id]/edit/page.tsx" />}>
            <CodeLines>
              {"getPost(Number(id))\n"}
              <Mark on="0" tight>{"<PostForm action={updatePost}\n  post={post} />"}</Mark>
            </CodeLines>
          </Box>
          <Reveal show="3-">
            <Box head={<FileHead path="app/posts/action.ts" pill={<span className={`${MONO} ${PILL_SERVER}`}>updatePost</span>} />}>
              <CodeLines>
                <Mark on="3" tight>{'Number(formData.get("id"))'}</Mark>
                {"\n"}
                <Mark on="3,6" tight>pool.query(UPDATE ...)</Mark>
                {"\n"}
                <Mark on="4" tight>{'revalidatePath("/posts")'}</Mark>
                {"\n"}
                <Mark on="4" tight>{"revalidatePath(\n  `/posts/${id}`)"}</Mark>
                {"\n"}
                <Mark on="4" tight>{"redirect(`/posts/${id}`)"}</Mark>
              </CodeLines>
            </Box>
          </Reveal>
          <Swap show="4-5">
            <ResponseBox>
              <Mark on="4" tight>x-action-redirect: /posts/4;push</Mark>
            </ResponseBox>
          </Swap>
          <Swap show="4-5">
            <Terminal>
              <span>POST /posts/4/edit 200 in 38ms</span>
              <span>{'updatePost("", {}) in 4ms'}</span>
            </Terminal>
          </Swap>
        </Lane>
        <EditDb />
      </Column>
    </Lanes>
  );
}

// ---------- 장면 5. 삭제 ----------

function DeleteScreen() {
  const step = useSceneStep();
  if (step === 4) {
    return (
      <>
        <Title>게시글 목록</Title>
        <Mark on="4" className="block">
          <PostList titles={[SEED[2].title, SEED[1].title, SEED[0].title]} />
        </Mark>
      </>
    );
  }
  if (step === 5) return <DetailView title={EDITED_TITLE} markDelete="5" message="삭제할 글이 없습니다." />;
  return <DetailView title={EDITED_TITLE} markDelete="0-1" deleting={step >= 1} />;
}

function DeleteDb() {
  const step = useSceneStep();
  const rows: DbRow[] =
    step <= 1
      ? [...SEED, { id: 4, title: EDITED_TITLE }]
      : step === 2
        ? [...SEED, { id: 4, title: EDITED_TITLE, state: "gone" }]
        : SEED;
  return (
    <DbBox rows={rows}>
      <Swap show="0-1">
        <Wait>아직 받은 질문이 없어요.</Wait>
      </Swap>
      <Swap show="2-">
        <Query
          mark="2,5"
          sql={"DELETE FROM public.posts\nWHERE id = $1"}
          params={
            <>
              <Param k="$1" v="4" />
              {step === 5 ? (
                <span className={`${MONO} ${PILL_BAD}`}>rowCount = 0</span>
              ) : (
                <span className={`${MONO} ${PILL_SERVER}`}>rowCount = 1</span>
              )}
            </>
          }
        />
      </Swap>
    </DbBox>
  );
}

function SceneDelete() {
  return (
    <Lanes>
      <Lane side="client" title="브라우저" sub="글을 지우는 곳">
        <Browser
          url={
            <Url>
              <Swap show="0-3,5" inline>/posts/4</Swap>
              <Swap show="4" inline>
                <Mark on="4" tight>/posts</Mark>
              </Swap>
            </Url>
          }
        >
          <Nav />
          <DeleteScreen />
          <Swap show="1-2">
            <Corner>
              <span className={`${MONO} ${PILL_CLIENT}`}>POST /posts/4</span>
            </Corner>
          </Swap>
        </Browser>
        <Reveal show="0-">
          <Box head={<FileHead path="components/DeletePostForm.tsx" pill={<span className={`${MONO} ${PILL_CLIENT}`}>&quot;use client&quot;</span>} />}>
            <CodeLines>
              <Mark on="0" tight>{'useActionState(deletePost, "")'}</Mark>
              {"\n"}
              <Mark on="1" tight>{'type="hidden" name="id"'}</Mark>
            </CodeLines>
          </Box>
        </Reveal>
      </Lane>
      <Column>
        <Lane side="server" title="서버" sub="`deletePost`가 도는 곳">
          <Swap show="0">
            <Wait>아직 받은 요청이 없어요.</Wait>
          </Swap>
          <Reveal show="1-">
            <RequestBox>
              <Mark on="1" tight>POST /posts/4</Mark>
              {"\nNext-Action: ..."}
            </RequestBox>
          </Reveal>
          <Reveal show="2-">
            <Box head={<FileHead path="app/posts/action.ts" pill={<span className={`${MONO} ${PILL_SERVER}`}>deletePost</span>} />}>
              <CodeLines>
                <Mark on="2,5" tight>pool.query(DELETE ...)</Mark>
                {"\n"}
                <Mark on="3" tight>{'revalidatePath("/posts")'}</Mark>
                {"\n"}
                <Mark on="3" tight>{"revalidatePath(\n  `/posts/${id}`)"}</Mark>
                {"\n"}
                <Mark on="3" tight>{'redirect("/posts")'}</Mark>
              </CodeLines>
            </Box>
          </Reveal>
          <Swap show="3-4">
            <Terminal>
              <span>POST /posts/4 200 in 26ms</span>
              <span>{'deletePost("", {}) in 3ms'}</span>
            </Terminal>
          </Swap>
        </Lane>
        <DeleteDb />
      </Column>
    </Lanes>
  );
}

// ---------- 장면 목록과 설명 글 ----------

const SCENES: Scene[] = [
  {
    title: "글 목록",
    captions: [
      "메뉴에서 글 목록을 눌러요. 주소는 `/posts`이고 `app/posts/page.tsx`가 맡아요. 이 **서버 컴포넌트(Server Component)**는 먼저 `getPosts()`를 불러요.",
      "`lib/posts.ts`의 `getPosts()`는 `await connection()`부터 해요. 이 주소를 요청마다 새로 만들라는 표시라서, 빌드 표에서 `/posts`가 정적(Static)에서 동적(Dynamic)으로 바뀌어요.",
      "`pool.query`가 **커넥션 풀(Connection Pool)**로 DB에 SQL을 보내요. `ORDER BY id DESC`라서 id가 큰 글부터 달라고 해요.",
      "DB에는 id 1, 2, 3 순서로 들어 있지만, 돌아온 `result.rows`는 3, 2, 1 순서예요. 이 배열이 `page.tsx`로 돌아가요.",
      "`posts.map`이 글마다 `<Link>`를 하나씩 만들어요. 화면에는 자바스크립트 초보 강의가 맨 위에 보여요.",
    ],
    render: () => <SceneList />,
  },
  {
    title: "글 쓰기",
    captions: [
      '`/posts/new`에서 제목 "첫 글", 내용 "DB에 저장했어요"를 쓰고 저장을 눌러요.',
      '버튼이 "저장 중 ..."으로 바뀌고 눌리지 않아요. 브라우저는 `POST /posts/new`를 보내고, `Next-Action` 헤더로 **서버 액션(Server Action)** `createPost`를 불러요.',
      "`createPost`가 `INSERT` 문을 보내요. 값은 SQL 글자에 끼워 넣지 않고 `$1`, `$2` 자리로 따로 보내요. DB에 id 4 줄이 새로 생겨요.",
      '`revalidatePath("/posts")`가 목록 화면을 다시 만들라고 표시해요. 응답 헤더에 `x-action-revalidated: 1`이 붙어요. 지금 `/posts`는 동적이라 이 줄을 지워도 새 글은 바로 보여요.',
      '`redirect("/posts")`는 오류를 던져서 이동시키는 방식이에요. 그래서 `try` 밖에 둬요. 응답 헤더 `x-action-redirect: /posts;push`를 받은 브라우저가 목록으로 가요.',
      "주소가 `/posts`로 바뀌고, 목록 맨 위에 방금 쓴 첫 글이 보여요.",
    ],
    render: () => <SceneCreate />,
  },
  {
    title: "상세",
    captions: [
      "목록에서 첫 글을 누르면 `/posts/4`예요. `[id]/page.tsx`가 `await params`로 주소의 `id`를 꺼내요. 아직은 글자 \"4\"예요.",
      "`getPost(Number(id))`가 숫자 4로 바꿔 `WHERE id = $1`로 한 줄만 달라고 해요.",
      "id 4 줄이 돌아와요. 게시글 번호, 제목, 내용과 함께 수정 링크, 삭제 버튼이 보여요.",
      "`/posts/999`처럼 없는 번호면 돌아온 줄이 없어 `post`가 `undefined`예요. `notFound()`가 불려 \"없는 페이지 입니다.\"가 보여요. `loading.tsx`가 있어서 상태 코드는 200이에요.",
      '`/posts/abc`면 `Number("abc")`가 `NaN`이 되고, DB가 정수 자리에 `NaN`을 받지 못해 오류 22P02를 내요. `error.tsx`의 오류 화면이 보여요.',
    ],
    render: () => <SceneDetail />,
  },
  {
    title: "수정",
    captions: [
      "상세에서 수정을 누르면 `/posts/4/edit`예요. `edit/page.tsx`가 `getPost`로 원래 글을 찾아 `<PostForm action={updatePost} post={post} />`를 그려요. 37회차의 그 폼을 그대로 다시 써요.",
      "`post`가 있으면 폼에 숨은 칸 `id`가 생기고, 제목과 내용 칸은 `defaultValue`로 원래 글이 채워져요.",
      '제목을 "첫 글 (수정)"으로 바꾸고 저장해요. 버튼은 "저장 중 ..."이 되고, 브라우저는 `POST /posts/4/edit`를 보내요.',
      "`updatePost`가 숨은 칸에서 id를 꺼내 `UPDATE ... WHERE id = $3`을 보내요. 바뀐 줄 수 `rowCount`가 1이에요.",
      '`revalidatePath`로 목록과 상세 두 주소를 다시 만들라고 표시하고, `redirect`로 상세로 보내요. 응답 헤더는 `x-action-redirect: /posts/4;push`예요.',
      "주소가 `/posts/4`로 돌아오고 새 제목이 보여요.",
      '다른 탭에서 이미 지운 글을 고쳐 저장하면 바뀐 줄이 없어 `rowCount`가 0이에요. 폼 아래에 "수정할 글이 없습니다."가 보여요.',
    ],
    render: () => <SceneEdit />,
  },
  {
    title: "삭제",
    captions: [
      '상세 화면의 삭제 버튼은 `DeletePostForm`이에요. `"use client"` 컴포넌트이고, 숨은 칸에 지울 글의 `id`를 담아요.',
      '삭제를 누르면 버튼이 "삭제 중 ..."이 되고 눌리지 않아요. 브라우저는 지금 주소 그대로 `POST /posts/4`를 보내요.',
      "`deletePost`가 숨은 칸의 id로 `DELETE` 문을 보내요. id 4 줄이 지워지고 `rowCount`는 1이에요.",
      '`revalidatePath`로 목록과 상세를 다시 만들라고 표시하고 `redirect("/posts")`로 보내요.',
      "주소가 `/posts`로 바뀌고 목록에서 첫 글이 사라졌어요.",
      '다른 탭에 남아 있던 같은 글에서 삭제를 누르면, 지울 줄이 없어 `rowCount`가 0이에요. "삭제할 글이 없습니다."가 보여요.',
    ],
    render: () => <SceneDelete />,
  },
];

export function NextjsCrudScenes() {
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
      <SceneStepper scenes={SCENES} label="38회차 장면 고르기" />
    </div>
  );
}
