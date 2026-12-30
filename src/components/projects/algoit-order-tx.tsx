"use client";

// 주문 저장 비교: 따로 저장할 때와 트랜잭션으로 묶을 때, 옵션 저장이 실패하면 DB에 무엇이 남는지 보여 준다.

import { useState } from "react";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const TABLES = [
  { name: "orders", label: "주문" },
  { name: "order_items", label: "주문한 메뉴" },
  { name: "order_item_options", label: "고른 옵션" },
];

type State = "saved" | "undone" | "failed";
const STATE: Record<State, { text: string; box: string; ink: string }> = {
  saved: { text: "저장됨", box: "border-ok bg-ok/8 dark:border-ok-dark dark:bg-ok-dark/12", ink: "text-ok dark:text-ok-dark" },
  undone: { text: "취소됨", box: "border-dashed border-line dark:border-line-dark", ink: MUTED },
  failed: { text: "저장 실패", box: "border-destructive bg-destructive/8 dark:border-destructive-dark dark:bg-destructive-dark/12", ink: "text-destructive dark:text-destructive-dark" },
};

function Choice({ label, value, options, onChange }: { label: string; value: boolean; options: [string, string]; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5" role="group" aria-label={label}>
      <span className={`text-label ${MUTED}`}>{label}</span>
      <div className="grid grid-cols-2 gap-2">
        {options.map((text, i) => {
          const on = value === (i === 1);
          return (
            <button key={text} type="button" aria-pressed={on} onClick={() => onChange(i === 1)} className={`tap-feedback min-h-11 justify-center px-2 text-label font-bold break-keep ${on ? "btn-action" : "btn"}`}>
              {text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AlgoitOrderTx() {
  const [grouped, setGrouped] = useState(false);
  const [fail, setFail] = useState(true);

  const states: State[] = !fail ? ["saved", "saved", "saved"] : grouped ? ["undone", "undone", "failed"] : ["saved", "saved", "failed"];
  const result = !fail
    ? "세 테이블에 모두 저장됐어요. 손님은 주문 상세 화면으로 넘어가요."
    : grouped
      ? "ROLLBACK으로 모두 취소돼서 DB에 아무것도 남지 않아요. 장바구니도 그대로라 다시 주문할 수 있어요."
      : "옵션이 빠진 반쪽짜리 주문이 DB에 남아요. 손님이 고른 시럽이 사라진 채로요.";

  return (
    <div data-figure className="not-prose panel @container my-6 flex min-w-0 flex-col gap-4 p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-4 @lg:grid-cols-2">
        <Choice label="저장 방식" value={grouped} options={["따로따로", "트랜잭션"]} onChange={setGrouped} />
        <Choice label="옵션을 저장할 때" value={fail} options={["성공", "실패"]} onChange={setFail} />
      </div>
      <ol className="grid grid-cols-1 gap-2 @xl:grid-cols-3" aria-live="polite">
        {TABLES.map((t, i) => {
          const s = STATE[states[i]];
          return (
            <li key={t.name} className={`min-w-0 border-2 px-3 py-2.5 ${s.box}`}>
              <p className="text-label font-bold">{i + 1}. {t.label}</p>
              <p className={`font-mono text-label [overflow-wrap:anywhere] ${MUTED}`}>{t.name}</p>
              <p className={`mt-1 text-body font-bold ${s.ink}`}>{s.text}</p>
            </li>
          );
        })}
      </ol>
      <p className="text-body leading-relaxed break-keep">{result}</p>
    </div>
  );
}
