"use client";

// 26회차(HTML), 27회차(CSS): 코드를 고치면 아래(넓은 화면에서는 오른쪽)에 바로 그려 주는 칸.
// 그리는 곳은 sandbox를 다 잠근 iframe이라 스크립트, 폼 전송, 새 창이 동작하지 않는다.
// label은 칸 이름, stack은 넓은 화면에서도 결과를 아래에 크게 두는 배치다(Grid처럼 폭이 필요할 때).
// 글꼴은 브라우저 기본값 그대로 둔다(CSS를 배우기 전의 HTML 모습을 보여 주려고).

import { useId, useState } from "react";
import { rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

const PRESETS = {
  content: `<h1>나의 블로그 제목</h1>
<p>오늘 배운 <b>태그</b>를 적어요.</p>

<ol type="i">
  <li>Git &amp; GitHub</li>
  <li>Docker</li>
  <li>Python</li>
</ol>

<ul>
  <li>Database</li>
  <li>ML</li>
</ul>
<hr />`,
  table: `<table border="2">
  <tr>
    <th>이름</th>
    <th>점수</th>
  </tr>
  <tr>
    <td>홍길동</td>
    <td>70</td>
  </tr>
  <tr>
    <td>이몽룡</td>
    <td>90</td>
  </tr>
</table>`,
  form: `<p>
  <label for="userNameId">이름*</label>
  <input type="text" id="userNameId"
    placeholder="이름을 입력하세요" />
</p>
<p>
  <label for="male">남성</label>
  <input type="radio" id="male" name="gender" />
  <label for="female">여성</label>
  <input type="radio" id="female" name="gender" />
</p>
<p>
  <label for="tech1">Database</label>
  <input type="checkbox" id="tech1" />
  <label for="tech2">Python</label>
  <input type="checkbox" id="tech2" />
</p>
<p>
  <input type="date" />
</p>`,
  selector: `<style>
body { background-color: bisque; }
.btn { background-color: cadetblue; padding: 10px; }
nav a { color: #1d64b0; text-decoration: none; }
nav > b { color: crimson; }
</style>

<nav>
  <a href="#">소개</a>
  <b>바로 아래 b</b>
  <span><b>한 겹 안의 b</b></span>
</nav>
<p>문단이에요</p>
<button class="btn">구독하기</button>`,
  grid: `<style>
body { margin: 0; }
.page {
  display: grid;
  grid-template-columns: 100px 1fr 80px;
  grid-template-rows: auto 1fr auto;
  grid-template-areas:
    "header header header"
    "nav main aside"
    "footer footer footer";
  min-height: 100dvh;
  gap: 10px;
}
.page > * { background: #7fe5e5; padding: 8px; }
.p-header { grid-area: header; }
.p-nav { grid-area: nav; }
.p-main { grid-area: main; }
.p-aside { grid-area: aside; }
.p-footer { grid-area: footer; }
</style>

<div class="page">
  <header class="p-header">헤더</header>
  <nav class="p-nav">메뉴</nav>
  <main class="p-main">콘텐츠</main>
  <aside class="p-aside">광고</aside>
  <footer class="p-footer">저작권</footer>
</div>`,
  cards: `<style>
.card-list { display: flex; flex-wrap: wrap; gap: 1rem; }
.work-card {
  flex: 1 1 100px;
  border: 1px solid;
  border-radius: 10px;
  text-align: center;
  background-color: blueviolet;
  color: bisque;
}
</style>

<div class="card-list">
  <article class="work-card"><h3>할 일</h3></article>
  <article class="work-card"><h3>TIL</h3></article>
  <article class="work-card"><h3>포트폴리오</h3></article>
  <article class="work-card"><h3>스터디</h3></article>
</div>`,
} as const;

export function HtmlPlayground({
  preset = "content",
  tryThis,
  label = "고쳐 보는 HTML",
  stack = false,
}: {
  preset?: keyof typeof PRESETS;
  tryThis?: string;
  label?: string;
  stack?: boolean;
}) {
  const [code, setCode] = useState<string>(PRESETS[preset]);
  const id = useId();
  const changed = code !== PRESETS[preset];

  return (
    <div data-figure className="not-prose panel my-6 p-4 sm:p-5">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <label htmlFor={id} className="text-label font-bold">
          {label}
        </label>
        {changed ? (
          <button
            type="button"
            onClick={() => setCode(PRESETS[preset])}
            className="btn tap-feedback min-h-11 px-3 text-label font-semibold"
          >
            처음으로
          </button>
        ) : null}
      </div>
      <div className={`mt-2 grid grid-cols-1 gap-3 ${stack ? "" : "md:grid-cols-2"}`}>
        <textarea
          id={id}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          wrap="off"
          className="h-72 w-full resize-none overflow-auto rounded-md border border-line bg-surface-2 p-3 font-mono! text-body leading-relaxed dark:border-line-dark dark:bg-surface-2-dark dark:[color-scheme:dark]"
        />
        <iframe
          title="브라우저에 보이는 모습"
          sandbox=""
          srcDoc={`<!doctype html><html lang="ko"><head><meta charset="UTF-8"><meta name="color-scheme" content="light"></head><body>${code}</body></html>`}
          className="h-72 w-full rounded-md border border-line bg-white dark:border-line-dark"
        />
      </div>
      {tryThis ? <p className={`mt-2 text-label leading-relaxed ${MUTED}`}>{rich(tryThis)}</p> : null}
    </div>
  );
}
