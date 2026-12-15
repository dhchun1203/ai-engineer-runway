"use client";

// 36회차(Next.js 첫 수업, 작은 블로그 my-blog) 2절: 전체 구조를 여섯 장면으로.
// 공용 틀 SceneStepper 위에 장면 그림만 그린다. 파랑(accent)은 서버에서 일어나는 일, 주황(action)은 브라우저에서
// 일어나는 일, 노랑(warn)은 지금 보고 있는 곳이다.
// 주소, 화면 글자, 시간(11ms, 41ms, 541ms), 상태 코드는 "Next.js 블로그 코드 뜯어보기" 아티팩트에 옮겨 둔
// 실측값 그대로다(맥 크롬, Next 16.5.1, 개발 모드).

import type { ReactNode } from "react";
import { File as FileIcon, Folder, Globe, Heart } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";
import { Mark, Reveal, SceneStepper, Swap, inStepRange, useSceneStep } from "@/components/lesson-figures/scene-stepper";
import type { Scene } from "@/components/lesson-figures/scene-stepper";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const LINK = "text-accent underline dark:text-accent-dark";
const POSTS = ["React 기초 강의 - 10강", "Next.js 초보 강의", "자바스크립트 초보 강의"];

const PILL = "inline-flex items-center rounded-sm px-1.5 py-px text-[0.78rem] font-bold leading-snug";
const MONO = "font-mono";
const PILL_SERVER = `${PILL} bg-accent text-surface dark:bg-accent-dark dark:text-background-dark`;
const PILL_CLIENT = `${PILL} bg-action text-surface dark:bg-action-dark dark:text-background-dark`;
const PILL_MARK = `${PILL} bg-warn/25 text-foreground ring-1 ring-warn dark:bg-warn-dark/25 dark:text-foreground-dark dark:ring-warn-dark`;
const PILL_GRAY = `${PILL} bg-surface-2 text-foreground dark:bg-surface-2-dark dark:text-foreground-dark`;

// ---------- 공통 조각 ----------

function Browser({ url, tab, children }: { url: ReactNode; tab?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 border-2 border-foreground bg-background dark:border-foreground-dark dark:bg-background-dark">
      {tab ? (
        <div className="border-b border-line bg-surface-2 px-2.5 pt-1.5 text-[0.8rem] font-semibold dark:border-line-dark dark:bg-surface-2-dark">
          <span className="inline-block bg-background px-3 py-0.5 dark:bg-background-dark">{tab}</span>
        </div>
      ) : null}
      <div className="flex min-w-0 items-center gap-2 border-b border-line px-2.5 py-1.5 dark:border-line-dark">
        <Globe className={`h-3.5 w-3.5 shrink-0 ${MUTED}`} aria-hidden="true" />
        <span className="min-w-0 flex-1 font-mono text-label [overflow-wrap:anywhere]">{url}</span>
      </div>
      <div className="relative min-h-[9.5rem] px-3 py-2.5 text-label">{children}</div>
    </div>
  );
}

function Nav({ marks }: { marks?: [string, string, string] }) {
  const [home, list, about] = marks ?? ["99", "99", "99"];
  return (
    <p className="mb-1.5 border-b border-dashed border-line pb-1.5 dark:border-line-dark">
      <Mark on={home}>
        <span className={LINK}>홈</span>
      </Mark>
      <span className={MUTED}> | </span>
      <Mark on={list}>
        <span className={LINK}>글 목록</span>
      </Mark>
      <span className={MUTED}> | </span>
      <Mark on={about}>
        <span className={LINK}>소개</span>
      </Mark>
    </p>
  );
}

function Wait({ children }: { children: ReactNode }) {
  return <p className={`text-label ${MUTED}`}>{children}</p>;
}

