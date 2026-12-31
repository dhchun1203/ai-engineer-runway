import type { ComponentType } from "react";
import {
  Blueprint,
  Boxes,
  DictView,
  FanOut,
  Figure,
  GateFlow,
  Hint,
  Inherit,
  Layers,
  Note,
  Relay,
  Seq,
  SharedRef,
  Trail,
} from "@/components/lesson-figures/figures";
import { CartSimulator } from "@/components/lesson-figures/cart-simulator";
import { BranchMergeSimulator } from "@/components/lesson-figures/branch-merge-simulator";
import { ConflictSimulator } from "@/components/lesson-figures/conflict-simulator";
import { SliceExplorer } from "@/components/lesson-figures/slice-explorer";
import { GuessInputChecker } from "@/components/lesson-figures/guess-input-checker";
import { PgVolumeSimulator } from "@/components/lesson-figures/pg-volume-simulator";
import { RpsSimulator } from "@/components/lesson-figures/rps-simulator";
import { CallSimulator } from "@/components/lesson-figures/call-simulator";
import { InstanceSimulator } from "@/components/lesson-figures/instance-simulator";
import { GitAreasSimulator } from "@/components/lesson-figures/git-areas-simulator";
import { PetSimulator } from "@/components/lesson-figures/pet-simulator";
import { SerialSimulator } from "@/components/lesson-figures/serial-simulator";
import { LockerCascadeSimulator } from "@/components/lesson-figures/locker-cascade-simulator";
import { WhereFilterSimulator } from "@/components/lesson-figures/where-filter-simulator";
import { QueryReplaySimulator } from "@/components/lesson-figures/query-replay-simulator";
import { TruncateSerialSimulator } from "@/components/lesson-figures/truncate-serial-simulator";
import { PandasMaskSimulator } from "@/components/lesson-figures/pandas-mask-simulator";
import { CafeBulkToggle, CafeHourChart } from "@/components/lesson-figures/cafe-mini-charts";
import { CafeApiPlayground } from "@/components/lesson-figures/cafe-api-playground";
import { AgeFillHistogram } from "@/components/lesson-figures/age-fill-histogram";
import { OfficeRegressionSimulator } from "@/components/lesson-figures/office-regression-simulator";
import { GradientDescentSimulator } from "@/components/lesson-figures/gradient-descent-simulator";
import { KnnVoteSimulator } from "@/components/lesson-figures/knn-vote-simulator";
import { AsyncTimeline } from "@/components/lesson-figures/async-timeline";
import { DomPlayground } from "@/components/lesson-figures/dom-playground";
import { HtmlPlayground } from "@/components/lesson-figures/html-playground";
import { BoxModelSimulator } from "@/components/lesson-figures/box-model-simulator";
import { FlexSimulator } from "@/components/lesson-figures/flex-simulator";
import { JsConsole } from "@/components/lesson-figures/js-console";
import { FormSubmitSimulator } from "@/components/lesson-figures/form-submit-simulator";
import { ScalingSimulator } from "@/components/lesson-figures/scaling-simulator";
import { CafeLayoutPreview } from "@/components/lesson-figures/cafe-layout-preview";
import { TypeNesting } from "@/components/lesson-figures/type-nesting";
import { PropsFlow } from "@/components/lesson-figures/props-flow";
import { CartStateSimulator } from "@/components/lesson-figures/cart-state-simulator";
import { ProxyRoutes } from "@/components/lesson-figures/proxy-routes";
import { EffectRunLog } from "@/components/lesson-figures/effect-run-log";
import { HookExtract } from "@/components/lesson-figures/hook-extract";
import { KeyIndexBug } from "@/components/lesson-figures/key-index-bug";
import { ClassAnatomy } from "@/components/lesson-figures/class-anatomy";
import { BreakpointSlider } from "@/components/lesson-figures/breakpoint-slider";
import { RouteMap } from "@/components/lesson-figures/route-map";
import { ServerClientSplit } from "@/components/lesson-figures/server-client-split";
import { CodeWalk } from "@/components/lesson-figures/code-walk";
import { BuildSteps } from "@/components/lesson-figures/build-steps";
import { NextjsBlogScenes } from "@/components/lesson-figures/nextjs-blog-scenes";
import { NextjsFormDbScenes } from "@/components/lesson-figures/nextjs-form-db-scenes";
import { NextjsCrudScenes } from "@/components/lesson-figures/nextjs-crud-scenes";
import { FastapiRequestScenes } from "@/components/lesson-figures/fastapi-request-scenes";
import { FastapiCrudScenes } from "@/components/lesson-figures/fastapi-crud-scenes";
import { Predict, Recall } from "@/components/lesson-figures/learn";
import { TypeAlong } from "@/components/practice/type-along";

