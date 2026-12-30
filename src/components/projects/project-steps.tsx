import type { ReactNode } from "react";

// 작업 단계 머리에 붙는 한 줄 정보: 날짜와 맡은 사람.
export function StepMeta({ date, who }: { date: string; who: string }) {
  const items = [
    { label: "날짜", value: date },
    { label: "맡은 사람", value: who },
  ];
  return (
    <dl data-viz className="not-prose my-4 flex flex-col gap-x-8 gap-y-1 border-l-2 border-line pl-4 text-label leading-relaxed sm:flex-row sm:flex-wrap dark:border-line-dark">
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 gap-2">
          <dt className="shrink-0 text-badge-neutral-text dark:text-badge-neutral-text-dark">{item.label}</dt>
          <dd className="min-w-0 font-bold break-keep">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// 접었다 펼치는 코드. 처음에는 접혀 있고, 인쇄할 때는 print-mode가 펼친다.
export function CodeFold({ title, file, children }: { title: string; file: string; children: ReactNode }) {
  return (
    <details data-viz>
      <summary>
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-1">
          <span className="break-keep">{title}</span>
          <code className="break-all">{file}</code>
        </span>
      </summary>
      {children}
    </details>
  );
}
