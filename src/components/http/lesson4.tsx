import type { ComponentType } from "react";
import { LabelSwitch } from "@/components/http/l4-label-switch";
import { JsonRoundTrip } from "@/components/http/l4-json-round-trip";
import { FetchStepper } from "@/components/http/l4-fetch-stepper";

// HTTP 뜯어보기 4편 전용 시각화 맵. 이 편의 그림과 시뮬레이터는 이 파일(과 이 편 전용 파일)에서만 등록한다.
export const lesson4Components: Record<string, ComponentType> = {
  LabelSwitch: LabelSwitch as ComponentType,
  JsonRoundTrip: JsonRoundTrip as ComponentType,
  FetchStepper: FetchStepper as ComponentType,
};
