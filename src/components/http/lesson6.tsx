import type { ComponentType } from "react";
import { CacheClock } from "@/components/http/l6-cache-clock";
import { CorsJudge } from "@/components/http/l6-cors-judge";
import { HttpsPeek } from "@/components/http/l6-https-peek";
import { OriginCompare } from "@/components/http/l6-origin-compare";

// HTTP 뜯어보기 6편 전용 시각화 맵. 이 편의 그림과 시뮬레이터는 이 파일(과 이 편 전용 파일)에서만 등록한다.
export const lesson6Components: Record<string, ComponentType> = {
  CacheClock: CacheClock as ComponentType,
  HttpsPeek: HttpsPeek as ComponentType,
  OriginCompare: OriginCompare as ComponentType,
  CorsJudge: CorsJudge as ComponentType,
};
