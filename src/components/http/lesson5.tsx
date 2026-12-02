import type { ComponentType } from "react";
import { CookieAnatomy } from "@/components/http/l5-cookie-anatomy";
import { JwtInspector } from "@/components/http/l5-jwt-inspector";
import { LoginReplay } from "@/components/http/l5-login-replay";

// HTTP 뜯어보기 5편 전용 시각화 맵. 이 편의 그림과 시뮬레이터는 이 파일(과 이 편 전용 파일)에서만 등록한다.
export const lesson5Components: Record<string, ComponentType> = {
  CookieAnatomy: CookieAnatomy as ComponentType,
  LoginReplay: LoginReplay as ComponentType,
  JwtInspector: JwtInspector as ComponentType,
};
