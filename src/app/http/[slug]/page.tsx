import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, List } from "lucide-react";
import { MDXContent } from "@/components/mdx-content";
import { httpComponents } from "@/components/http/http-components";
import { ReadingAssistant } from "@/components/reading-assistant/reading-assistant";
import { StageChips } from "@/components/stage-chips";
import { PageBookmark } from "@/components/page-bookmark";
import { HttpTitle, plainTitle } from "@/components/http/http-title";
import {
  getAdjacentHttpLessons,
  getHttpLessonBySlug,
  getOrderedHttpLessons,
} from "@/content/http-lesson-helpers";

// 번외 "HTTP 뜯어보기" 리더. 완전 정적이고 진도, 완료, 퀴즈가 없다. 레슨 리더 공통 장치
// (페이지당 책갈피 하나, 따라오는 목차 막대, 독서 도우미)는 수업 레슨 리더와 같게 둔다.

const HTTP_ARTICLE_ID = "http-article";

export function generateStaticParams() {
  return getOrderedHttpLessons().map((lesson) => ({ slug: lesson.slug }));
}

export async function generateMetadata(props: PageProps<"/http/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const lesson = getHttpLessonBySlug(slug);
  if (!lesson) return {};
  return { title: `${plainTitle(lesson.title)} | HTTP 뜯어보기`, description: plainTitle(lesson.summary) };
}

export default async function HttpLessonPage(props: PageProps<"/http/[slug]">) {
  const { slug } = await props.params;
  const lesson = getHttpLessonBySlug(slug);
  if (!lesson) {
    notFound();
  }
  const { prev, next } = getAdjacentHttpLessons(lesson.slug);
  const order = getOrderedHttpLessons().findIndex((l) => l.slug === lesson.slug) + 1;

  return (
    <main className="relative mx-auto flex w-full max-w-3xl min-[1800px]:max-w-4xl flex-1 flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8">
      <PageBookmark pageKey={`http:${lesson.slug}`} pageTitle={plainTitle(lesson.title)} articleId={HTTP_ARTICLE_ID} />
      <article className="flex flex-col gap-8">
        <header className="flex flex-col gap-3">
          <Link
            href="/http"
            className="nav-link tap-feedback flex w-fit min-h-11 items-center gap-1.5 text-label font-bold text-muted dark:text-muted-dark"
          >
            <List className="h-4 w-4 shrink-0" aria-hidden="true" />
            HTTP 뜯어보기
          </Link>
          <h1 className="text-display font-black break-keep">
            <HttpTitle title={lesson.title} />
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip text-label font-bold">번외 {order}편</span>
            <span className="text-label font-normal text-badge-neutral-text dark:text-badge-neutral-text-dark">
              약 {lesson.readingMinutes}분 읽기
            </span>
          </div>
        </header>

        <StageChips contentId={HTTP_ARTICLE_ID} compact />

        <div id={HTTP_ARTICLE_ID} className="prose dark:prose-invert max-w-none">
          <MDXContent code={lesson.code} components={httpComponents} />
        </div>

        <nav aria-label="HTTP 뜯어보기 이동" className="hairline grid grid-cols-1 gap-3 pt-6 sm:grid-cols-2">
          {prev ? (
            <Link href={prev.permalink} className="card-interactive panel flex min-h-11 flex-col gap-1 p-4">
              <span className="flex items-center gap-1.5 text-label font-bold text-badge-neutral-text dark:text-badge-neutral-text-dark">
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                이전
              </span>
              <span className="break-keep text-body font-bold"><HttpTitle title={prev.title} /></span>
            </Link>
          ) : (
            <span className="hidden sm:block" />
          )}
          {next ? (
            <Link
              href={next.permalink}
              className="card-interactive panel flex min-h-11 flex-col gap-1 p-4 text-right sm:items-end"
            >
              <span className="flex items-center gap-1.5 text-label font-bold text-badge-neutral-text dark:text-badge-neutral-text-dark">
                다음
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </span>
              <span className="break-keep text-body font-bold"><HttpTitle title={next.title} /></span>
            </Link>
          ) : (
            <Link
              href="/http"
              className="card-interactive panel flex min-h-11 items-center justify-end gap-2 p-4 text-body font-bold"
            >
              목록으로
              <List className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          )}
        </nav>
      </article>

      <ReadingAssistant articleId={HTTP_ARTICLE_ID} />
    </main>
  );
}
