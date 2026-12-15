"use client";

// 36회차(Next.js 첫 수업, 작은 블로그 my-blog) 4절: 33회차 카페 앱(Vite, useEffect + fetch)과
// 오늘 블로그(Next, 서버 컴포넌트)를 비교한다. 탭 둘: 브라우저가 처음 받는 HTML과 화면이 생기는 순서.
// 아래에는 목록, 상세 페이지의 컴포넌트 구조를 "use client" 경계(boundary)로 나눠 그린다.
// 실측(맥 크롬, Next 16.5.1): /posts 첫 HTML(배포 모드) 6,090바이트에 글 제목 3개가 글자로 들어 있고
// content 필드는 없다. 개발 모드에서 Link로 /posts에 가면 41ms에 loading, 541ms에 목록,
// 배포 모드에서는 40ms에 바로 목록(빌드 때 미리 만든 정적 페이지).

import { useState } from "react";
import { Check, Monitor, Server, X } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

type Side = "vite" | "next";
type Step = { where: "server" | "browser"; text: string; screen: string };

const STEPS: Record<Side, Step[]> = {
  vite: [
    { where: "browser", text: "HTML이 도착해요. 안에는 빈 `div`와 스크립트 한 줄뿐이에요.", screen: "(빈 화면)" },
    { where: "browser", text: "자바스크립트를 받아 실행해야 React가 화면을 그려요.", screen: "불러오는 중 ..." },
    { where: "browser", text: "`useEffect` 안의 `fetch`가 그제서야 메뉴 데이터를 요청해요.", screen: "불러오는 중 ..." },
    { where: "browser", text: "메뉴를 받아 `setState`로 다시 그려요.", screen: "아이스아메리카노 5,000원 ..." },
  ],
  next: [
    {
      where: "server",
      text: "서버가 빌드 때 `getPosts()`를 돌려 목록 HTML을 미리 만들어 둬요. 정적 렌더링(static rendering)이에요.",
      screen: "(서버 안)",
    },
    {
      where: "browser",
      text: "HTML이 도착하자마자 글 제목 3개가 보여요. 함께 오는 RSC 페이로드(RSC Payload)는 React가 화면 구조를 맞추는 데 써요.",
      screen: "게시글 목록 + 제목 3개",
    },
    {
      where: "browser",
      text: "상세 페이지(`/posts/[id]`)에서는 `LikeButton` 섬의 자바스크립트만 붙여 클릭이 살아나요. 하이드레이션(hydration)이에요.",
      screen: "하트 버튼을 누를 수 있음",
    },
  ],
};

const TITLES = ["React 기초 강의 - 10강", "Next.js 초보 강의", "자바스크립트 초보 강의"];

const SERVER_BOX = "border-accent bg-accent/8 dark:border-accent-dark dark:bg-accent-dark/12";
const CLIENT_BOX = "border-action bg-action/10 dark:border-action-dark dark:bg-action-dark/15";

function WhereChip({ where }: { where: Step["where"] }) {
  const server = where === "server";
  const Icon = server ? Server : Monitor;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-sm px-1.5 py-px text-[0.8rem] font-semibold text-surface dark:text-background-dark ${
        server ? "bg-accent dark:bg-accent-dark" : "bg-action dark:bg-action-dark"
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {server ? "서버" : "브라우저"}
    </span>
  );
}

// 시간 막대 하나: 0~600ms 사이에 구간을 칠한다.
function Timeline({ label, parts }: { label: string; parts: { from: number; to: number; text: string; tone: "load" | "list" }[] }) {
  const pct = (ms: number) => `${(ms / 600) * 100}%`;
  return (
    <div className="min-w-0">
      <p className="text-label font-semibold">{label}</p>
      <div className="relative mt-1 h-7 border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
        {parts.map((p) => (
          <div
            key={p.from}
            className={`absolute inset-y-0 ${
              p.tone === "load" ? "bg-warn/25 dark:bg-warn-dark/25" : "bg-ok/30 dark:bg-ok-dark/30"
            }`}
            style={{ left: pct(p.from), width: pct(p.to - p.from) }}
          />
        ))}
      </div>
      <div className="mt-0.5 flex flex-col gap-0.5">
        {parts.map((p) => (
          <p key={p.from} className="text-label leading-snug">
            <span className="font-mono font-semibold tabular-nums">{p.from}ms</span> {rich(p.text)}
          </p>
        ))}
      </div>
    </div>
  );
}

