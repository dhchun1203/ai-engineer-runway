import type { ComponentType } from "react";
import { AuthVsForbidden, StatusFamilies } from "@/components/http/l3-figures";
import { StatusPlayground } from "@/components/http/l3-status-playground";

// HTTP 뜯어보기 3편 전용 시각화 맵. 이 편의 그림과 시뮬레이터는 이 파일(과 이 편 전용 파일)에서만 등록한다.
export const lesson3Components: Record<string, ComponentType> = {
  StatusFamilies: StatusFamilies as ComponentType,
  StatusPlayground: StatusPlayground as ComponentType,
  AuthVsForbidden: AuthVsForbidden as ComponentType,
};
