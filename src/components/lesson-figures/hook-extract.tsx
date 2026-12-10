// 34회차(React 카페 앱 넷째 날) 4절: 어제 App 안에 있던 장바구니 코드가 커스텀 Hook(custom hook)
// useCart()로 옮겨 가는 모습. 조각마다 공식 명칭을 붙인다: 상태(state), 효과(effect), 함수(function),
// 파생 값(derived value), 반환 값(return value). App에는 구조 분해(destructuring) 한 줄만 남는다.
// 아래 실측 메모(헤더에서 useCart()를 따로 부르면 0개 그대로)는 맥 크롬에서 직접 확인한 값이다.
// 상태가 없는 서버 컴포넌트다.

import type { ReactNode } from "react";
import { ArrowDown } from "lucide-react";
import { Figure, rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

type Kind = "state" | "effect" | "function" | "derived" | "return";

const KIND: Record<Kind, { term: string; line: string; chip: string }> = {
  state: {
    term: "상태(state)",
    line: "border-l-accent dark:border-l-accent-dark",
    chip: "text-accent dark:text-accent-dark",
  },
  effect: {
    term: "효과(effect)",
    line: "border-l-warn dark:border-l-warn-dark",
    chip: "text-warn dark:text-warn-dark",
  },
  function: {
    term: "함수(function)",
    line: "border-l-action dark:border-l-action-dark",
    chip: "text-action dark:text-action-dark",
  },
  derived: {
    term: "파생 값(derived value)",
    line: "border-l-ok dark:border-l-ok-dark",
    chip: "text-ok dark:text-ok-dark",
  },
  return: {
    term: "반환 값(return value)",
    line: "border-l-foreground dark:border-l-foreground-dark",
    chip: "text-foreground dark:text-foreground-dark",
  },
};

// 코드 조각 하나: 왼쪽 색 띠, 위에 공식 명칭, 아래 코드 줄.
function Piece({ kind, lines, isNew }: { kind: Kind; lines: string[]; isNew?: boolean }) {
  const k = KIND[kind];
  return (
    <div data-piece={kind} className={`min-w-0 border border-l-4 border-line bg-surface px-2.5 py-1.5 dark:border-line-dark dark:bg-surface-dark ${k.line}`}>
      <p className={`flex flex-wrap items-center gap-x-1.5 text-label font-bold ${k.chip}`}>
        {k.term}
        {isNew ? (
          <span className="rounded-sm bg-ok px-1.5 py-px text-[0.8rem] font-semibold text-surface dark:bg-ok-dark dark:text-background-dark">
            새로
          </span>
        ) : null}
      </p>
      <div className="mt-0.5 font-mono text-label leading-snug [overflow-wrap:anywhere]">
        {lines.map((l, i) => (
          <div key={i} style={{ paddingLeft: `${(l.length - l.trimStart().length) * 0.5}rem` }}>
            {l.trimStart()}
          </div>
        ))}
      </div>
    </div>
  );
}

// 파일 하나: 제목(파일 이름)과 안쪽 코드 테두리.
function File({ name, note, tone, open, close, children }: {
  name: string;
  note: string;
  tone: "old" | "new";
  open: string | string[];
  close: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex min-w-0 flex-col gap-1.5 border-2 px-3 py-2.5 ${
        tone === "new"
          ? "border-accent bg-accent/8 dark:border-accent-dark dark:bg-accent-dark/12"
          : "border-line bg-surface-2/50 dark:border-line-dark dark:bg-surface-2-dark/50"
      }`}
    >
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-mono text-label font-bold">{name}</span>
        <span className={`text-label ${MUTED}`}>{note}</span>
      </p>
      <div className="font-mono text-label">
        {(Array.isArray(open) ? open : [open]).map((l, i) => (
          <div key={i} style={{ paddingLeft: `${(l.length - l.trimStart().length) * 0.5}rem` }}>
            {l.trimStart()}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1.5 pl-2 sm:pl-3">{children}</div>
      <p className="font-mono text-label">{close}</p>
    </div>
  );
}

const STATE = ["const [cart, setCart] =", "  useState<CartItem[]>(", "    () => ...,", "  );"];
// 오늘은 꺼내는 코드에 loadCart라는 이름을 붙여 넘긴다(5절).
const STATE_NEW = ["const [cart, setCart] =", "  useState<CartItem[]>(", "    loadCart,", "  );"];
const EFFECT = ["useEffect(() => {", "  localStorage.setItem(...);", "}, [cart]);"];
const ADD = ["function addMenu(menu) { ... }"];
const TOTAL = ["const total =", "  cart.reduce(...);"];

export function HookExtract() {
  return (
    <Figure label="커스텀 Hook(custom hook)으로 옮기기">
      <div
        role="img"
        aria-label={
          "어제 App.tsx 안에 있던 상태(state) cart, 효과(effect) localStorage 저장, 함수(function) addMenu, 파생 값(derived value) total이 " +
          "오늘 src/hooks/useCart.ts의 useCart() 안으로 옮겨 간다. useCart에는 새 함수 clearCart가 더해지고, 맨 끝에서 " +
          "return { cart, addMenu, total, clearCart }로 네 가지를 돌려준다. App에는 const { cart, addMenu, total, clearCart } = useCart(); 한 줄만 남는다. " +
          "Hook은 상태를 담은 코드 묶음을 옮길 뿐, 상태를 나눠 갖지 않는다."
        }
        className="@container min-w-0"
      >
        <div aria-hidden="true" className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2">
            <File name="어제 App.tsx" note="장바구니 코드가 App 안에" tone="old" open="function App() {" close="}">
              <Piece kind="state" lines={STATE} />
              <Piece kind="effect" lines={EFFECT} />
              <Piece kind="function" lines={ADD} />
              <Piece kind="derived" lines={TOTAL} />
              <p className={`font-mono text-label ${MUTED}`}>{"// 화면(JSX) ..."}</p>
            </File>
            <File
              name="오늘 src/hooks/useCart.ts"
              note="같은 네 조각을 옮겨 옴"
              tone="new"
              open={["export function useCart():", "  CartStore {"]}
              close="}"
            >
              <Piece kind="state" lines={STATE_NEW} />
              <Piece kind="effect" lines={EFFECT} />
              <Piece kind="function" lines={ADD} />
              <Piece kind="function" lines={["function clearCart() {", "  setCart([]);", "}"]} isNew />
              <Piece kind="derived" lines={TOTAL} />
              <Piece kind="return" lines={["return {", "  cart, addMenu,", "  total, clearCart,", "};"]} />
            </File>
          </div>

          <div className={`flex items-center gap-1.5 pl-3 text-label ${MUTED}`}>
            <ArrowDown className="h-4 w-4 shrink-0 text-foreground dark:text-foreground-dark" />
            <span className="min-w-0">{rich("`App`은 `useCart()`를 불러 돌려받은 것을 꺼내 써요")}</span>
          </div>

          <div className="flex min-w-0 flex-col gap-1.5 border-2 border-foreground bg-surface px-3 py-2.5 dark:border-foreground-dark dark:bg-surface-dark">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-mono text-label font-bold">오늘 App.tsx</span>
              <span className={`text-label ${MUTED}`}>한 줄만 남아요</span>
            </p>
            <p className="font-mono text-label">{"function App() {"}</p>
            <div className="pl-2 sm:pl-3">
              <div className="min-w-0 border border-line bg-surface-2/50 px-2.5 py-1.5 dark:border-line-dark dark:bg-surface-2-dark/50">
                <p className="text-label font-bold">구조 분해(destructuring)로 꺼내기</p>
                <div className="mt-0.5 font-mono text-label leading-snug [overflow-wrap:anywhere]">
                  <div>{"const {"}</div>
                  <div className="pl-4">{"cart, addMenu,"}</div>
                  <div className="pl-4">{"total, clearCart,"}</div>
                  <div>{"} = useCart();"}</div>
                </div>
              </div>
            </div>
            <p className={`pl-2 font-mono text-label sm:pl-3 ${MUTED}`}>{"// 화면(JSX)은 그대로 ..."}</p>
            <p className="font-mono text-label">{"}"}</p>
          </div>

          <p className="border-t border-line pt-2.5 text-center text-body font-bold dark:border-line-dark">
            Hook은 상태를 담은 코드 묶음을 옮길 뿐, 상태를 나눠 갖지 않는다
          </p>
          <p className={`text-label leading-snug ${MUTED}`}>
            {rich(
              "실측: 헤더에 `useCart()`를 따로 부르는 작은 컴포넌트를 하나 더 두면, `App`에서 두 잔을 담아도 그쪽은 `0`개 그대로였어요. 새로고침해야 `localStorage`에서 꺼내 `2`가 됐어요. `useCart()`를 부를 때마다 상태가 하나씩 따로 생겨요.",
            )}
          </p>
        </div>
      </div>
    </Figure>
  );
}