// 레슨 본문 그림 부품 맵. 리더 페이지가 <MDXContent components={lessonFigureComponents} />로
// 넘긴다. MDX에서 부르는 이름과 키가 정확히 같아야 한다. 레슨 전용 시뮬레이터(CartSimulator
// 같은)도 여기에 더한다.
export const lessonFigureComponents: Record<string, ComponentType> = {
  Figure: Figure as ComponentType,
  Hint: Hint as ComponentType,
  Boxes: Boxes as ComponentType,
  Layers: Layers as ComponentType,
  Trail: Trail as ComponentType,
  Blueprint: Blueprint as ComponentType,
  GateFlow: GateFlow as ComponentType,
  DictView: DictView as ComponentType,
  Relay: Relay as ComponentType,
  Seq: Seq as ComponentType,
  SharedRef: SharedRef as ComponentType,
  Inherit: Inherit as ComponentType,
  FanOut: FanOut as ComponentType,
  Note: Note as ComponentType,
  CartSimulator: CartSimulator as ComponentType,
  BranchMergeSimulator: BranchMergeSimulator as ComponentType,
  ConflictSimulator: ConflictSimulator as ComponentType,
  SliceExplorer: SliceExplorer as ComponentType,
  GuessInputChecker: GuessInputChecker as ComponentType,
  PgVolumeSimulator: PgVolumeSimulator as ComponentType,
  RpsSimulator: RpsSimulator as ComponentType,
  CallSimulator: CallSimulator as ComponentType,
  InstanceSimulator: InstanceSimulator as ComponentType,
  GitAreasSimulator: GitAreasSimulator as ComponentType,
  PetSimulator: PetSimulator as ComponentType,
  SerialSimulator: SerialSimulator as ComponentType,
  LockerCascadeSimulator: LockerCascadeSimulator as ComponentType,
  WhereFilterSimulator: WhereFilterSimulator as ComponentType,
  QueryReplaySimulator: QueryReplaySimulator as ComponentType,
  TruncateSerialSimulator: TruncateSerialSimulator as ComponentType,
  PandasMaskSimulator: PandasMaskSimulator as ComponentType,
  CafeHourChart: CafeHourChart as ComponentType,
  CafeBulkToggle: CafeBulkToggle as ComponentType,
  CafeApiPlayground: CafeApiPlayground as ComponentType,
  AgeFillHistogram: AgeFillHistogram as ComponentType,
  OfficeRegressionSimulator: OfficeRegressionSimulator as ComponentType,
  GradientDescentSimulator: GradientDescentSimulator as ComponentType,
  ScalingSimulator: ScalingSimulator as ComponentType,
  KnnVoteSimulator: KnnVoteSimulator as ComponentType,
  AsyncTimeline: AsyncTimeline as ComponentType,
  DomPlayground: DomPlayground as ComponentType,
  HtmlPlayground: HtmlPlayground as ComponentType,
  FormSubmitSimulator: FormSubmitSimulator as ComponentType,
  BoxModelSimulator: BoxModelSimulator as ComponentType,
  FlexSimulator: FlexSimulator as ComponentType,
  JsConsole: JsConsole as ComponentType,
  CafeLayoutPreview: CafeLayoutPreview as ComponentType,
  TypeNesting: TypeNesting as ComponentType,
  PropsFlow: PropsFlow as ComponentType,
  CartStateSimulator: CartStateSimulator as ComponentType,
  ProxyRoutes: ProxyRoutes as ComponentType,
  EffectRunLog: EffectRunLog as ComponentType,
  HookExtract: HookExtract as ComponentType,
  KeyIndexBug: KeyIndexBug as ComponentType,
  ClassAnatomy: ClassAnatomy as ComponentType,
  BreakpointSlider: BreakpointSlider as ComponentType,
  RouteMap: RouteMap as ComponentType,
  ServerClientSplit: ServerClientSplit as ComponentType,
  CodeWalk: CodeWalk as ComponentType,
  BuildSteps: BuildSteps as ComponentType,
  NextjsBlogScenes: NextjsBlogScenes as ComponentType,
  NextjsFormDbScenes: NextjsFormDbScenes as ComponentType,
  NextjsCrudScenes: NextjsCrudScenes as ComponentType,
  FastapiRequestScenes: FastapiRequestScenes as ComponentType,
  FastapiCrudScenes: FastapiCrudScenes as ComponentType,
  Predict: Predict as ComponentType,
  Recall: Recall as ComponentType,
  // 파이썬 손풀기의 직접 치기 칸(복사 버튼 없음). "익히기" 방식 회차가 함께 쓴다.
  TypeAlong: TypeAlong as ComponentType,
};
