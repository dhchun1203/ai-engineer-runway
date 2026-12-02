import { Fragment, type ReactNode } from "react";

// 편 제목 안의 `코드`를 고정폭 글자로 보여 준다(제목에서도 코드는 백틱으로 쓰는 규칙).
// 페이지 메타 제목처럼 글자만 필요한 곳은 plainTitle을 쓴다.
export function HttpTitle({ title }: { title: string }): ReactNode {
  return title.split(/(`[^`]+`)/g).map((part, i) =>
    part.startsWith("`") && part.endsWith("`") && part.length > 2 ? (
      <code key={i} className="font-mono text-[0.9em]">
        {part.slice(1, -1)}
      </code>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

export function plainTitle(title: string): string {
  return title.replaceAll("`", "");
}
