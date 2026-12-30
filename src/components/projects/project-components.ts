import type { ComponentType } from "react";
import { lessonFigureComponents } from "@/components/lesson-figures/lesson-figure-components";
import { AlgoitBadgeLab } from "@/components/projects/algoit-badge-lab";
import { AlgoitErd } from "@/components/projects/algoit-erd";
import { AlgoitOrderTx } from "@/components/projects/algoit-order-tx";
import { ProjectShots } from "@/components/projects/project-shots";
import { CodeFold, StepMeta } from "@/components/projects/project-steps";

// 프로젝트 글(/projects/<slug>) 본문에서 쓰는 부품: 레슨 그림 부품 + 프로젝트 전용 부품.
export const projectComponents: Record<string, ComponentType> = {
  ...lessonFigureComponents,
  AlgoitBadgeLab: AlgoitBadgeLab as ComponentType,
  AlgoitErd: AlgoitErd as ComponentType,
  AlgoitOrderTx: AlgoitOrderTx as ComponentType,
  ProjectShots: ProjectShots as ComponentType,
  StepMeta: StepMeta as ComponentType,
  CodeFold: CodeFold as unknown as ComponentType,
};
