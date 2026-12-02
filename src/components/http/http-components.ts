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
};
