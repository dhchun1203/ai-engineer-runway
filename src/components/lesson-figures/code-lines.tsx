// 장면 그림(SceneStepper) 안에서 쓰는 코드 글.
//   CodeBlock: 파일에 있는 코드. 줄을 쪼개지 않고 수업 파일의 줄과 들여쓰기 그대로 넣는다.
//              폭이 모자라면 줄을 바꾸는 대신 칸 안에서 옆으로 민다.
//   CodeLines: 요청, 명령처럼 짧은 글. 폭이 모자라면 줄을 바꾼다.
//   Json:      응답, 본문 JSON. 폭이 모자라면 쉼표 뒤에서만 줄을 바꾼다.
// 본문의 인라인 코드 규칙(.prose code: 15px, 빈칸 0.3em 줄이기, 옆 여백)이 여기에도 걸려
// 글자가 커지고 들여쓰기가 사라져 보였다. 그래서 글자 크기, 빈칸, 여백을 !로 되돌린다.

import { Fragment } from "react";
import type { ReactNode } from "react";
import { Mark } from "@/components/lesson-figures/scene-stepper";

const CODE = "block font-mono text-[0.82rem]! leading-relaxed [word-spacing:normal]!";

export function CodeBlock({ children }: { children: ReactNode }) {
  return (
    <code data-scroll-ok className={`${CODE} overflow-x-auto px-0! pb-0.5 whitespace-pre`}>
      {children}
    </code>
  );
}

export function CodeLines({ children }: { children: ReactNode }) {
  return <code className={`${CODE} px-0! whitespace-pre-wrap [overflow-wrap:anywhere]`}>{children}</code>;
}

// 여러 줄을 한 번에 칠한다. 줄 앞의 들여쓰기는 칠하지 않는다.
export function MarkLines({ on, text }: { on: string; text: string }) {
  return text.split("\n").map((line, i) => {
    const code = line.trimStart();
    return (
      <Fragment key={i}>
        {i > 0 ? "\n" : ""}
        {line.slice(0, line.length - code.length)}
        <Mark on={on} tight>{code}</Mark>
      </Fragment>
    );
  });
}

export function Json({ on, text }: { on: string; text: string }) {
  return (
    <CodeLines>
      {text.split("\n").map((line, i) => (
        <Fragment key={i}>
          {i > 0 ? "\n" : ""}
          <Mark on={on} tight>
            {line.split(/(?<=,)(?=")/).map((part, j) => (
              <Fragment key={j}>
                {j > 0 ? <wbr /> : null}
                {part}
              </Fragment>
            ))}
          </Mark>
        </Fragment>
      ))}
    </CodeLines>
  );
}
