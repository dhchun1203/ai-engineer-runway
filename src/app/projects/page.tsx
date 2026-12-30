import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getProjectImage } from "@/components/projects/project-images";
import { formatPeriod, getOrderedProjects } from "@/content/project-helpers";

export const metadata: Metadata = {
  title: "프로젝트",
  description: "직접 만든 프로젝트에서 무엇을 고민했고, 어떤 문제를 어떻게 고쳤는지 남긴 기록.",
};

// 직접 만든 프로젝트 기록 목록. 완전 정적이다. 따라 만드는 실습 안내(/class/...-project)와는 다르다.
export default function ProjectsPage() {
  const projects = getOrderedProjects();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-display font-black break-keep">프로젝트</h1>
        <p className="max-w-2xl break-keep text-body font-normal leading-relaxed text-badge-neutral-text dark:text-badge-neutral-text-dark">
          직접 만든 서비스를 돌아보는 기록이에요. 무엇을 만들었는지보다 무엇을 고민했고, 문제를 어떻게 고쳤는지를 남겨요.
        </p>
      </header>

      <ul className="flex flex-col gap-6">
        {projects.map((project) => (
          <li key={project.slug}>
            <Link href={project.permalink} className="card-interactive panel grid grid-cols-1 md:grid-cols-2">
              <Image
                src={getProjectImage(project.cover)}
                alt=""
                unoptimized
                className="h-auto w-full border-b border-line md:h-full md:border-r md:border-b-0 md:object-cover md:object-left dark:border-line-dark"
              />
              <div className="flex min-w-0 flex-col gap-2 p-5">
                <h2 className="text-heading font-extrabold break-keep">{project.title}</h2>
                <p className="text-body font-normal leading-relaxed break-keep">{project.summary}</p>
                <p className="mt-auto pt-2 text-label leading-relaxed break-keep text-badge-neutral-text dark:text-badge-neutral-text-dark">
                  {formatPeriod(project.start, project.end)}
                  <br />
                  {project.team}, 약 {project.readingMinutes}분 읽기
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
