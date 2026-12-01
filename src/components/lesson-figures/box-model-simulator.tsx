"use client";

// 27회차(CSS): 같은 width: 200px이 box-sizing에 따라 다른 폭이 되는 것을 본다. 계산은 수업
// box01.html(padding 20px, border 4px, margin 30px)을 크롬에서 재서 확인한 규칙과 같다
// (content-box 248px, border-box 200px이고 내용 폭은 152px).

import { useState } from "react";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const SCALE = 0.7;
const WIDTH = 200;

function Choice({ label, values, value, onPick }: { label: string; values: number[]; value: number; onPick: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={`${label} 고르기`}>
      <span className="w-16 font-mono text-label">{label}</span>
      {values.map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onPick(v)}
          aria-pressed={value === v}
          className={`tap-feedback min-h-11 min-w-11 px-2 text-label font-semibold tabular-nums ${value === v ? "btn-action" : "btn"}`}
        >
          {v}
        </button>
      ))}
    </div>
  );
}

export function BoxModelSimulator() {
  const [sizing, setSizing] = useState<"content-box" | "border-box">("content-box");
  const [padding, setPadding] = useState(20);
  const [border, setBorder] = useState(4);
  const [margin, setMargin] = useState(30);

  const edge = (padding + border) * 2;
  const content = sizing === "content-box" ? WIDTH : WIDTH - edge;
  const box = content + edge;
  const px = (n: number) => n * SCALE;

  return (
    <div data-figure className="not-prose panel my-6 p-4 sm:p-5">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="box-sizing 고르기">
        {(["content-box", "border-box"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSizing(s)}
            aria-pressed={sizing === s}
            className={`tap-feedback min-h-11 px-3 font-mono text-label font-semibold ${sizing === s ? "btn-action" : "btn"}`}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-1.5">
        <Choice label="padding" values={[0, 10, 20]} value={padding} onPick={setPadding} />
        <Choice label="border" values={[0, 4, 10]} value={border} onPick={setBorder} />
        <Choice label="margin" values={[0, 10, 30]} value={margin} onPick={setMargin} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div
          className="border border-dashed border-line dark:border-line-dark"
          style={{ padding: px(margin) }}
          role="img"
          aria-label={`상자 폭 ${box}px, 내용 폭 ${content}px, 바깥 여백 ${margin}px`}
        >
          <div className="bg-accent dark:bg-accent-dark" style={{ padding: px(border) }}>
            <div className="bg-surface dark:bg-surface-dark">
              <div className="bg-warn/25 dark:bg-warn-dark/30" style={{ padding: px(padding) }}>
                <div
                  className="flex h-12 items-center justify-center bg-surface text-label dark:bg-surface-dark"
                  style={{ width: px(content) }}
                >
                  내용 {content}
                </div>
              </div>
            </div>
          </div>
        </div>
        <ul className="flex flex-col gap-1 text-label">
          <li className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 border border-dashed border-foreground dark:border-foreground-dark" aria-hidden="true" />
            margin 바깥 여백 {margin}
          </li>
          <li className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 bg-accent dark:bg-accent-dark" aria-hidden="true" />
            border 테두리 {border}
          </li>
          <li className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 bg-warn/25 dark:bg-warn-dark/30" aria-hidden="true" />
            padding 안쪽 여백 {padding}
          </li>
        </ul>
      </div>
      <p className={`mt-1 text-label ${MUTED}`}>그림은 실제 크기의 70%예요. width는 200px로 고정했어요.</p>

      <pre
        className="mt-3 overflow-x-auto rounded-md bg-surface-2 px-3 py-2 font-mono text-label leading-relaxed dark:bg-surface-2-dark"
        aria-live="polite"
      >
        {`상자 폭 = 내용 + padding + border\n  ${content} + ${padding} x 2 + ${border} x 2 = ${box}px\n차지 폭 = 상자 + margin\n  ${box} + ${margin} x 2 = ${box + margin * 2}px`}
      </pre>
      <p className="mt-2 text-label leading-relaxed">
        {edge === 0
          ? "padding과 border가 0이면 두 방식이 똑같이 200px이에요."
          : sizing === "content-box"
            ? `content-box는 width가 내용 폭이에요. 200px이라고 적었는데 상자는 ${box}px이 돼요.`
            : `border-box는 width가 테두리까지의 폭이에요. 상자는 200px 그대로이고 내용이 ${content}px로 줄어요.`}
      </p>
    </div>
  );
}
