import Image from "next/image";
import { getProjectImage } from "@/components/projects/project-images";

// 프로젝트 화면 사진 묶음. name은 project-images.ts의 이름이다.
// unoptimized: /_next/static/ 주소 그대로 받아야 서비스 워커가 오프라인용으로 저장한다.
export function ProjectShots({ shots }: { shots: { name: string; alt: string; caption: string }[] }) {
  return (
    <div data-viz className={`not-prose my-6 grid grid-cols-1 gap-5 ${shots.length > 1 ? "sm:grid-cols-2" : ""}`}>
      {shots.map((s) => (
        <figure key={s.name} className="flex min-w-0 flex-col gap-2">
          <Image src={getProjectImage(s.name)} alt={s.alt} unoptimized className="h-auto w-full border border-line dark:border-line-dark" />
          <figcaption className="text-label leading-relaxed break-keep text-badge-neutral-text dark:text-badge-neutral-text-dark">{s.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}
