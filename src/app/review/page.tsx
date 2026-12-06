import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { hasUnlockCookie } from "@/lib/auth";
import { readReviewStates } from "@/lib/review-store";
import { todayInSeoul } from "@/lib/today";
import { MistakeNoteLink } from "@/components/mistake-note-link";
import { SpotIllustration } from "@/components/illustrations/spot-illustration";
import { ClassReviewRow } from "@/components/class/class-review-row";
import { readQuizAttempts } from "@/lib/quiz-attempt-store";
import {
  classAttemptStates,
  computeDueClassSessions,
  nextClassDueDate,
  pickSessionQuestions,
  splitClassReviewQueue,
  type DueClassSession,
} from "@/lib/class-review";
import { classQuizKey } from "@/lib/quiz-mistake-key";
import type { QuizAttemptRow } from "@/lib/quiz-attempt-store";

// /review 복습(2026-12-06 정리, 설계 docs/superpowers/specs/2026-12-06-review-page-class-only-design.md).
// 수업 회차 문제만 다룬다: 수업 다음 날, 3일 뒤, 7일 뒤에 그 회차 문제를 다시 꺼낸다.
// 하루에 "오늘 차례"는 최근 수업부터 3회차, 나머지는 접힌 "밀린 회차"로 둔다. 회차는 접힌 줄이고,
// 펼쳐서 문제를 다 풀면 자동으로 복습 완료(사다리 한 칸)가 저장된다.
// 예전 사전학습 레슨 자가점검(O, △, X)은 이 화면에서 뺐다(기록은 DB에 그대로 남아 있다).
// 쿠키가 있어야 복습 상태를 읽으므로 동적 렌더다.
export const dynamic = "force-dynamic";

/** 회차 하나의 간격 복습에서 낼 문항 수. */
const CLASS_REVIEW_QUESTIONS = 5;

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

function formatDay(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${m}월 ${d}일`;
}

function PageHeader({ message }: { message: string }) {
  return (
    <header className="panel-hero flex items-center justify-between gap-6 px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-display font-black">복습</h1>
        <p className="text-body font-normal break-keep">{message}</p>
        <div className="flex flex-wrap gap-x-5">
          <MistakeNoteLink variant="link" prefix="cl:" label="수업 오답 노트" />
          <Link
            href="/class/quiz"
            className="nav-link tap-feedback flex w-fit min-h-11 items-center gap-1.5 text-label font-bold text-accent dark:text-accent-dark"
          >
            수업 종합 퀴즈
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <SpotIllustration name="review" className="hidden w-28 shrink-0 sm:block lg:w-36" />
    </header>
  );
}

const INTRO =
  "수업 회차 문제를 수업 다음 날, 3일 뒤, 7일 뒤에 다시 풀어요. 한 회차 문제를 다 풀면 자동으로 복습 완료돼요.";

function Shell({ children, message = INTRO }: { children?: ReactNode; message?: string }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader message={message} />
      {children}
    </main>
  );
}

function rowsFor(list: DueClassSession[], attempts: ReturnType<typeof classAttemptStates>, today: string, openFirst: boolean) {
  return list.map((due, i) => {
    const questions = pickSessionQuestions(due.lesson.slug, attempts, today, CLASS_REVIEW_QUESTIONS);
    return (
      <ClassReviewRow
        key={due.lesson.slug}
        slug={due.lesson.slug}
        session={due.lesson.session}
        title={due.lesson.title}
        permalink={due.lesson.permalink}
        rung={due.rung}
        questions={questions}
        keys={questions.map((q) => classQuizKey(due.lesson.slug, q.id))}
        defaultOpen={openFirst && i === 0}
      />
    );
  });
}

export default async function ReviewPage() {
  // 무조건, 그리고 어떤 조회보다도 먼저 호출한다(홈, 레슨 페이지와 같은 게이트 순서).
  const unlocked = await hasUnlockCookie();
  if (!unlocked) {
    return <Shell message="복습은 로그인 후 이용할 수 있어요. 상단 메뉴 '계정'에서 로그인해 주세요." />;
  }

  const reviewRead = await readReviewStates();
  if (!reviewRead.ok) {
    return <Shell message="복습 상태를 불러오지 못했어요. 잠시 후 다시 시도해 주세요." />;
  }

  const today = todayInSeoul();
  const due = computeDueClassSessions(reviewRead.states, today);

  if (due.length === 0) {
    const next = nextClassDueDate(reviewRead.states, today);
    return (
      <Shell>
        <section className="panel flex flex-col gap-2 p-5">
          <p className="text-body font-bold break-keep">오늘 복습할 회차가 없어요.</p>
          <p className={`text-body leading-relaxed break-keep ${MUTED}`}>
            {next ? `다음 복습은 ${formatDay(next)}이에요. ` : ""}
            더 풀고 싶으면 수업 종합 퀴즈나 오답 노트를 열어 보세요.
          </p>
        </section>
      </Shell>
    );
  }

  // 풀이 기록을 못 읽으면 안 푼 문항 기준으로만 고른다.
  const attemptsRead = await readQuizAttempts();
  const attemptRows: QuizAttemptRow[] = attemptsRead.ok ? attemptsRead.rows : [];
  const attempts = classAttemptStates(attemptRows);
  const { today: todayList, backlog } = splitClassReviewQueue(due);

  return (
    <Shell>
      <section className="flex flex-col gap-4" aria-labelledby="review-today-heading">
        <div className="flex flex-col gap-1.5">
          <h2 id="review-today-heading" className="text-heading font-extrabold break-keep">
            오늘 차례 <span className={`text-label font-normal ${MUTED}`}>{todayList.length}회차</span>
          </h2>
          <p className={`text-label font-normal leading-relaxed break-keep ${MUTED}`}>
            최근 수업부터 하루 {todayList.length}회차씩 꺼내요. 줄을 눌러 펼치고 문제를 풀어 보세요.
          </p>
        </div>
        <ul className="flex flex-col gap-3">{rowsFor(todayList, attempts, today, true)}</ul>
      </section>

      {backlog.length > 0 ? (
        <details className="group">
          <summary className="tap-feedback flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <span className="flex flex-col gap-1">
              <span className="text-heading font-extrabold break-keep">
                밀린 회차 <span className={`text-label font-normal ${MUTED}`}>{backlog.length}개</span>
              </span>
              <span className={`text-label font-normal leading-relaxed break-keep ${MUTED}`}>
                여유가 있을 때 풀어요. 풀면 똑같이 복습 완료돼요.
              </span>
            </span>
            <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="mt-4 flex flex-col gap-3">{rowsFor(backlog, attempts, today, false)}</ul>
        </details>
      ) : null}
    </Shell>
  );
}
