import type { StaticImageData } from "next/image";
import algoitAdmin from "@/content/projects/images/algoit/admin.jpg";
import algoitDetail from "@/content/projects/images/algoit/detail.jpg";
import algoitHome from "@/content/projects/images/algoit/home.jpg";
import algoitMypage from "@/content/projects/images/algoit/mypage.jpg";

// 프로젝트 화면 사진. public/static에 두면 velite가 빌드할 때 그 폴더를 비워 사진이 사라진다.
// import로 묶으면 /_next/static/ 주소가 되어 오프라인 저장에도 함께 들어간다.
const PROJECT_IMAGES: Record<string, StaticImageData> = {
  "algoit/admin": algoitAdmin,
  "algoit/detail": algoitDetail,
  "algoit/home": algoitHome,
  "algoit/mypage": algoitMypage,
};

export function getProjectImage(name: string): StaticImageData {
  const image = PROJECT_IMAGES[name];
  if (!image) throw new Error(`프로젝트 사진이 없습니다: ${name}`);
  return image;
}
