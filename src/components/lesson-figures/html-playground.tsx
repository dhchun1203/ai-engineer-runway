"use client";

// 26회차(HTML): 코드를 고치면 아래(넓은 화면에서는 오른쪽)에 바로 그려 주는 칸.
// 그리는 곳은 sandbox를 다 잠근 iframe이라 스크립트, 폼 전송, 새 창이 동작하지 않는다.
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
} as const;

export function HtmlPlayground({ preset = "content", tryThis }: { preset?: keyof typeof PRESETS; tryThis?: string }) {
  const [code, setCode] = useState<string>(PRESETS[preset]);
  const id = useId();
  const changed = code !== PRESETS[preset];

  return (
    <div data-figure className="not-prose panel my-6 p-4 sm:p-5">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <label htmlFor={id} className="text-label font-bold">
          고쳐 보는 HTML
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
      <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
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
