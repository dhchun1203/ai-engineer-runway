import type { Metadata } from "next";
import Link from "next/link";
import { SpotIllustration } from "@/components/illustrations/spot-illustration";
import { getOrderedHttpLessons } from "@/content/http-lesson-helpers";
import { HttpTitle } from "@/components/http/http-title";

export const metadata: Metadata = {
  title: "HTTP 뜯어보기",
  description:
    "주소창에 URL을 치면 일어나는 일부터 상태 코드, fetch, 쿠키, 캐시와 CORS까지. 직접 눌러 보며 이해하는 번외 편.",
};

// 번외 "HTTP 뜯어보기" 목록. /concepts처럼 완전 정적이고 진도, 완료 상태를 읽지 않는다.
export default function HttpIndexPage() {
  const lessons = getOrderedHttpLessons();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="flex items-end justify-between gap-6">
        <div className="flex flex-col gap-3">
          <span className="chip w-fit text-label font-bold">번외 커리큘럼</span>
          <h1 className="text-display font-black break-keep">HTTP 뜯어보기</h1>
          <p className="max-w-2xl break-keep text-body font-normal leading-relaxed text-badge-neutral-text dark:text-badge-neutral-text-dark">
            브라우저와 서버가 주고받는 편지, HTTP를 지금 필요한 만큼만 뜯어봐요. <code>fetch</code>와
            API 수업 전에 읽어 두면 크롬 Network 탭과 <code>curl -i</code> 출력이 읽혀요. 정규 학습
            진행률과는 별개라 궁금한 편부터 골라 읽어도 돼요.
          </p>
        </div>
        <SpotIllustration name="http" className="hidden w-28 shrink-0 sm:block lg:w-36" />
      </header>

      <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {lessons.map((lesson, index) => (
          <li key={lesson.slug}>
            <Link
              href={lesson.permalink}
              className="card-interactive panel flex h-full min-h-11 flex-col gap-2 p-5"
            >
              <div className="flex items-baseline gap-2">
                <span className="shrink-0 text-label font-semibold text-badge-neutral-text dark:text-badge-neutral-text-dark">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h2 className="min-w-0 break-keep text-heading font-extrabold"><HttpTitle title={lesson.title} /></h2>
              </div>
              <p className="break-keep text-body font-normal leading-relaxed"><HttpTitle title={lesson.summary} /></p>
              <span className="mt-auto text-label font-normal text-badge-neutral-text dark:text-badge-neutral-text-dark">
                약 {lesson.readingMinutes}분 읽기
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