export function ServerClientSplit() {
  const [side, setSide] = useState<Side>("vite");

  return (
    <div data-figure className="not-prose panel @container my-6 min-w-0 p-4 sm:p-5">
      <div className="text-label font-bold">화면을 어디서 채우나</div>

      <div className="mt-2 flex flex-wrap gap-1.5" role="tablist" aria-label="앱 고르기">
        {(
          [
            { id: "vite", label: "33회차 카페 앱 (Vite)" },
            { id: "next", label: "오늘 블로그 (Next)" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            data-side={t.id}
            aria-selected={side === t.id}
            onClick={() => setSide(t.id)}
            className={`tap-feedback min-h-11 px-3 text-label font-semibold ${side === t.id ? "btn-action" : "btn"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 @xl:grid-cols-2">
        {/* 처음 받는 HTML */}
        <div data-first-html={side} className="min-w-0 border border-line bg-surface-2/40 px-3 py-2.5 dark:border-line-dark dark:bg-surface-2-dark/40">
          {side === "vite" ? (
            <>
              <p className="text-label font-bold">
                브라우저가 처음 받는 HTML
                <span className={`block font-normal ${MUTED}`}>{rich("실제 `index.html`의 `body`")}</span>
              </p>
              <div className="mt-1.5 font-mono text-label leading-relaxed [overflow-wrap:anywhere]">
                <div>{'<div id="root"></div>'}</div>
                <div>{'<script type="module"'}</div>
                <div className="pl-4">{'src="/src/main.tsx"></script>'}</div>
              </div>
              <p className={`mt-2 text-label leading-snug ${MUTED}`}>
                {rich("메뉴 이름은 한 글자도 없어요. 화면은 모두 브라우저에서 자바스크립트가 만들어요.")}
              </p>
            </>
          ) : (
            <>
              <p className="text-label font-bold">
                브라우저가 처음 받는 HTML
                <span className={`block font-normal ${MUTED}`}>{rich("`/posts`, 배포 모드, 6,090바이트")}</span>
              </p>
              <ul className="mt-1.5 flex flex-col gap-1">
                {TITLES.map((t) => (
                  <li key={t} className="flex min-w-0 items-start gap-1.5 text-label">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-ok dark:text-ok-dark" aria-label="들어 있음" />
                    <span className="min-w-0 font-semibold">{t}</span>
                  </li>
                ))}
                <li className="flex min-w-0 items-start gap-1.5 text-label">
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-destructive dark:text-destructive-dark" aria-label="안 들어 있음" />
                  <span className="min-w-0">{rich("글 내용(`content`) 필드는 없어요. 목록에서 쓰지 않았으니까요.")}</span>
                </li>
              </ul>
              <p className={`mt-2 text-label leading-snug ${MUTED}`}>
                {rich("제목 3개가 이미 글자로 들어 있어요. `getPosts()`는 서버에서 돌고 브라우저로 오지 않아요.")}
              </p>
            </>
          )}
        </div>

        {/* 화면이 생기는 순서 */}
        <div className="min-w-0 border border-line bg-surface px-3 py-2.5 dark:border-line-dark dark:bg-surface-dark">
          <p className="text-label font-bold">화면이 생기는 순서</p>
          <ol className="mt-1.5 flex flex-col gap-2">
            {STEPS[side].map((s, i) => (
              <li key={`${side}-${i}`} data-step={i + 1} className="flex min-w-0 gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-foreground text-[0.75rem] font-bold text-surface dark:bg-foreground-dark dark:text-background-dark">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <WhereChip where={s.where} />
                  <p className="mt-0.5 text-label leading-snug">{rich(s.text)}</p>
                  <p className={`text-[0.8rem] ${MUTED}`}>화면: {s.screen}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* 컴포넌트 구조와 경계 */}
      <div className="mt-3 border border-line px-3 py-2.5 dark:border-line-dark">
        <p className="text-label font-bold">오늘 블로그의 컴포넌트 구조</p>
        <div className="mt-2 grid grid-cols-1 gap-2 @lg:grid-cols-2">
          <div data-comp="PostsPage" className={`min-w-0 border-2 px-2.5 py-2 ${SERVER_BOX}`}>
            <p className="font-mono text-label font-bold">PostsPage</p>
            <p className="text-label font-semibold text-accent dark:text-accent-dark">서버 컴포넌트(Server Component)</p>
            <p className="mt-0.5 font-mono text-label leading-snug [overflow-wrap:anywhere]">async</p>
            <p className="font-mono text-label leading-snug [overflow-wrap:anywhere]">await getPosts()</p>
            <p className={`mt-1 text-[0.8rem] leading-snug ${MUTED}`}>{rich("`/posts` 목록. 이 컴포넌트의 코드와 글 데이터는 브라우저용 자바스크립트 파일에 들어가지 않아요.")}</p>
          </div>
          <div data-comp="PostPage" className={`min-w-0 border-2 px-2.5 py-2 ${SERVER_BOX}`}>
            <p className="font-mono text-label font-bold">PostPage</p>
            <p className="text-label font-semibold text-accent dark:text-accent-dark">서버 컴포넌트(Server Component)</p>
            <p className={`mt-0.5 text-[0.8rem] leading-snug ${MUTED}`}>{rich("`/posts/[id]` 상세")}</p>
            <div className="mt-2 border-t-2 border-dashed border-foreground pt-1.5 dark:border-foreground-dark">
              <p className="text-[0.8rem] font-bold">
                <span className="font-mono">{'"use client"'}</span> 경계(boundary)
              </p>
              <div data-comp="LikeButton" className={`mt-1.5 border-2 px-2.5 py-2 ${CLIENT_BOX}`}>
                <p className="font-mono text-label font-bold">LikeButton</p>
                <p className="text-label font-semibold text-action dark:text-action-dark">클라이언트 컴포넌트(Client Component)</p>
                <p className="mt-0.5 font-mono text-label leading-snug">useState, onClick</p>
                <p className={`mt-1 text-[0.8rem] leading-snug ${MUTED}`}>이 섬의 코드만 브라우저로 가요.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 실측 */}
      <div className="mt-3 border border-line bg-surface-2/40 px-3 py-2.5 dark:border-line-dark dark:bg-surface-2-dark/40">
        <p className="text-label font-bold">
          실측: <span className="font-mono">Link</span>로 <span className="font-mono">/posts</span>에 갈 때
        </p>
        <div className="mt-2 grid grid-cols-1 gap-3 @lg:grid-cols-2">
          <Timeline
            label="개발 모드"
            parts={[
              { from: 41, to: 541, text: "`게시글 불러오는중 ...`", tone: "load" },
              { from: 541, to: 600, text: "목록", tone: "list" },
            ]}
          />
          <Timeline label="배포 모드" parts={[{ from: 40, to: 600, text: "바로 목록 (빌드 때 미리 만든 정적 페이지)", tone: "list" }]} />
        </div>
      </div>

      <p className="mt-2.5 border-t border-line pt-2.5 text-center text-body font-bold dark:border-line-dark">
        데이터는 서버에서 미리 채워 오고, 눌러야 하는 부분만 브라우저로 보낸다
      </p>
    </div>
  );
}
