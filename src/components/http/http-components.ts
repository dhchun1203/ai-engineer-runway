import type { ComponentType } from "react";
import { lessonFigureComponents } from "@/components/lesson-figures/lesson-figure-components";
import { UrlAnatomy } from "@/components/http/url-anatomy";
import { RoundTripPlayer } from "@/components/http/round-trip-player";
import {
  AnnotatedLine,
  LayerPipe,
  MessageAnatomy,
  TimeBars,
  TimingWaterfall,
} from "@/components/http/http-figures";
import { lesson2Components } from "@/components/http/lesson2";
import { lesson3Components } from "@/components/http/lesson3";
import { lesson4Components } from "@/components/http/lesson4";
import { lesson5Components } from "@/components/http/lesson5";
import { lesson6Components } from "@/components/http/lesson6";

// "HTTP 뜯어보기" 리더에만 넘기는 MDX 부품 맵. 수업 레슨 그림 부품(Figure, Hint, Seq, Note 등)
// 위에 HTTP 전용 시뮬레이터와 그림(http-figures)을 더한다. MDX에서 부르는 이름과 키가 정확히 같아야 한다.
export const httpComponents: Record<string, ComponentType> = {
  ...lessonFigureComponents,
  UrlAnatomy: UrlAnatomy as ComponentType,
  RoundTripPlayer: RoundTripPlayer as ComponentType,
  AnnotatedLine: AnnotatedLine as ComponentType,
  MessageAnatomy: MessageAnatomy as ComponentType,
  LayerPipe: LayerPipe as ComponentType,
  TimeBars: TimeBars as ComponentType,
  TimingWaterfall: TimingWaterfall as ComponentType,
  // 2~6편 전용 맵. 편마다 자기 파일에서만 이름을 더한다(두 세션이 같은 파일을 고치지 않게).
  ...lesson2Components,
  ...lesson3Components,
  ...lesson4Components,
  ...lesson5Components,
  ...lesson6Components,
};
