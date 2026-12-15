"use client";

// 36회차(Next.js 첫 수업, 작은 블로그 my-blog) 2절: 주소마다 어떤 파일이 화면을 그리는지.
// 주소 버튼을 누르면 폴더 나무에서 쓰인 파일이 켜지고, 아래에 결과 화면과 상태 코드(status code)가 나온다.
// 결과 글자와 상태 코드는 맥 크롬에서 Next 16.5.1로 직접 잰 값이다.
// /posts는 개발 모드에서 loading.tsx의 "게시글 불러오는중 ..."이 약 0.5초 먼저 보여서, 그 순서를 흉내 낸다.

import { useEffect, useState } from "react";
import { File as FileIcon, Folder, Globe, Heart, RotateCw } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

type FileId = "layout" | "page" | "notFound" | "aboutPage" | "postsPage" | "postsLoading" | "idPage";
type FolderId = "app" | "about" | "posts" | "id";

type Node =
  | { kind: "folder"; id: FolderId; name: string; depth: number; term?: string }
  | { kind: "file"; id: FileId; name: string; depth: number; term: string };

const TREE: Node[] = [
  { kind: "folder", id: "app", name: "app/", depth: 0 },
  { kind: "file", id: "layout", name: "layout.tsx", depth: 1, term: "루트 레이아웃(root layout)" },
  { kind: "file", id: "page", name: "page.tsx", depth: 1, term: "페이지(page)" },
  { kind: "file", id: "notFound", name: "not-found.tsx", depth: 1, term: "찾을 수 없음 화면(not-found)" },
  { kind: "folder", id: "about", name: "about/", depth: 1, term: "경로 조각(route segment)" },
  { kind: "file", id: "aboutPage", name: "page.tsx", depth: 2, term: "페이지(page)" },
  { kind: "folder", id: "posts", name: "posts/", depth: 1, term: "경로 조각(route segment)" },
  { kind: "file", id: "postsPage", name: "page.tsx", depth: 2, term: "페이지(page)" },
  { kind: "file", id: "postsLoading", name: "loading.tsx", depth: 2, term: "로딩 화면(loading UI)" },
  { kind: "folder", id: "id", name: "[id]/", depth: 2, term: "동적 경로 조각(dynamic segment)" },
  { kind: "file", id: "idPage", name: "page.tsx", depth: 3, term: "페이지(page)" },
];

const PATH: Record<FileId, string> = {
  layout: "app/layout.tsx",
  page: "app/page.tsx",
  notFound: "app/not-found.tsx",
  aboutPage: "app/about/page.tsx",
  postsPage: "app/posts/page.tsx",
  postsLoading: "app/posts/loading.tsx",
  idPage: "app/posts/[id]/page.tsx",
};

type Route = {
  url: string;
  files: FileId[];
  folders: FolderId[];
  status: 200 | 404;
  loading?: boolean;
  postId?: string;
  memo?: string;
};

const ROUTES: Route[] = [
  { url: "/", files: ["layout", "page"], folders: ["app"], status: 200 },
  { url: "/about", files: ["layout", "aboutPage"], folders: ["app", "about"], status: 200 },
  {
    url: "/posts",
    files: ["layout", "postsLoading", "postsPage"],
    folders: ["app", "posts"],
    status: 200,
    loading: true,
    memo: "개발 모드에서는 `loading.tsx`의 `게시글 불러오는중 ...`이 약 0.5초 먼저 보이고, 그다음 목록이 나와요.",
  },
  {
    url: "/posts/2",
    files: ["layout", "postsLoading", "idPage"],
    folders: ["app", "posts", "id"],
    status: 200,
    postId: "2",
    memo: "주소의 `2`가 `[id]` 칸에 들어가 `params`로 넘어와요. 숫자처럼 보여도 문자열이에요.",
  },
  {
    url: "/posts/999",
    files: ["layout", "postsLoading", "idPage"],
    folders: ["app", "posts", "id"],
    status: 200,
    postId: "999",
    memo: "없는 글 번호인데도 200이에요. 수업 코드는 아직 `getPost`로 글을 찾지 않고 `params`의 번호만 그대로 보여 주기 때문이에요.",
  },
  {
    url: "/nope",
    files: ["layout", "notFound"],
    folders: ["app"],
    status: 404,
    memo: "`nope` 폴더가 없어서 맞는 `page.tsx`가 없어요. 그래서 `not-found.tsx`가 404로 그려져요.",
  },
];

