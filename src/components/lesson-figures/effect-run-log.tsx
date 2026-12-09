"use client";

// 33회차(React 카페 앱 셋째 날) 6절: useEffect는 언제 도나.
// App의 effect 두 개를 버튼으로 흉내 낸다.
//   A: useEffect(() => { load(); }, [])        처음 그린 뒤 한 번만(메뉴 불러오기)
//   B: useEffect(() => { localStorage.setItem("my-cafe-cart", JSON.stringify(cart)); }, [cart])
//      처음 그린 뒤 한 번, 그 뒤로는 cart가 바뀔 때마다(장바구니 저장)
// 의존성 배열 안의 값이 바뀌었는지는 React처럼 Object.is로 본다. 그래서 setCart([])는 빈 장바구니에서도
// 새 배열이라 B가 돈다. 저장된 글자는 실제 앱의 JSON.stringify 결과와 같다.
// 처음 열 때 화면이 먼저 "불러오는 중 ..."으로 그려지고, 장바구니는 useState의 초기화 함수로 localStorage에서 꺼낸다.
// effect는 코드에 적힌 순서대로 돈다. 수업 App은 장바구니 저장(B)이 불러오기(A)보다 위에 있어, 크롬 console.log로
// 재 보니 처음 열 때 B, A 순서였다(배포 기준 한 번씩). 개발 모드 StrictMode에서는 B, A, B, A로 두 번씩 돈다.

import { useState } from "react";
import { Check, Plus, RotateCcw, RotateCw, Search } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

type Menu = { id: number; name: string; price: number; category: "coffee" | "tea" };
type CartItem = { menu: Menu; quantity: number };

const ICED: Menu = { id: 1, name: "아이스아메리카노", price: 5000, category: "coffee" };
const KEY = "my-cafe-cart";
const QUERY_STEPS = ["아", "아이", "아이스", ""];

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

type StepKind = "render" | "A" | "B" | "fetch" | "skipA" | "skipB" | "init";
type Step = { kind: StepKind; text: string; saved?: string };
type Entry = { id: number; title: string; steps: Step[] };

// 실제 앱의 화면 상태. opened가 false면 아직 페이지를 안 연 것.
// 검색어가 이름에 들어 있는 메뉴 수 (레슨 3절의 filter와 같은 계산)
const MENU_NAMES = ["아이스아메리카노", "카페모카", "자몽티"];
function cardCount(query: string) {
  return MENU_NAMES.filter((name) => name.includes(query.trim())).length;
}

type App = { opened: boolean; cart: CartItem[]; query: string; loaded: boolean };

const BADGE: Record<StepKind, { label: string; cls: string }> = {
  init: { label: "꺼냄", cls: "bg-accent text-surface dark:bg-accent-dark dark:text-background-dark" },
  render: { label: "그림", cls: "bg-foreground text-surface dark:bg-foreground-dark dark:text-background-dark" },
  fetch: { label: "응답", cls: "bg-accent text-surface dark:bg-accent-dark dark:text-background-dark" },
  A: { label: "A 돎", cls: "bg-ok text-surface dark:bg-ok-dark dark:text-background-dark" },
  B: { label: "B 돎", cls: "bg-ok text-surface dark:bg-ok-dark dark:text-background-dark" },
  skipA: { label: "A 안 돎", cls: `border border-line dark:border-line-dark ${MUTED}` },
  skipB: { label: "B 안 돎", cls: `border border-line dark:border-line-dark ${MUTED}` },
};

const cartText = (cart: CartItem[]) =>
  cart.length === 0 ? "비어 있음" : cart.map((c) => `${c.menu.name} x ${c.quantity}`).join(", ");