function Title({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-body font-bold">{children}</p>;
}

function PostList() {
  return (
    <ul className="mt-1 list-disc pl-5 leading-relaxed">
      {POSTS.map((p) => (
        <li key={p} className={LINK}>
          {p}
        </li>
      ))}
    </ul>
  );
}

function Corner({ children }: { children: ReactNode }) {
  return <span className="absolute right-2 bottom-2">{children}</span>;
}

type TreeRow = {
  name: string;
  depth: number;
  dir?: boolean;
  mark?: string;
  extra?: ReactNode;
  ghost?: boolean;
  // 이 단계부터 줄이 나타난다(자리는 처음부터 지킨다).
  show?: string;
};

function Tree({ rows, label }: { rows: TreeRow[]; label: string }) {
  const step = useSceneStep();
  return (
    <ul
      aria-label={label}
      className="flex min-w-0 flex-col gap-0.5 border border-line bg-surface px-2.5 py-2 dark:border-line-dark dark:bg-surface-dark"
    >
      {rows.map((r, i) => {
        const Icon = r.dir ? Folder : FileIcon;
        const body = (
          <span className={`font-mono text-label ${r.dir ? "font-bold" : ""}`}>
            {r.name}
          </span>
        );
        return (
          <li
            key={`${r.name}-${i}`}
            style={{ marginLeft: `${r.depth * 1.1}rem` }}
            aria-hidden={r.show && !inStepRange(r.show, step) ? true : undefined}
            className={`flex min-h-8 min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 px-1 py-0.5 transition-[opacity,translate] duration-450 motion-reduce:transition-none ${
              r.ghost ? "border-2 border-dashed border-action text-action dark:border-action-dark dark:text-action-dark" : ""
            } ${r.show && !inStepRange(r.show, step) ? "translate-y-2 opacity-0" : ""}`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${r.ghost ? "" : MUTED}`} aria-hidden="true" />
            {r.mark ? <Mark on={r.mark}>{body}</Mark> : body}
            {r.extra}
            {r.ghost ? <span className="font-sans text-[0.8rem]">이런 폴더는 없어요</span> : null}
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

// ---------- 장면 1. 주소 찾기 ----------

function SceneRoute() {
  return (
    <Lanes>
      <Browser
        url={
          <>
            localhost:3000
            <Mark on="2-" tight>/posts</Mark>
            <Mark on="3-" tight>/2</Mark>
          </>
        }
      >
        <Swap show="0-3">
          <Wait>어느 파일이 이 주소를 맡을지 찾는 중이에요.</Wait>
        </Swap>
        <Swap show="4-">
          <Nav />
          <Title>게시글 번호: 2</Title>
          <LikeChip count={0} />
        </Swap>
      </Browser>
      <Tree
        label="app 폴더 구조"
        rows={[
          { name: "app/", depth: 0, dir: true, mark: "1-", extra: <Reveal show="1-1" inline><span className={PILL_SERVER}>여기서 출발</span></Reveal> },
          { name: "layout.tsx", depth: 1 },
          { name: "page.tsx", depth: 1, extra: <Reveal show="5-" inline><span className={`${MONO} ${PILL_SERVER}`}>/</span></Reveal> },
          { name: "not-found.tsx", depth: 1 },
          { name: "about/", depth: 1, dir: true },
          { name: "page.tsx", depth: 2, extra: <Reveal show="5-" inline><span className={`${MONO} ${PILL_SERVER}`}>/about</span></Reveal> },
          { name: "posts/", depth: 1, dir: true, mark: "2-" },
          { name: "page.tsx", depth: 2, extra: <Reveal show="5-" inline><span className={`${MONO} ${PILL_SERVER}`}>/posts</span></Reveal> },
          { name: "loading.tsx", depth: 2 },
          { name: "[id]/", depth: 2, dir: true, mark: "3-", extra: <Reveal show="3-" inline><span className={`${MONO} ${PILL_MARK}`}>id = &quot;2&quot;</span></Reveal> },
          {
            name: "page.tsx",
            depth: 3,
            mark: "4-",
            extra: <Reveal show="5-" inline><span className={`${MONO} ${PILL_SERVER}`}>/posts/1, /posts/2, ...</span></Reveal>,
          },
        ]}
      />
    </Lanes>
  );
}

// ---------- 장면 2. layout 액자 ----------

function SceneLayout() {
  return (
    <div className="mx-auto w-full max-w-xl">
      <Browser
        tab={<Mark on="4-">My Blog</Mark>}
        url={
          <>
            localhost:3000
            <Swap show="0-1" inline>/</Swap>
            <Swap show="2" inline>/posts</Swap>
            <Swap show="3-" inline>/about</Swap>
          </>
        }
      >
        <div className="relative border-4 border-accent px-2.5 pt-7 pb-2.5 dark:border-accent-dark">
          <span className="absolute top-0 left-0 bg-accent px-2 py-px font-mono text-[0.78rem] font-semibold text-surface dark:bg-accent-dark dark:text-background-dark">
            app/layout.tsx
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Nav marks={["1", "2", "3-"]} />
            <Reveal show="2-" inline>
              <span className={PILL_MARK}>메뉴는 그대로</span>
            </Reveal>
          </div>
          <div className="relative mt-2 min-h-[8rem] border-[3px] border-dashed border-warn px-2.5 pt-7 pb-2.5 dark:border-warn-dark">
            <span className="absolute top-0 left-0 bg-warn px-2 py-px font-mono text-[0.78rem] font-semibold text-surface dark:bg-warn-dark dark:text-background-dark">
              {"{children}"}
            </span>
            <Swap show="0">
              <Wait>{rich("아직 비어 있는 자리예요. 주소에 맞는 `page.tsx`가 여기로 들어와요.")}</Wait>
            </Swap>
            <Swap show="1">
              <span className={`font-mono text-[0.8rem] ${MUTED}`}>app/page.tsx</span>
              <Title>My Blog</Title>
              <p>Next.js로 만드는 나의 블로그</p>
            </Swap>
            <Swap show="2">
              <span className={`font-mono text-[0.8rem] ${MUTED}`}>app/posts/page.tsx</span>
              <Title>게시글 목록</Title>
              <PostList />
            </Swap>
            <Swap show="3-">
              <span className={`font-mono text-[0.8rem] ${MUTED}`}>app/about/page.tsx</span>
              <p className="mt-2">About</p>
            </Swap>
          </div>
        </div>
      </Browser>
    </div>
  );
}

// ---------- 장면 3. 기다리는 화면 ----------

// 1단계에서 0.5초 기다림을 막대로 보여 준다(2.2초 동안 찬다). 움직임 줄이기면 바로 꽉 찬다.
function WaitBar() {
  const step = useSceneStep();
  return (
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-line dark:bg-line-dark">
      {step === 1 ? (
        <i
          key="run"
          className="block h-full w-full bg-accent transition-[width] duration-[2200ms] ease-linear starting:w-0 motion-reduce:transition-none dark:bg-accent-dark"
        />
      ) : (
        <i className={`block h-full bg-accent dark:bg-accent-dark ${step > 1 ? "w-full" : "w-0"}`} />
      )}
    </div>
  );
}

function SceneLoading() {
  return (
    <Lanes>
      <Lane side="server" title="서버" sub="`app/posts/page.tsx` 실행">
        <Reveal show="1-">
          <Box head="5번 줄">
            <CodeLines>await new Promise(... 500)</CodeLines>
            <WaitBar />
            <p className="mt-1 text-[0.8rem]">
              <Swap show="1" inline>0.5초 기다리는 중</Swap>
              <Swap show="2-" inline>기다림 끝</Swap>
            </p>
          </Box>
        </Reveal>
        <Reveal show="2-">
          <Box head="8번 줄">
            <CodeLines>const posts = await getPosts();</CodeLines>
            <ol className="mt-1.5 flex flex-col gap-1">
              {POSTS.map((p, i) => (
                <li key={p} className="bg-accent/10 px-2 py-0.5 text-[0.85rem] dark:bg-accent-dark/15">
                  {i + 1}. {p}
                </li>
              ))}
            </ol>
          </Box>
        </Reveal>
        <Reveal show="3-">
          <Box>
            <span className={PILL_SERVER}>완성</span> 글 제목을 채운 화면을 브라우저로 보내요.
          </Box>
        </Reveal>
      </Lane>
      <Lane side="client" title="브라우저" sub="내가 보는 화면">
        <Browser
          url={
            <>
              localhost:3000
              <Swap show="0" inline>/</Swap>
              <Swap show="1-" inline>/posts</Swap>
            </>
          }
        >
          <Nav marks={["99", "0", "99"]} />
          <Swap show="0">
            <Title>My Blog</Title>
            <p>Next.js로 만드는 나의 블로그</p>
            <Corner>
              <span className={`${MONO} ${PILL_GRAY}`}>11ms</span>
            </Corner>
          </Swap>
          <Swap show="1-3">
            <p className="mt-2">게시글 불러오는중 ...</p>
            <Corner>
              <span className={`${MONO} ${PILL_CLIENT}`}>loading.tsx, 41ms</span>
            </Corner>
          </Swap>
          <Swap show="4-">
            <Title>게시글 목록</Title>
            <PostList />
            <Corner>
              <span className={`${MONO} ${PILL_SERVER}`}>page.tsx, 541ms</span>
            </Corner>
          </Swap>
        </Browser>
      </Lane>
    </Lanes>
  );
}

// ---------- 장면 4. 서버와 브라우저 ----------

function LikeChip({ count, live = false, tapKey }: { count: number; live?: boolean; tapKey?: number }) {
  return (
    <span
      className={`relative mt-1.5 inline-flex min-h-10 items-center gap-1.5 border-[1.5px] bg-surface px-3.5 text-body dark:bg-surface-dark ${
        live
          ? "border-action ring-[3px] ring-action/30 dark:border-action-dark dark:ring-action-dark/35"
          : "border-line dark:border-line-dark"
      }`}
    >
      <Heart className="h-4 w-4 shrink-0" fill="currentColor" aria-label="하트" />
      <span data-likes>{count}</span>
      {tapKey !== undefined ? (
        // 누른 자리에 퍼지는 고리. 단계가 바뀔 때마다 새로 붙어 한 번 퍼진다.
        <span
          key={tapKey}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-2 scale-125 border-[3px] border-action opacity-0 transition-[opacity,scale] duration-700 ease-out starting:scale-80 starting:opacity-100 motion-reduce:hidden dark:border-action-dark"
        />
      ) : null}
    </span>
  );
}

function LiveLike() {
  const step = useSceneStep();
  const count = step >= 5 ? 2 : step === 4 ? 1 : 0;
  const tap = step === 4 || step === 5 ? step : undefined;
  return <LikeChip count={count} live={step >= 3} tapKey={tap} />;
}

function SceneServerClient() {
  return (
    <Lanes>
      <Lane side="server" title="서버" sub="HTML을 만드는 곳">
        <Box
          head={
            <>
              <span className={MONO}>app/posts/[id]/page.tsx</span> <span className={PILL_SERVER}>서버 컴포넌트</span>
            </>
          }
        >
          <CodeLines>
            {"<h1>게시글 번호: {id}</h1>\n<LikeButton />"}
          </CodeLines>
        </Box>
        <Reveal show="1-">
          <Box head="서버가 만든 HTML">
            <CodeLines>
              {"<h1>게시글 번호: 2</h1>\n<button>"}
              <Heart className="inline h-3.5 w-3.5 align-[-2px]" fill="currentColor" aria-label="하트" />
              {" 0</button>"}
            </CodeLines>
          </Box>
        </Reveal>
        <Reveal show="3-">
          <Box>이 파일의 코드는 서버에 남아요. 브라우저로 가지 않아요.</Box>
        </Reveal>
      </Lane>
      <Lane side="client" title="브라우저" sub="클릭에 반응하는 곳">
        <Browser url="localhost:3000/posts/2">
          <Swap show="0-1">
            <Wait>서버의 답을 기다리는 중이에요.</Wait>
          </Swap>
          <Swap show="2-">
            <Nav />
            <Title>게시글 번호: 2</Title>
            <LiveLike />
            <p className={`mt-2 text-[0.8rem] ${MUTED}`}>
              <Swap show="2" inline>아직 그림만 있는 버튼</Swap>
              <Swap show="3-" inline>이제 눌리는 버튼</Swap>
            </p>
          </Swap>
        </Browser>
        <Reveal show="3-">
          <Box
            head={
              <>
                <span className={MONO}>components/LikeButton.tsx</span> <span className={`${MONO} ${PILL_CLIENT}`}>&quot;use client&quot;</span>
              </>
            }
          >
            {rich("이 파일의 코드만 브라우저로 넘어와요. `useState`와 `onClick`이 여기서 돌아요.")}
          </Box>
        </Reveal>
      </Lane>
    </Lanes>
  );
}

// ---------- 장면 5. 없는 주소 ----------

function SceneNotFound() {
  return (
    <Lanes>
      <Browser
        url={
          <>
            localhost:3000
            <Mark on="1-" tight>/nothing</Mark>
          </>
        }
      >
        <Swap show="0-2">
          <Wait>어느 파일이 이 주소를 맡을지 찾는 중이에요.</Wait>
        </Swap>
        <Swap show="3-">
          <Nav />
          <p className="mt-2">없는 페이지 입니다.</p>
          <Corner>
            <span className="font-mono font-bold text-destructive dark:text-destructive-dark">404</span>
          </Corner>
        </Swap>
      </Browser>
      <Tree
        label="app 폴더 구조"
        rows={[
          { name: "app/", depth: 0, dir: true, mark: "1" },
          { name: "layout.tsx", depth: 1 },
          { name: "page.tsx", depth: 1 },
          { name: "not-found.tsx", depth: 1, mark: "2-", extra: <Reveal show="2-" inline><span className={PILL_MARK}>대신 이 파일</span></Reveal> },
          { name: "about/", depth: 1, dir: true },
          { name: "posts/", depth: 1, dir: true },
          { name: "nothing/", depth: 1, dir: true, ghost: true, show: "1-" },
        ]}
      />
    </Lanes>
  );
}

// ---------- 장면 6. 카페 앱과 견주기 ----------

function Num({ n }: { n: number }) {
  return (
    <span className="mr-1.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-action text-[0.8rem] font-bold text-surface dark:bg-action-dark dark:text-background-dark">
      {n}
    </span>
  );
}

function HtmlBox({ children }: { children: string }) {
  return (
    <code className="mt-1 block overflow-x-auto bg-surface-2 px-2.5 py-1.5 font-mono text-[0.8rem] leading-relaxed whitespace-pre dark:bg-surface-2-dark" data-scroll-ok>
      {children}
    </code>
  );
}

function SceneCompare() {
  return (
    <Lanes>
      <Lane side="client" title="카페 앱 (Vite)" sub="브라우저에서 받아요">
        <Reveal show="1-">
          <Box>
            <Num n={1} />
            {rich("`useState`로 빈 상자 만들기")}
          </Box>
        </Reveal>
        <Reveal show="2-">
          <Box>
            <Num n={2} />
            {rich("`useEffect`가 화면이 뜬 뒤 실행")}
          </Box>
        </Reveal>
        <Reveal show="3-">
          <Box>
            <Num n={3} />
            {rich("`fetch`로 받아 `setRemoteMenus(data)`")}
          </Box>
        </Reveal>
        <Reveal show="5-">
          <Box head="처음 받는 HTML">
            <HtmlBox>{'<div id="root"></div>'}</HtmlBox>
            <p className="mt-1">빈 상자예요.</p>
          </Box>
        </Reveal>
      </Lane>
      <Lane side="server" title="블로그 (Next.js)" sub="서버에서 받아요">
        <Reveal show="4-">
          <Box head={<><span className={MONO}>app/posts/page.tsx</span>, 한 줄</>}>
            <CodeLines>const posts = await getPosts();</CodeLines>
          </Box>
        </Reveal>
        <Reveal show="5-">
          <Box head="처음 받는 HTML">
            <HtmlBox>{POSTS.map((p) => `<li>${p}</li>`).join("\n")}</HtmlBox>
            <p className="mt-1">글 제목이 이미 들어 있어요.</p>
          </Box>
        </Reveal>
      </Lane>
    </Lanes>
  );
}

// ---------- 장면 목록과 설명 글 ----------

const SCENES: Scene[] = [
  {
    title: "주소 찾기",
    captions: [
      "주소창에 `/posts/2`를 쳤어요. Next.js는 이 주소를 `app` 폴더 안에서 폴더 이름으로 찾아가요.",
      "출발점은 늘 `app` 폴더예요. 주소 맨 앞의 `/`가 `app`이에요.",
      "주소의 첫 조각 `posts`와 이름이 같은 폴더로 들어가요.",
      '다음 조각은 `2`예요. `2`라는 폴더는 없지만 대괄호 폴더 `[id]`는 무엇이 와도 받아요. 이때 `id`는 "2"예요. 이것이 **동적 경로(Dynamic Route)**예요.',
      "그 폴더의 `page.tsx`가 화면을 만들어요. 폴더에 `page.tsx`가 있어야 주소가 열려요.",
      "다른 주소도 같은 규칙이에요. 폴더가 주소가 되고, `page.tsx`가 화면이 돼요.",
    ],
    render: () => <SceneRoute />,
  },
  {
    title: "layout 액자",
    captions: [
      "`app/layout.tsx`는 모든 화면을 감싸는 액자예요. 위에 메뉴가 있고, 가운데 `{children}` 자리가 비어 있어요.",
      "주소가 `/`이면 `app/page.tsx`가 `children` 자리에 끼워져요.",
      "메뉴에서 글 목록을 누르면 안쪽만 `app/posts/page.tsx`로 바뀌어요. 메뉴는 다시 그려지지 않고 그대로 남아요.",
      "소개를 눌러도 같아요. 액자는 그대로이고 안쪽만 `app/about/page.tsx`로 바뀌어요.",
      '`layout.tsx`의 `metadata`에 쓴 제목도 액자의 일부예요. 그래서 어느 화면에서나 탭 제목이 "My Blog"예요.',
    ],
    render: () => <SceneLayout />,
  },
  {
    title: "기다리는 화면",
    captions: [
      "홈에서 메뉴의 글 목록을 눌렀어요. 이제 서버가 `app/posts/page.tsx`를 실행해요.",
      "서버는 `await`에서 0.5초를 기다려요. 그동안 브라우저에는 `loading.tsx`가 먼저 보여요. 누른 지 41ms 만이에요.",
      "기다림이 끝나면 `await getPosts()`로 글 3개를 받아요. 이 일은 전부 서버에서 일어나요.",
      "서버가 글 제목을 채운 화면을 완성해 브라우저로 보내요.",
      '541ms에 "불러오는중"이 목록으로 바뀌어요. 메뉴는 처음부터 끝까지 그대로였어요.',
    ],
    render: () => <SceneLoading />,
  },
  {
    title: "서버와 브라우저",
    captions: [
      '`/posts/2`를 열어요. `page.tsx`는 **서버 컴포넌트(Server Component)**이고, `"use client"`가 붙은 `LikeButton.tsx`만 **클라이언트 컴포넌트(Client Component)**예요.',
      "서버가 페이지를 HTML로 만들어요. 버튼의 첫 모습 `♥ 0`도 이 HTML에 들어 있어요.",
      "HTML이 브라우저에 도착해 화면이 보여요. 아직은 그림만 있는 버튼이에요.",
      "`LikeButton.tsx`의 코드만 브라우저로 넘어와 버튼에 붙어요. `page.tsx`의 코드는 서버에 남아요.",
      "버튼을 누르면 브라우저 안에서 `setLikes`가 돌아 `♥ 1`이 돼요. 서버에 다시 묻지 않아요.",
      "한 번 더 누르면 `♥ 2`예요. 이 숫자는 `useState`라 이 화면에만 살아 있어요. 다른 주소에 갔다 오면 0부터 다시 시작해요.",
    ],
    render: () => <SceneServerClient />,
  },
  {
    title: "없는 주소",
    captions: [
      "이번에는 없는 주소 `/nothing`을 쳤어요.",
      "`app` 폴더 안에 `nothing`이라는 폴더가 없어요. 갈 곳이 없어요.",
      "이럴 때 Next.js는 `app/not-found.tsx`를 써요. 파일 이름만 맞추면 알아서 찾아요.",
      '"없는 페이지 입니다."가 보이고 상태 코드는 404예요. 이 화면도 액자(`layout.tsx`) 안에 그려져서 메뉴는 그대로예요.',
    ],
    render: () => <SceneNotFound />,
  },
  {
    title: "카페 앱과 견주기",
    captions: [
      '카페 앱(Vite)과 견줘 봐요. 둘 다 "목록을 받아서 보여 주기"라는 같은 일을 해요.',
      "카페 앱 1단계예요. `useState`로 빈 상자를 먼저 만들어요.",
      "2단계예요. 화면이 한 번 그려진 뒤에야 `useEffect`가 실행돼요.",
      "3단계예요. 그 안에서 `fetch`로 메뉴를 받고 상자를 채워 다시 그려요. 전부 브라우저에서 일어나요.",
      "블로그는 서버 컴포넌트에서 `await getPosts()` 한 줄이에요. `useState`도 `useEffect`도 없어요.",
      "그래서 처음 받는 HTML이 달라요. 카페 앱은 빈 상자였고, 블로그는 글 제목 3개가 이미 글자로 들어 있어요.",
    ],
    render: () => <SceneCompare />,
  },
];

export function NextjsBlogScenes() {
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
      <SceneStepper scenes={SCENES} label="36회차 장면 고르기" />
    </div>
  );
}
