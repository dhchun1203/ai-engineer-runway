'use server';

// "복습 완료" 자기 신고 Server Action. 본문 순서가 곧 보안 계약이다 —
// hasUnlockCookie() 재검증 → getLessonBySlug() 존재 검증 다음에만 저장을
// 호출한다. lesson/[lessonId]/actions.ts의 완료 토글과 동일한 패턴이며, 같은
// 이유로 렌더 여부와 무관하게 이 함수가 스스로 재검증한다(Server Action은
// 컴파일된 POST 엔드포인트라 캡처된 요청이 재전송될 수 있다).
// scripts/check-review.mjs가 이 호출 순서를 문자 위치로 고정한다.

import { hasUnlockCookie } from '@/lib/auth';
import { getLessonBySlug } from '@/content/curriculum-helpers';
import { markLessonReviewed, readReviewStates, recordReviewJudgment as storeRecordReviewJudgment } from '@/lib/review-store';
import { REVIEW_JUDGMENTS, type ReviewJudgment } from '@/lib/review';
import { getClassLessonBySlug } from '@/content/class-lesson-helpers';
import { classReviewId } from '@/lib/class-logic';
import { computeDueClassSessions } from '@/lib/class-review';
import { todayInSeoul } from '@/lib/today';

/** 수업 회차의 간격 복습 "복습 완료"(2026-10-27). completeReview와 같은 순서로 스스로
 * 재검증한다: 로그인 확인 → 회차 존재 확인 → 저장. 상태는 lesson_review의
 * "class:<slug>" 행에 쌓인다(src/lib/class-review.ts). */
export async function completeClassReview(slug: string): Promise<void> {
  if (!(await hasUnlockCookie())) {
    throw new Error('unauthorized');
  }

  if (!getClassLessonBySlug(slug)) {
    throw new Error('invalid class lesson');
  }

  // /review는 회차 문제를 다 풀면 자동으로 이 액션을 부른다(2026-12-06). 두 탭이나 다시 풀기로
  // 같은 날 두 번 불려도 사다리가 두 칸 오르지 않게, 오늘 실제로 복습 차례인 회차만 올린다.
  const read = await readReviewStates();
  if (!read.ok) {
    throw new Error('review state unavailable');
  }
  const isDue = computeDueClassSessions(read.states, todayInSeoul()).some((due) => due.lesson.slug === slug);
  if (!isDue) return;

  await markLessonReviewed(classReviewId(slug));
}

export async function completeReview(lessonId: string): Promise<void> {
  if (!(await hasUnlockCookie())) {
    throw new Error('unauthorized');
  }

  if (!getLessonBySlug(lessonId)) {
    throw new Error('invalid lesson');
  }

  await markLessonReviewed(lessonId);
}

/** /review 세션의 O(맞음)/△(맞았지만 불안)/X(틀림) 판정 Server Action(quick
 * 260901-w04). completeReview와 동일한 순서로 스스로 재검증한다 — hasUnlockCookie
 * 실패 → throw, getLessonBySlug 없으면 → throw, questionIndex가 그 레슨
 * selfCheck 길이 범위를 벗어나면 → throw(위조 POST 방어), judgment도 화이트리스트로
 * 검증한다. 이 순서를 모두 통과한 다음에만 store를 호출한다. */
export async function recordReviewJudgment(
  lessonId: string,
  questionIndex: number,
  judgment: ReviewJudgment,
): Promise<void> {
  if (!(await hasUnlockCookie())) {
    throw new Error('unauthorized');
  }

  const lesson = getLessonBySlug(lessonId);
  if (!lesson) {
    throw new Error('invalid lesson');
  }

  if (
    !Number.isInteger(questionIndex) ||
    questionIndex < 0 ||
    questionIndex >= lesson.selfCheck.length
  ) {
    throw new Error('invalid question index');
  }

  if (!REVIEW_JUDGMENTS.includes(judgment)) {
    throw new Error('invalid judgment');
  }

  await storeRecordReviewJudgment(lessonId, questionIndex, judgment);
}