export function EffectRunLog() {
  const [app, setApp] = useState<App>({ opened: false, cart: [], query: "", loaded: false });
  // 브라우저의 localStorage(흉내). null이면 저장된 것이 없다.
  const [stored, setStored] = useState<string | null>(null);
  const [log, setLog] = useState<Entry[]>([]);
  const [lastRan, setLastRan] = useState<{ A: boolean; B: boolean } | null>(null);
  const [queryStep, setQueryStep] = useState(0);

  const push = (title: string, steps: Step[]) => {
    setLog((prev) => [{ id: (prev[0]?.id ?? 0) + 1, title, steps }, ...prev].slice(0, 20));
    setLastRan({ A: steps.some((s) => s.kind === "A"), B: steps.some((s) => s.kind === "B") });
  };

  const openPage = () => {
    const cart: CartItem[] = stored === null ? [] : (JSON.parse(stored) as CartItem[]);
    const saved = JSON.stringify(cart);
    setApp({ opened: true, cart, query: "", loaded: true });
    setQueryStep(0);
    setStored(saved);
    push(app.opened ? "페이지 새로고침" : "페이지 열기", [
      {
        kind: "init",
        text:
          stored === null
            ? "`useState(() => ...)`의 초기화 함수(initializer function)가 `localStorage.getItem`을 봐요. 저장된 것이 없어 `[]`로 시작해요."
            : `\`useState(() => ...)\`의 초기화 함수(initializer function)가 \`JSON.parse\`로 꺼내요. 장바구니: ${cartText(cart)}`,
      },
      { kind: "render", text: "첫 그리기(render). `loading`이 `true`라 `불러오는 중 ...`" },
      { kind: "B", text: "`[cart]`도 처음 그린 뒤 한 번은 돌아요. 코드에서 위에 있어 먼저 돌고, 꺼낸 값을 그대로 다시 저장해요.", saved },
      { kind: "A", text: "의존성 배열(dependency array) `[]`: 처음 그린 뒤 한 번. `load()`가 `fetch(\"/api/menus.json\")`을 보내요." },
      { kind: "fetch", text: "응답이 오면 `setRemoteMenus(data)`로 메뉴 3개, `finally`에서 `setLoading(false)`." },
      { kind: "render", text: "다시 그리기(re-render). 메뉴 카드 3장이 보여요." },
      { kind: "skipB", text: "`cart`는 그대로예요." },
      { kind: "skipA", text: "`[]` 안에 바뀔 값이 없어요." },
    ]);
  };

  const addIced = () => {
    const exists = app.cart.some((c) => c.menu.id === ICED.id);
    const cart = exists
      ? app.cart.map((c) => (c.menu.id === ICED.id ? { ...c, quantity: c.quantity + 1 } : c))
      : [...app.cart, { menu: ICED, quantity: 1 }];
    const saved = JSON.stringify(cart);
    setApp({ ...app, cart });
    setStored(saved);
    push("담기(아이스아메리카노)", [
      { kind: "render", text: `\`setCart\`로 새 배열. 다시 그리기(re-render). 장바구니: ${cartText(cart)}` },
      { kind: "B", text: "`cart`가 바뀌어서 저장해요.", saved },
      { kind: "skipA", text: "`[]`라 처음 한 번 뒤로는 돌지 않아요." },
    ]);
  };

  const typeQuery = () => {
    const query = QUERY_STEPS[queryStep];
    setQueryStep((queryStep + 1) % QUERY_STEPS.length);
    setApp({ ...app, query });
    push(query ? `검색어 입력("${query}")` : "검색어 지우기", [
      { kind: "render", text: `\`setQuery\`로 \`query\`가 \`"${query}"\`. 다시 그리기(re-render).` },
      { kind: "skipB", text: "바뀐 것은 `query`이고 `cart`는 그대로라 돌지 않아요." },
      { kind: "skipA", text: "`[]`라 돌지 않아요." },
    ]);
  };

  const confirmOrder = () => {
    const wasEmpty = app.cart.length === 0;
    setApp({ ...app, cart: [] });
    setStored("[]");
    push("주문 확인", [
      { kind: "render", text: "`setCart([])`로 비워요. 다시 그리기(re-render)." },
      {
        kind: "B",
        text: wasEmpty
          ? "이미 비어 있었지만 `[]`도 새 배열이라 바뀐 것으로 봐요. 다시 저장해요."
          : "`cart`가 바뀌어서 빈 배열을 저장해요.",
        saved: "[]",
      },
      { kind: "skipA", text: "`[]`라 돌지 않아요." },
    ]);
  };

  const reset = () => {
    setApp({ opened: false, cart: [], query: "", loaded: false });
    setStored(null);
    setLog([]);
    setLastRan(null);
    setQueryStep(0);
  };

  const effectBox = (on: boolean | undefined) =>
    on
      ? "border-ok bg-ok/8 dark:border-ok-dark dark:bg-ok-dark/12"
      : "border-line bg-surface dark:border-line-dark dark:bg-surface-dark";

  const disabled = !app.opened;

  return (
    <div data-figure className="not-prose panel @container my-6 min-w-0 p-4 sm:p-5">
      <div className="text-label font-bold">useEffect는 언제 도나</div>

      {/* App의 effect 두 개. 코드 순서대로 B가 위(먼저). 방금 돈 쪽을 색칠한다. */}
      <div className="mt-2.5 grid grid-cols-1 gap-2 @xl:grid-cols-2">
        <div data-effect="B" className={`min-w-0 border-2 px-3 py-2 ${effectBox(lastRan?.B)}`}>
          <p className="text-label font-bold">B 장바구니 저장</p>
          <div className="mt-1 font-mono text-label leading-snug [overflow-wrap:anywhere]">
            <div>{"useEffect(() => {"}</div>
            <div className="pl-4">{"localStorage.setItem("}</div>
            <div className="pl-8">{`"${KEY}",`}</div>
            <div className="pl-8">{"JSON.stringify(cart),"}</div>
            <div className="pl-4">{");"}</div>
            <div>{"}, [cart]);"}</div>
          </div>
          <p className={`mt-1 text-label leading-snug ${MUTED}`}>{rich("`[cart]`: 처음 한 번, 그 뒤 `cart`가 바뀔 때마다")}</p>
        </div>
        <div data-effect="A" className={`min-w-0 border-2 px-3 py-2 ${effectBox(lastRan?.A)}`}>
          <p className="text-label font-bold">A 메뉴 불러오기</p>
          <div className="mt-1 font-mono text-label leading-snug [overflow-wrap:anywhere]">
            <div>{"useEffect(() => {"}</div>
            <div className="pl-4">{"load();"}</div>
            <div>{"}, []);"}</div>
          </div>
          <p className={`mt-1 text-label leading-snug ${MUTED}`}>{rich("`[]`: 처음 그린 뒤 한 번만")}</p>
        </div>
      </div>

      {/* 버튼 */}
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="앱에서 하는 일">
        <button type="button" onClick={openPage} className="btn-action tap-feedback min-h-11 px-3 text-label font-semibold">
          <RotateCw className="h-4 w-4 shrink-0" aria-hidden="true" />
          {app.opened ? "새로고침" : "페이지 열기"}
        </button>
        <button type="button" onClick={addIced} disabled={disabled} className="btn tap-feedback min-h-11 px-3 text-label disabled:opacity-45">
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          담기(아이스아메리카노)
        </button>
        <button type="button" onClick={typeQuery} disabled={disabled} className="btn tap-feedback min-h-11 px-3 text-label disabled:opacity-45">
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          검색어 입력
        </button>
        <button type="button" onClick={confirmOrder} disabled={disabled} className="btn tap-feedback min-h-11 px-3 text-label disabled:opacity-45">
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          주문 확인
        </button>
        <button type="button" onClick={reset} className="btn tap-feedback min-h-11 px-3 text-label">
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          다시 하기
        </button>
      </div>

      {/* 지금 상태 */}
      <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 border border-line bg-surface-2/40 px-3 py-2 text-label leading-snug dark:border-line-dark dark:bg-surface-2-dark/40">
        <dt className={MUTED}>화면</dt>
        <dd>{app.opened ? (app.loaded ? `메뉴 카드 ${cardCount(app.query)}장` : "불러오는 중 ...") : "아직 열지 않았어요"}</dd>
        <dt className={MUTED}>
          <span className="font-mono">query</span>
        </dt>
        <dd className="font-mono">{app.opened ? `"${app.query}"` : "-"}</dd>
        <dt className={MUTED}>
          <span className="font-mono">cart</span>
        </dt>
        <dd>{app.opened ? cartText(app.cart) : "-"}</dd>
        <dt className={MUTED}>
          <span className="font-mono">localStorage</span>
        </dt>
        <dd data-stored className="min-w-0 font-mono [overflow-wrap:anywhere]">
          {stored === null ? <span className={`font-sans ${MUTED}`}>저장된 것 없음</span> : stored}
        </dd>
      </dl>

      {/* 로그: 새 일이 위에 쌓인다 */}
      <h3 className="mt-4 text-label font-bold">일어난 순서 (새 일이 위)</h3>
      <div aria-live="polite" className="mt-1.5 flex max-h-[26rem] flex-col gap-2 overflow-y-auto">
        {log.length === 0 ? (
          <p className={`border border-dashed border-line px-3 py-2.5 text-label leading-snug dark:border-line-dark ${MUTED}`}>
            {rich("**페이지 열기**를 먼저 눌러 봐요. 그다음 담기, 검색어 입력, 주문 확인을 눌러 A와 B가 언제 도는지 봐요.")}
          </p>
        ) : (
          log.map((entry, i) => (
            <div
              key={entry.id}
              data-entry
              className={`border px-3 py-2 ${i === 0 ? "border-foreground dark:border-foreground-dark" : "border-line opacity-75 dark:border-line-dark"}`}
            >
              <p className="text-label font-bold">{entry.title}</p>
              <ol className="mt-1 flex flex-col gap-1">
                {entry.steps.map((s, j) => (
                  <li key={j} className="grid grid-cols-[4.25rem_minmax(0,1fr)] items-start gap-2">
                    <span className={`rounded-sm px-1.5 py-px text-center text-label font-semibold ${BADGE[s.kind].cls}`}>
                      {BADGE[s.kind].label}
                    </span>
                    <span className="min-w-0 text-label leading-snug">
                      {rich(s.text)}
                      {s.saved !== undefined ? (
                        <span className="mt-1 block bg-surface-2 px-2 py-1 font-mono [overflow-wrap:anywhere] dark:bg-surface-2-dark">
                          {`setItem("${KEY}", '${s.saved}')`}
                        </span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))
        )}
      </div>

      <p className={`mt-3 text-label leading-snug ${MUTED}`}>
        {rich(
          "위 순서는 배포 기준(한 번씩)이에요. 개발 모드의 `StrictMode`에서는 처음 열 때 effect를 한 번 더 돌려 봐서, 둘 다 두 번(B, A, B, A) 돌아요. 그래서 파이썬 서버 로그에 `GET /api/menus.json`이 두 줄 찍혀요(맥 크롬 실측). 검색어 입력에는 하나도 안 돌고, 담기에는 B만 한 번 돌아요.",
        )}
      </p>
    </div>
  );
}
