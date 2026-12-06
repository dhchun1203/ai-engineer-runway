"use client";

// /review의 수업 회차 한 줄(2026-12-06, A안). 평소엔 접힌 줄(회차, 제목, 몇 번째 복습)만 보이고,
// 펼칠 때만 문제 묶음을 그린다(밀린 회차가 많아도 문제를 한꺼번에 그리지 않게).
// 이번 방문에서 문제를 다 풀면 자동으로 복습 완료를 저장한다. 목록은 바로 바꾸지 않는다
// (해설을 읽는 도중에 문제가 사라지지 않게). 다음에 열면 이 회차는 다음 차례까지 빠져 있다.
// 설계: docs/superpowers/specs/2026-12-06-review-page-class-only-design.md

import { useCallback, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { BasecampQuizSet } from "@/components/basecamp/basecamp-quiz-set";
import { completeClassReview } from "@/app/review-actions";
import { GRADUATE_COUNT } from "@/lib/review";
import type { ClassQuizQuestion } from "@/content/class-sessions";

type SaveState = "idle" | "saving" | "done" | "failed";

export function ClassReviewRow({
  slug,
  session,
  title,
  permalink,
  rung,
  questions,
  keys,
  defaultOpen = false,
}: {
  slug: string;
  session: number;
  title: string;
  permalink: string;
  rung: number;
  questions: ClassQuizQuestion[];
  keys: string[];
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [save, setSave] = useState<SaveState>("idle");

  const markDone = useCallback(() => {
    setSave("saving");
    completeClassReview(slug)
      .then(() => setSave("done"))
      .catch(() => setSave("failed"));
  }, [slug]);

  const panelId = `class-review-${slug}`;

  return (
    <li className="panel flex flex-col">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="tap-feedback flex min-h-11 w-full items-center gap-3 p-4 text-left sm:px-5"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex flex-wrap items-center gap-2">
            <span className="chip text-label font-bold">{session}회차</span>
            <span className="text-label font-normal text-badge-neutral-text dark:text-badge-neutral-text-dark">
              {rung}/{GRADUATE_COUNT}번째 복습
              <span className="mx-2" aria-hidden="true">|</span>
              {questions.length}문제
            </span>
            {save === "done" ? (
              <span className="inline-flex items-center gap-1 text-label font-bold text-ok dark:text-ok-dark">
                <Check className="size-4 shrink-0" strokeWidth={3} aria-hidden="true" />
                복습 완료
              </span>
            ) : null}
          </span>
          <span className="text-subhead font-extrabold break-keep">{title}</span>
        </span>
        <ChevronDown
          className={`size-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div id={panelId} className="flex flex-col gap-4 border-t border-line p-4 dark:border-line-dark sm:p-5">
          {questions.length > 0 ? (
            <BasecampQuizSet questions={questions} keys={keys} onAllAnswered={markDone} />
          ) : (
            <p className="text-body break-keep">이 회차에는 복습 문제가 없어요. 레슨을 다시 훑어보세요.</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              role="status"
              className="text-label font-semibold break-keep text-badge-neutral-text dark:text-badge-neutral-text-dark"
            >
              {save === "saving"
                ? "복습 완료를 저장하고 있어요..."
                : save === "done"
                  ? "복습 완료했어요. 다음 차례가 되면 다시 나와요."
                  : save === "failed"
                    ? "복습 완료를 저장하지 못했어요."
                    : "문제를 다 풀면 자동으로 복습 완료돼요."}
            </p>
            {save === "failed" || (questions.length === 0 && save === "idle") ? (
              <button type="button" onClick={markDone} className="btn tap-feedback min-h-11 text-label">
                {save === "failed" ? "다시 저장" : "복습 완료"}
              </button>
            ) : null}
          </div>
          <Link href={permalink} className="chip tap-feedback min-h-11 w-fit items-center">
            레슨 다시 보기
          </Link>
        </div>
      ) : null}
    </li>
  );
}
