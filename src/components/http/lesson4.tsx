import type { ComponentType } from "react";
import { PendingSim } from "@/components/http/pending-sim";

// HTTP 뜯어보기 4편 전용 시각화 맵. 이 편의 그림과 시뮬레이터는 이 파일(과 이 편 전용 파일)에서만 등록한다.
export const lesson4Components: Record<string, ComponentType> = {
  LabelSwitch: (() => <PendingSim name="LabelSwitch" />) as ComponentType,
  JsonRoundTrip: (() => <PendingSim name="JsonRoundTrip" />) as ComponentType,
  FetchStepper: (() => <PendingSim name="FetchStepper" />) as ComponentType,
};
