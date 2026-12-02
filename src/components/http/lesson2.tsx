import type { ComponentType } from "react";
import { MethodVerbs, RequestLetter } from "@/components/http/l2-figures";
import { RequestBuilder } from "@/components/http/l2-request-builder";

// HTTP 뜯어보기 2편 전용 시각화 맵. 이 편의 그림과 시뮬레이터는 이 파일(과 이 편 전용 파일)에서만 등록한다.
export const lesson2Components: Record<string, ComponentType> = {
  RequestLetter: RequestLetter as ComponentType,
  MethodVerbs: MethodVerbs as ComponentType,
  RequestBuilder: RequestBuilder as ComponentType,
};
