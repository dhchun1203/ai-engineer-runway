import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { MDXContent } from "@/components/mdx-content";
import { PageBookmark } from "@/components/page-bookmark";
import { PrintButton } from "@/components/print-button";
import { projectComponents } from "@/components/projects/project-components";
import { StageChips } from "@/components/stage-chips";
import { formatPeriod, getOrderedProjects, getProjectBySlug } from "@/content/project-helpers";

// 프로젝트 기록 리더. 완전 정적이고 진도와 퀴즈가 없다. 목차 막대와 책갈피는 수업 레슨 리더와 같다.

const ARTICLE_ID = "project-article";

export function generateStaticParams() {
  return getOrderedProjects().map((project) => ({ slug: project.slug }));
}

export async function generateMetadata(props: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const project = getProjectBySlug(slug);
  if (!project) return {};
  return { title: `${project.title} | 프로젝트`, description: project.summary };
}

export default async function ProjectPage(props: PageProps<"/projects/[slug]">) {
  const { slug } = await props.params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  const facts = [
    { label: "기간", value: formatPeriod(project.start, project.end) },
    { label: "팀", value: project.team },
    { label: "내가 맡은 일", value: project.role },
    { label: "기술", value: project.stack.join(", ") },
  ];

  return (
    <main className="relative mx-auto flex w-full max-w-3xl min-[1800px]:max-w-4xl flex-1 flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8">
      <PageBookmark pageKey={`project:${project.slug}`} pageTitle={project.title} articleId={ARTICLE_ID} />
      <article className="flex flex-col gap-8">
        <header className="flex flex-col gap-4">
          <Link
            href="/projects"
            data-print-hide
            className="nav-link tap-feedback flex w-fit min-h-11 items-center gap-1.5 text-label font-bold text-muted dark:text-muted-dark"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            프로젝트
          </Link>
          <h1 className="text-display font-black break-keep">{project.title}</h1>
          <p className="text-subhead font-normal leading-relaxed break-keep">{project.summary}</p>
          <dl className="flex flex-col border-y border-line text-body dark:border-line-dark">
            {facts.map((f) => (
              <div key={f.label} className="grid grid-cols-1 gap-x-4 border-t border-line py-2.5 first:border-t-0 sm:grid-cols-[8rem_minmax(0,1fr)] dark:border-line-dark">
                <dt className="text-label leading-relaxed text-badge-neutral-text dark:text-badge-neutral-text-dark">{f.label}</dt>
                <dd className="font-bold break-keep">{f.value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-label font-normal text-badge-neutral-text dark:text-badge-neutral-text-dark">약 {project.readingMinutes}분 읽기</span>
            <PrintButton />
          </div>
        </header>

        <StageChips contentId={ARTICLE_ID} compact />

        <div id={ARTICLE_ID} className="prose dark:prose-invert max-w-none">
          <MDXContent code={project.code} components={projectComponents} />
        </div>
      </article>
    </main>
  );
}
