"use client";

// 수업 레슨 "익히기" 방식(2026-12-31)의 두 부품. 읽기만 하지 않고 중간중간 머리를 쓰게 한다.
//
// <Predict q="..." options={["...", "..."]} answer={1}>고른 뒤에 보일 풀이(MDX)</Predict>
//   코드를 돌리기 전에 결과를 예상한다. 하나를 고르기 전에는 풀이가 보이지 않는다. answer는 0부터.
// <Recall q="..." code>답(MDX)</Recall>
//   덮고 떠올린다. 먼저 빈칸에 써 보고 답과 나란히 비교한다. code를 주면 빈칸이 코드 글꼴이 된다.
//
// 기록은 남기지 않는다(기록하는 퀴즈는 맨 아래 확인 퀴즈가 맡는다). 풀이와 답은 DOM에 두고 숨기기만
// 해서, PDF로 저장하면 모두 펼쳐진 채 나온다.

import { useId, useState, type ReactNode } from "react";
import { Check, Eye, PencilLine, RotateCcw, X } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

const LABEL = "flex items-center gap-1.5 text-label font-bold text-accent dark:text-accent-dark";
// 풀이는 레슨 본문의 글꼴 규칙(prose)을 그대로 받아야 해서 not-prose 바깥에 둔다. not-prose 안에
// prose를 다시 넣어도 규칙이 살아나지 않는다. 그래서 틀 전체가 아니라 문제 쪽만 not-prose로 감싼다.
const ANSWER_BODY = "[&>:first-child]:mt-0 [&>figure:first-child>*]:mt-0! [&>:last-child]:mb-0";
const FRAME = "panel my-8 flex flex-col gap-3 p-4 sm:p-5";
const ASK = "not-prose flex flex-col gap-3";

function ResetButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      data-print-hide
      onClick={onClick}
      className="not-prose btn tap-feedback min-h-11 w-fit px-3 text-label font-semibold"
    >
      <RotateCcw className="size-4 shrink-0" aria-hidden="true" />
      다시 해 보기
    </button>
  );
}

export function Predict({
  q,
  options,
  answer,
  children,
}: {
  q: string;
  options: string[];
  answer: number;
  children: ReactNode;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const right = picked === answer;

  return (
    <section data-learn="predict" className={FRAME} aria-label="먼저 예상하기">
      <div className={ASK}>
        <p className={LABEL}>
          <Eye className="size-4 shrink-0" aria-hidden="true" />
          먼저 예상하기
        </p>
        <p className="text-body font-semibold leading-relaxed break-keep">{rich(q)}</p>
        <div className="flex flex-col gap-1.5" role="group" aria-label="예상 고르기">
          {options.map((option, i) => {
            let tone = "border-line dark:border-line-dark";
            if (answered && i === answer)
              tone = "border-ok font-semibold text-ok dark:border-ok-dark dark:text-ok-dark";
            else if (answered && i === picked)
              tone = "border-destructive text-destructive dark:border-destructive-dark dark:text-destructive-dark";
            else if (answered)
              tone = "border-line text-badge-neutral-text dark:border-line-dark dark:text-badge-neutral-text-dark";
            return (
              <button
                key={option}
                type="button"
                disabled={answered}
                aria-pressed={i === picked}
                onClick={() => setPicked(i)}
                className={`quiz-option tap-feedback flex min-h-11 w-full items-center gap-2 border px-3 py-2 text-left text-body break-keep ${tone}`}
              >
                <span className="min-w-0 flex-1">{rich(option)}</span>
                {answered && i === answer ? <Check className="size-4 shrink-0" aria-hidden="true" /> : null}
                {answered && i === picked && !right ? <X className="size-4 shrink-0" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      </div>
      <div
        role="status"
        className={`${answered ? "flex" : "hidden print:flex"} quiz-answer ${right || !answered ? "quiz-answer-right" : "quiz-answer-wrong"} flex-col gap-3 px-4 py-3.5`}
      >
        <p className="not-prose text-body font-bold">
          {right || !answered ? "맞아요" : "예상과 달라요. 이런 곳이 오래 남아요"}
        </p>
        <div className={ANSWER_BODY}>{children}</div>
        <ResetButton onClick={() => setPicked(null)} />
      </div>
    </section>
  );
}

export function Recall({ q, code = false, children }: { q: string; code?: boolean; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  return (
    <section data-learn="recall" className={FRAME} aria-label="덮고 떠올리기">
      <div className={ASK}>
        <p className={LABEL}>
          <PencilLine className="size-4 shrink-0" aria-hidden="true" />
          덮고 떠올리기
        </p>
        <label htmlFor={id} className="text-body font-semibold leading-relaxed break-keep">
          {rich(q)}
        </label>
        <textarea
          id={id}
          data-print-hide
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={code ? 4 : 2}
          placeholder={code ? "위를 보지 말고 코드로 써 보세요" : "위를 보지 말고 내 말로 써 보세요"}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className={`w-full resize-y border border-line bg-surface px-3 py-2 text-body leading-relaxed dark:border-line-dark dark:bg-surface-dark ${code ? "font-mono!" : ""}`}
        />
        {open ? null : (
          <button
            type="button"
            data-print-hide
            onClick={() => setOpen(true)}
            className="btn tap-feedback min-h-11 w-fit px-3 text-label font-semibold"
          >
            답과 비교하기
          </button>
        )}
      </div>
      <div
        className={`${open ? "flex" : "hidden print:flex"} quiz-answer quiz-answer-right flex-col gap-3 px-4 py-3.5`}
      >
        <div className={ANSWER_BODY}>{children}</div>
        <ResetButton
          onClick={() => {
            setOpen(false);
            setText("");
          }}
        />
      </div>
    </section>
  );
}
