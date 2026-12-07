// 31회차(React + TypeScript 카페 앱) 4절: types.ts의 세 타입이 "칸 안에 통째로" 들어가는 모습.
// CartItem 상자 안의 menu 칸에 Menu 상자가, Menu 상자 안의 category 칸에 Category 상자가 들어 있다.
// 옆으로 늘어놓으면 흐름처럼 읽혀서, 겹친 상자로 그렸다. 예시 값은 data.ts의 첫 메뉴와 수량 2다.
// 색은 figures.tsx의 대상 색과 같다(rust = CartItem, blue = Menu, amber = Category). 상태가 없는 서버 컴포넌트다.

import type { ReactNode } from "react";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

const TONE = {
  rust: {
    border: "border-action dark:border-action-dark",
    head: "bg-action/10 dark:bg-action-dark/15",
    title: "text-action dark:text-action-dark",
    chip: "bg-action text-surface dark:bg-action-dark dark:text-background-dark",
  },
  blue: {
    border: "border-accent dark:border-accent-dark",
    head: "bg-accent/10 dark:bg-accent-dark/15",
    title: "text-accent dark:text-accent-dark",
    chip: "bg-accent text-surface dark:bg-accent-dark dark:text-background-dark",
  },
  amber: {
    border: "border-warn dark:border-warn-dark",
    head: "bg-warn/10 dark:bg-warn-dark/15",
    title: "text-warn dark:text-warn-dark",
    chip: "bg-warn text-surface dark:bg-warn-dark dark:text-background-dark",
  },
} as const;
type Tone = keyof typeof TONE;

function TypeBox({ tone, name, note, children }: { tone: Tone; name: string; note: string; children: ReactNode }) {
  const t = TONE[tone];
  return (
    <div data-type-box={name} className={`min-w-0 overflow-hidden rounded-md border-2 bg-surface dark:bg-surface-dark ${t.border}`}>
      <div className={`flex flex-wrap items-baseline gap-x-2 px-3 py-1.5 ${t.head}`}>
        <span className={`font-mono text-label font-bold ${t.title}`}>{name}</span>
        <span className={`text-label ${MUTED}`}>{note}</span>
      </div>
      <div className="flex flex-col gap-1.5 px-3 py-2">{children}</div>
    </div>
  );
}

// 값이 바로 들어가는 칸. 예시 값은 오른쪽에, 자리가 모자라면 아래로 내려간다.
function Field({ name, type, value }: { name: string; type: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
      <span className="min-w-0 font-mono text-label font-semibold break-words">
        {name}: {type}
      </span>
      <span className={`min-w-0 text-label ${MUTED}`}>
        예시 값 <span className="font-mono font-semibold text-foreground dark:text-foreground-dark">{value}</span>
      </span>
    </div>
  );
}

// 다른 타입이 통째로 들어가는 칸. 칸 이름 아래에 안쪽 상자를 들여 넣는다.
function Slot({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-mono text-label font-semibold">{name}:</span>
        <span className={`text-label ${MUTED}`}>이 칸에 아래 상자가 통째로 들어가요</span>
      </div>
      <div className="mt-1 ml-2 sm:ml-5">{children}</div>
    </div>
  );
}

const CATEGORIES = [`"coffee"`, `"tea"`, `"icecream"`];
const PICKED = `"coffee"`;

export function TypeNesting() {
  return (
    <div
      role="img"
      aria-label={
        "CartItem 상자 안의 menu 칸에 Menu 상자가 통째로 들어 있고, Menu 상자 안의 category 칸에 Category 상자가 들어 있다. " +
        "Category는 coffee, tea, icecream 셋 중 하나이고 예시에서는 coffee가 골라져 있다. 수량 quantity는 2다."
      }
      data-type-nesting
      className="not-prose min-w-0"
    >
      <div aria-hidden="true">
        <TypeBox tone="rust" name="CartItem" note="장바구니 한 줄">
          <Slot name="menu">
            <TypeBox tone="blue" name="Menu" note="메뉴 하나의 모양">
              <Field name="id" type="number" value="1" />
              <Field name="name" type="string" value={`"아메리카노"`} />
              <Field name="price" type="number" value="3000" />
              <Slot name="category">
                <TypeBox tone="amber" name="Category" note="셋 중 하나만">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {CATEGORIES.map((c) => (
                      <span
                        key={c}
                        className={`rounded-sm px-2 py-0.5 font-mono text-label font-semibold ${
                          c === PICKED
                            ? TONE.amber.chip
                            : `border border-line dark:border-line-dark ${MUTED}`
                        }`}
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                  <p className={`text-label leading-snug ${MUTED}`}>
                    예시 값은 색칠한 <span className="font-mono font-semibold text-foreground dark:text-foreground-dark">{PICKED}</span>
                  </p>
                </TypeBox>
              </Slot>
            </TypeBox>
          </Slot>
          <Field name="quantity" type="number" value="2" />
        </TypeBox>
      </div>
    </div>
  );
}
