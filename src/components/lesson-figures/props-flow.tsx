// 32회차(React 카페 앱 둘째 날) 4절: App과 MenuCard 사이로 무엇이 오가는지.
// 위의 App이 장바구니(cart)와 담기 함수(addMenu)를 가지고, menus.map이 만든 카드 세 장에
// props(menu, onAdd={addMenu})를 내려보낸다. 카드는 담기가 눌리면 onAdd(menu)로 App에 알리기만 한다.
// 색은 figures.tsx의 대상 색을 따른다(blue = 가진 쪽 App, rust = 받는 쪽 MenuCard). 상태가 없는 서버 컴포넌트다.

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Figure, rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const CODE = "rounded-sm bg-surface-2 px-1 py-px font-mono text-[0.88em] [overflow-wrap:anywhere] dark:bg-surface-2-dark";

// data.ts의 메뉴 세 개(실제 수업 데이터).
const MENUS = [
  { id: 1, name: "아메리카노", price: "3,000원" },
  { id: 2, name: "카페라떼", price: "4,500원" },
  { id: 3, name: "레몬티", price: "4,000원" },
];

// 화살표 한 갈래: 방향 아이콘, 무엇이 지나가는지(코드 칩), 한 줄 설명.
function Lane({
  dir,
  tone,
  title,
  chips,
  note,
}: {
  dir: "down" | "up";
  tone: "blue" | "rust";
  title: string;
  chips: string[];
  note: string;
}) {
  const Arrow = dir === "down" ? ArrowDown : ArrowUp;
  const color = tone === "blue" ? "text-accent dark:text-accent-dark" : "text-action dark:text-action-dark";
  const line = tone === "blue" ? "border-accent dark:border-accent-dark" : "border-action dark:border-action-dark";
  return (
    <div data-lane={dir} className={`flex min-w-0 items-stretch gap-2 border-l-2 border-dashed pl-2 ${line}`}>
      <Arrow className={`h-6 w-6 shrink-0 self-center ${color}`} strokeWidth={2.5} aria-hidden="true" />
      <div className="flex min-w-0 flex-col gap-1">
        <span className={`text-label font-bold ${color}`}>{title}</span>
        <span className="flex flex-wrap gap-1">
          {chips.map((c) => (
            <code key={c} className={`${CODE} font-semibold`}>
              {c}
            </code>
          ))}
        </span>
        <span className={`text-label leading-snug ${MUTED}`}>{rich(note)}</span>
      </div>
    </div>
  );
}

function Owned({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-sm border border-accent bg-surface px-2 py-0.5 font-mono text-label font-semibold dark:border-accent-dark dark:bg-surface-dark">
      {children}
    </span>
  );
}

export function PropsFlow() {
  return (
    <Figure label="props: App과 MenuCard 사이로 오가는 것">
      <div
        role="img"
        aria-label={
          "위에 App이 cart와 addMenu를 가지고 있다. App에서 아래의 MenuCard 세 장(아메리카노 3,000원, 카페라떼 4,500원, 레몬티 4,000원)으로 " +
          "props인 menu와 onAdd={addMenu}가 내려간다. 카드에서 담기를 누르면 onAdd(menu)가 App으로 올라가 addMenu가 실행된다. " +
          "카드 세 장은 menus.map이 만들고, 카드마다 key={menu.id}가 붙는다. 값은 내려가고, 알림은 올라온다."
        }
        data-props-flow
        className="min-w-0"
      >
        <div aria-hidden="true" className="flex flex-col gap-3">
          {/* 가진 쪽 */}
          <div className="border-2 border-accent bg-accent/8 px-4 py-3 dark:border-accent-dark dark:bg-accent-dark/12">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-mono text-body font-bold text-accent dark:text-accent-dark">App</span>
              <span className={`text-label ${MUTED}`}>장바구니를 가진 쪽</span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className={`text-label ${MUTED}`}>가진 것</span>
              <Owned>cart</Owned>
              <Owned>addMenu</Owned>
            </div>
          </div>

          {/* 오가는 것: 왼쪽은 내려가는 값, 오른쪽은 올라오는 알림 */}
          <div className="grid grid-cols-1 gap-2.5 px-1 sm:grid-cols-2 sm:gap-4">
            <Lane
              dir="down"
              tone="blue"
              title="props (아래로)"
              chips={["menu", "onAdd={addMenu}"]}
              note="카드마다 메뉴 하나와 담기 함수를 건네요"
            />
            <Lane
              dir="up"
              tone="rust"
              title="담기 클릭 (위로)"
              chips={["onAdd(menu)"]}
              note="카드는 알리기만 하고, 바꾸는 일은 App의 `addMenu`가 해요"
            />
          </div>

          {/* 받는 쪽: menus.map이 만든 카드 세 장 */}
          <div className="border border-dashed border-line px-2 pt-2 pb-2.5 sm:px-3 dark:border-line-dark">
            <p className={`mb-2 text-label leading-snug ${MUTED}`}>
              <code className={`${CODE} font-semibold text-foreground dark:text-foreground-dark`}>menus.map</code>이 한 장씩 만들어요
            </p>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
              {MENUS.map((m) => (
                <div
                  key={m.id}
                  data-card={m.id}
                  className="flex min-w-0 flex-col gap-1 border-2 border-action bg-action/8 px-2 py-2 sm:px-3 dark:border-action-dark dark:bg-action-dark/12"
                >
                  <span className="font-mono text-label font-bold text-action dark:text-action-dark">MenuCard</span>
                  <span className="text-label font-semibold leading-snug break-keep">{m.name}</span>
                  <span className={`text-label tabular-nums ${MUTED}`}>{m.price}</span>
                  <span className={`font-mono text-[0.8rem] leading-snug ${MUTED}`}>key={`{${m.id}}`}</span>
                  <span className="mt-0.5 rounded-sm bg-foreground py-0.5 text-center text-label font-semibold text-surface dark:bg-foreground-dark dark:text-background-dark">
                    담기
                  </span>
                </div>
              ))}
            </div>
            <p className={`mt-2 text-label leading-snug ${MUTED}`}>
              이름표 <code className={`${CODE} font-semibold text-foreground dark:text-foreground-dark`}>key={"{menu.id}"}</code>는
              React가 가져가요. props로는 안 들어가요.
            </p>
          </div>

          <p className="border-t border-line pt-2.5 text-center text-body font-bold dark:border-line-dark">
            값은 내려가고, 알림은 올라온다
          </p>
        </div>
      </div>
    </Figure>
  );
}