const POSTS = ["React 기초 강의 - 10강", "Next.js 초보 강의", "자바스크립트 초보 강의"];

function Screen({ route, showLoading }: { route: Route; showLoading: boolean }) {
  if (route.url === "/") {
    return (
      <>
        <p className="text-body font-bold">My Blog</p>
        <p className="text-label">Next.js로 만드는 나의 블로그</p>
      </>
    );
  }
  if (route.url === "/about") return <p className="text-body font-bold">About</p>;
  if (route.url === "/posts") {
    if (showLoading) return <p className="text-label">게시글 불러오는중 ...</p>;
    return (
      <>
        <p className="text-body font-bold">게시글 목록</p>
        <ul className="mt-1 list-disc pl-5 text-label leading-relaxed">
          {POSTS.map((p) => (
            <li key={p} className="text-accent underline dark:text-accent-dark">
              {p}
            </li>
          ))}
        </ul>
      </>
    );
  }
  if (route.postId) {
    return (
      <>
        <p className="text-body font-bold">게시글 번호: {route.postId}</p>
        <span className="mt-1.5 inline-flex items-center gap-1 border border-line bg-surface-2/60 px-2.5 py-1 text-label dark:border-line-dark dark:bg-surface-2-dark/60">
          <Heart className="h-3.5 w-3.5 shrink-0" fill="currentColor" aria-label="하트" />0
        </span>
      </>
    );
  }
  return <p className="text-body font-bold">없는 페이지 입니다.</p>;
}

