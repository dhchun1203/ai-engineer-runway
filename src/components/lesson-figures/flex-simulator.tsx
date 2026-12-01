"use client";

// 27회차(CSS): 수업 flex01.html(사이드바 100px, 콘텐츠)을 버튼으로 바꿔 본다. 아래 상자는 그림이
// 아니라 고른 값이 그대로 들어간 진짜 flex 상자라, 브라우저가 놓은 자리를 그대로 보여 준다.

import { useState, type CSSProperties } from "react";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

const OPTIONS = {
  "flex-direction": ["row", "column"],
  "justify-content": ["flex-start", "center", "flex-end", "space-between"],
  "align-items": ["stretch", "flex-start", "center", "flex-end"],
  gap: ["0", "8px", "24px"],
  ".main의 flex": ["1", "none"],
} as const;

type Key = keyof typeof OPTIONS;

export function FlexSimulator() {
  const [v, setV] = useState<Record<Key, string>>({
    "flex-direction": "row",
    "justify-content": "space-between",
    "align-items": "center",
    gap: "8px",
    ".main의 flex": "1",
  });
  const column = v["flex-direction"] === "column";
  const grow = v[".main의 flex"] === "1";

  const row: CSSProperties = {
    display: "flex",
    flexDirection: v["flex-direction"] as CSSProperties["flexDirection"],
    justifyContent: v["justify-content"],
    alignItems: v["align-items"],
    gap: v.gap,
    height: 200,
  };
  const item = "box-border border border-accent bg-surface p-2.5 text-label font-semibold dark:border-accent-dark dark:bg-surface-dark";

  return (
    <div data-figure className="not-prose panel my-6 p-4 sm:p-5">
      <div className="flex flex-col gap-2.5">
        {(Object.keys(OPTIONS) as Key[]).map((key) => (
          <div key={key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3" role="group" aria-label={`${key} 고르기`}>
            <span className="font-mono text-label sm:w-36 sm:shrink-0">{key}</span>
            <div className="flex flex-wrap gap-1.5">
              {OPTIONS[key].map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setV((prev) => ({ ...prev, [key]: o }))}
                  aria-pressed={v[key] === o}
                  className={`tap-feedback min-h-11 min-w-11 px-2.5 font-mono text-label font-semibold ${v[key] === o ? "btn-action" : "btn"}`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 bg-accent/25 dark:bg-accent-dark/30" style={row} role="img" aria-label="고른 값으로 놓인 사이드바와 콘텐츠">
        <div className={item} style={{ width: 100 }}>
          사이드바
        </div>
        <div className={item} style={{ flex: grow ? "1" : "none" }}>
          콘텐츠
        </div>
      </div>
      <p className={`mt-1 text-label ${MUTED}`}>
        주축은 {column ? "세로(위에서 아래)" : "가로(왼쪽에서 오른쪽)"}, 교차축은 {column ? "가로" : "세로"}예요.
      </p>
      <p className="mt-2 text-label leading-relaxed" aria-live="polite">
        {grow
          ? "콘텐츠가 flex: 1로 주축의 남는 자리를 다 가져가서, justify-content를 바꿔도 달라지지 않아요. flex를 none으로 바꿔 보세요."
          : `남는 자리가 있어서 justify-content가 ${column ? "세로" : "가로"} 자리를 정해요.`}
      </p>
    </div>
  );
}
