// "HTTP 뜯어보기" 그림과 시뮬레이터가 같이 쓰는 이름표 부품. 무언가를 조각으로 가르는 곳마다
// 그 조각의 공식 명칭(표준 문서의 영문 이름)을 우리말 이름 옆에 붙인다.
// 훅이 없고 "use client"도 아니라서 서버 컴포넌트 그림과 클라이언트 시뮬레이터가 함께 쓴다.
// - Term: "스킴 (scheme)" 한 덩어리. 영문만 굳은 이름은 en만 준다.
// - TermList: 원문 아래에 놓는 "부르는 이름" 목록. 원문 글자는 건드리지 않고 이름만 옆에 적는다.

import type { ReactNode } from "react";
import { MUTED_TEXT as MUTED } from "@/components/http/http-tones";

export function Term({ ko, en, className = "" }: { ko?: string; en?: string; className?: string }) {
  return (
    <span className={className}>
      {ko}
      {ko && en ? " " : null}
      {en ? (
        <span lang="en" className={ko ? "font-medium" : ""}>
          {ko ? `(${en})` : en}
        </span>
      ) : null}
    </span>
  );
}

// code = 원문 속 글자(고정폭 칩), where = 자리 이름("첫 줄" 등), ko와 en = 부르는 이름, note = 한 줄 뜻
export type TermItem = { code?: string; where?: string; ko?: string; en?: string; note?: ReactNode };

export function TermList({ title = "부르는 이름", items, wide = false }: { title?: string; items: TermItem[]; wide?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 border-l-4 border-line pl-2.5 dark:border-line-dark">
      <p className={`text-label font-bold ${MUTED}`}>{title}</p>
      <ul className={`grid grid-cols-1 gap-x-4 gap-y-1.5 ${wide ? "sm:grid-cols-2" : ""}`}>
        {items.map((t, i) => (
          <li key={i} className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-label leading-snug">
            {t.code ? <code className="rounded-sm bg-surface-2 px-1 font-mono font-semibold [overflow-wrap:anywhere] dark:bg-surface-2-dark">{t.code}</code> : null}
            {t.where ? <span className={MUTED}>{t.where}</span> : null}
            {t.ko || t.en ? <Term ko={t.ko} en={t.en} className="font-bold break-keep" /> : null}
            {t.note ? <span className={`min-w-0 break-keep ${MUTED}`}>{t.note}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
