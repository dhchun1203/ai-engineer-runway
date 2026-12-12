import { GuideReader, guideMetadata } from "@/components/class/guide-reader";

// 미니 프로젝트 MOVIE PICK(2026-12-12): React 영화 앱을 빈 폴더에서 단계별로 조립한다. 절마다 조립 지도,
// 할 일, 함정, 확인, 접힌 정답 순서. 완전 정적. 본문은 src/content/guides/movie-pick-project.mdx.
export const metadata = guideMetadata("movie-pick-project");

export default function MoviePickProjectPage() {
  return <GuideReader slug="movie-pick-project" />;
}
