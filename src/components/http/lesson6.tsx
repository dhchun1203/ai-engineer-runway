import type { ComponentType } from "react";
import { PendingSim } from "@/components/http/pending-sim";

// HTTP 뜯어보기 6편 전용 시각화 맵. 이 편의 그림과 시뮬레이터는 이 파일(과 이 편 전용 파일)에서만 등록한다.
export const lesson6Components: Record<string, ComponentType> = {
  CacheClock: (() => <PendingSim name="CacheClock" />) as ComponentType,
  HttpsPeek: (() => <PendingSim name="HttpsPeek" />) as ComponentType,
  OriginCompare: (() => <PendingSim name="OriginCompare" />) as ComponentType,
  CorsJudge: (() => <PendingSim name="CorsJudge" />) as ComponentType,
};