export function RouteMap() {
  const [url, setUrl] = useState("/");
  const [showLoading, setShowLoading] = useState(false);
  const route = ROUTES.find((r) => r.url === url) ?? ROUTES[0];

  // /posts를 고르면 loading.tsx 화면을 0.5초 보여 준 뒤 목록으로 바꾼다.
  useEffect(() => {
    if (!showLoading) return;
    const t = window.setTimeout(() => setShowLoading(false), 500);
    return () => window.clearTimeout(t);
  }, [showLoading]);

  const go = (r: Route) => {
    setUrl(r.url);
    setShowLoading(Boolean(r.loading));
  };

  const lit = (n: Node) =>
    n.kind === "file" ? route.files.includes(n.id) : route.folders.includes(n.id);

  return (
    <div data-figure className="not-prose panel @container my-6 min-w-0 p-4 sm:p-5">
      <div className="text-label font-bold">주소 하나를 그리는 파일들</div>

      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="주소 고르기">
        {ROUTES.map((r) => (
          <button
            key={r.url}
            type="button"
            data-route={r.url}
            aria-pressed={r.url === url}
            onClick={() => go(r)}
            className={`tap-feedback min-h-11 px-3 font-mono text-label font-semibold ${r.url === url ? "btn-action" : "btn"}`}
          >
            {r.url}
          </button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* 폴더 나무 */}
        <div className="min-w-0 border border-line bg-surface px-3 py-2.5 dark:border-line-dark dark:bg-surface-dark">
          <p className="text-label font-bold">폴더 나무</p>
          <ul className="mt-1.5 flex flex-col gap-0.5">
            {TREE.map((n) => {
              const on = lit(n);
              const Icon = n.kind === "folder" ? Folder : FileIcon;
              return (
                <li
                  key={`${n.kind}-${n.id}`}
                  data-node={n.id}
                  data-on={on}
                  style={{ marginLeft: `${n.depth * 1.1}rem` }}
                  className={`flex min-w-0 flex-wrap items-center gap-x-1.5 border-l-4 px-1.5 py-0.5 ${
                    on
                      ? n.kind === "file"
                        ? "border-l-action bg-action/10 dark:border-l-action-dark dark:bg-action-dark/15"
                        : "border-l-accent dark:border-l-accent-dark"
                      : "border-l-transparent"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${on ? "" : MUTED}`} aria-hidden="true" />
                  <span className={`font-mono text-label ${on ? "font-bold" : MUTED}`}>{n.name}</span>
                  {n.term ? (
                    <span className={`text-[0.8rem] leading-snug ${on ? "font-semibold" : MUTED}`}>{n.term}</span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>

        {/* 결과 화면 */}
        <div className="flex min-w-0 flex-col gap-2">
          <div className="min-w-0 border-2 border-foreground bg-background dark:border-foreground-dark dark:bg-background-dark">
            <div className="flex min-w-0 flex-wrap items-center gap-2 border-b border-line px-2.5 py-1.5 dark:border-line-dark">
              <Globe className={`h-3.5 w-3.5 shrink-0 ${MUTED}`} aria-hidden="true" />
              <span data-url className="min-w-0 flex-1 font-mono text-label [overflow-wrap:anywhere]">
                localhost:3000{route.url}
              </span>
              <span
                data-status={route.status}
                className={`rounded-sm px-1.5 py-px font-mono text-[0.8rem] font-bold text-surface dark:text-background-dark ${
                  route.status === 200 ? "bg-ok dark:bg-ok-dark" : "bg-destructive dark:bg-destructive-dark"
                }`}
              >
                {route.status}
              </span>
            </div>
            <div className="px-3 py-2.5">
              <p className={`border-b border-dashed border-line pb-1.5 text-label dark:border-line-dark`}>
                <span className="text-accent underline dark:text-accent-dark">홈</span>
                <span className={MUTED}> | </span>
                <span className="text-accent underline dark:text-accent-dark">글 목록</span>
                <span className={MUTED}> | </span>
                <span className="text-accent underline dark:text-accent-dark">소개</span>
              </p>
              <div data-screen className="mt-2 min-h-[5.5rem]" aria-live="polite">
                <Screen route={route} showLoading={showLoading} />
              </div>
            </div>
          </div>

          <div className="min-w-0 border border-line bg-surface-2/40 px-3 py-2 dark:border-line-dark dark:bg-surface-2-dark/40">
            <p className="text-label font-bold">
              상태 코드(status code) <span className="font-mono">{route.status}</span>, 쓰인 파일
            </p>
            <ul className="mt-1 flex flex-col gap-0.5">
              {route.files.map((f) => (
                <li key={f} className="font-mono text-label [overflow-wrap:anywhere]">
                  {PATH[f]}
                </li>
              ))}
            </ul>
            {route.postId ? (
              <p className="mt-1.5 text-label">
                params: <span data-params className="font-mono font-semibold">{`{ id: "${route.postId}" }`}</span>
              </p>
            ) : null}
            {route.memo ? <p className={`mt-1.5 text-label leading-snug ${MUTED}`}>{rich(route.memo)}</p> : null}
            {route.loading ? (
              <button
                type="button"
                onClick={() => setShowLoading(true)}
                className="btn tap-feedback mt-2 min-h-11 px-3 text-label"
              >
                <RotateCw className="h-4 w-4 shrink-0" aria-hidden="true" />
                다시 열어 보기
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <p className={`mt-3 text-label leading-snug ${MUTED}`}>
        {rich(
          "모든 주소는 루트 레이아웃(root layout)인 `app/layout.tsx` 안에 그려져서, 위의 메뉴가 늘 같이 보여요. 폴더 이름이 주소의 경로 조각(route segment)이 되고, `[id]`처럼 대괄호 폴더는 아무 값이나 받는 동적 경로 조각(dynamic segment)이에요.",
        )}
      </p>
      <p className="mt-2.5 border-t border-line pt-2.5 text-center text-body font-bold dark:border-line-dark">
        폴더가 주소가 되고, page.tsx가 있어야 그 주소가 열린다
      </p>
    </div>
  );
}
