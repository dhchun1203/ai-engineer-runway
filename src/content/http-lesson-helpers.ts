import { httpLessons } from "#site/content";

// 번외 "HTTP 뜯어보기"(httpLessons) 데이터 접근. order 오름차순이 곧 읽기 순서다.
// 정규 레슨(curriculum-helpers)과 분리된 컬렉션이라 진도, 일정, 복습 계산은 이 함수들을
// 참조하지 않는다.

export type HttpLesson = (typeof httpLessons)[number];

export function getOrderedHttpLessons(): HttpLesson[] {
  return [...httpLessons].sort((a, b) => a.order - b.order);
}

export function getHttpLessonBySlug(slug: string): HttpLesson | undefined {
  return httpLessons.find((l) => l.slug === slug);
}

// 리더 아래 이전/다음 이동. 묶음 안에서만 이어진다.
export function getAdjacentHttpLessons(slug: string): {
  prev: HttpLesson | null;
  next: HttpLesson | null;
} {
  const ordered = getOrderedHttpLessons();
  const idx = ordered.findIndex((l) => l.slug === slug);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? ordered[idx - 1] : null,
    next: idx < ordered.length - 1 ? ordered[idx + 1] : null,
  };
}
