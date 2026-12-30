import { projects } from "#site/content";

// 프로젝트 기록(/projects) 데이터 접근. 최근에 끝난 프로젝트가 먼저다. 진도, 일정, 복습과는 무관하다.

export type Project = (typeof projects)[number];

export function getOrderedProjects(): Project[] {
  return [...projects].sort((a, b) => b.end.localeCompare(a.end));
}

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

const day = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d };
};

// 2026년 12월 17일 ~ 29일 꼴. 달이나 해가 다르면 그 부분도 적는다.
export function formatPeriod(start: string, end: string): string {
  const a = day(start);
  const b = day(end);
  const tail = a.y !== b.y ? `${b.y}년 ${b.m}월 ${b.d}일` : a.m !== b.m ? `${b.m}월 ${b.d}일` : `${b.d}일`;
  return `${a.y}년 ${a.m}월 ${a.d}일 ~ ${tail}`;
}
