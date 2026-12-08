"use client";

// 32회차(React 카페 앱 둘째 날) 6절: 담기를 누를 때마다 addMenu가 어느 갈래를 타고, cart 배열이
// 어떻게 바뀌고, 화면의 장바구니와 reduce 합계가 어떻게 따라오는지 보여 준다.
// 규칙은 수업 코드의 addMenu와 같다.
//   prev.some(...)이 true면 map으로 그 칸만 { ...item, quantity: item.quantity + 1 },
//   false면 [...prev, { menu, quantity: 1 }]로 끝에 붙인다.
// 수업 후반에 같은 일을 for 문으로 다시 썼다(동작은 같다). "for...of" 보기는 prev를 한 칸씩 돌며
// next에 무엇을 push했는지와 found 값, 합계는 for (let i ...)로 total이 쌓이는 모습을 보여 준다.
// 장바구니 칸의 글자(장바구니, 아메리카노 x 2, 합계: 14,500원, 장바구니가 비어있습니다.)는 실제 앱 그대로다.
// 크롬에서 아메리카노, 아메리카노, 레몬티, 카페라떼 순으로 누르면 합계가 3,000, 6,000, 10,000, 14,500원이었다.

import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

type Menu = { id: number; name: string; price: number; category: "coffee" | "tea" };
type CartItem = { menu: Menu; quantity: number };

// data.ts의 메뉴 세 개(실제 수업 데이터).
const MENUS: Menu[] = [
  { id: 1, name: "아메리카노", price: 3000, category: "coffee" },
  { id: 2, name: "카페라떼", price: 4500, category: "coffee" },
  { id: 3, name: "레몬티", price: 4000, category: "tea" },
];

type Mode = "some" | "for";
// for...of 보기용: prev의 칸마다 같은 메뉴였는지, push한 뒤 found가 무엇이었는지.
type LoopStep = { name: string; quantity: number; same: boolean; found: boolean };
type Last = { menu: Menu; exists: boolean; before: number; loop: LoopStep[] };

const MODES: { id: Mode; label: string }[] = [
  { id: "some", label: "some + map" },
  { id: "for", label: "for...of" },
];

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const HEAD_CODE = "font-mono";
const CODE = "rounded-sm bg-surface-2 px-1 py-px font-mono text-[0.88em] [overflow-wrap:anywhere] dark:bg-surface-2-dark";

// 수업 앱의 색(Tailwind 기본 팔레트). 앱 화면을 그린 칸이라 다크 모드에서도 이 색 그대로다.
const APP = { bg: "#ffffff", ink: "#292524", muted: "#78716c", line: "#e7e5e4", page: "#f5f5f4" };

export function CartStateSimulator() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [last, setLast] = useState<Last | null>(null);
  const [mode, setMode] = useState<Mode>("some");

  // 수업 코드의 addMenu와 같은 규칙.
  const addMenu = (menu: Menu) => {
    const exists = cart.some((item) => item.menu.id === menu.id);
    const before = cart.find((item) => item.menu.id === menu.id)?.quantity ?? 0;
    // 수업 후반의 for...of 버전이 prev를 도는 모습을 적어 둔다. 결과 배열은 위 갈래와 같다.
    const loop: LoopStep[] = [];
    let found = false;
    for (const item of cart) {
      const same = item.menu.id === menu.id;
      if (same) found = true;
      loop.push({ name: item.menu.name, quantity: item.quantity, same, found });
    }
    setCart((prev) => {
      if (prev.some((item) => item.menu.id === menu.id)) {
        return prev.map((item) => (item.menu.id === menu.id ? { ...item, quantity: item.quantity + 1 } : item));
      }
      return [...prev, { menu, quantity: 1 }];
    });
    setLast({ menu, exists, before, loop });
  };

  const reset = () => {
    setCart([]);
    setLast(null);
  };

  // reduce가 sum을 쌓는 과정: 처음 0, 칸마다 sum + price * quantity.
  const steps = cart.reduce<{ sum: number; item?: CartItem }[]>(
    (acc, item) => [...acc, { sum: acc[acc.length - 1].sum + item.menu.price * item.quantity, item }],
    [{ sum: 0 }],
  );
  const total = steps[steps.length - 1].sum;
  const isFor = mode === "for";

  const branchBox = (on: boolean) =>
    on
      ? "border-ok bg-ok/8 dark:border-ok-dark dark:bg-ok-dark/12"
      : "border-line bg-surface-2/40 opacity-60 dark:border-line-dark dark:bg-surface-2-dark/40";

  return (
    <div data-figure className="not-prose panel @container my-6 min-w-0 p-4 sm:p-5">
      <div className="text-label font-bold">담기를 누르면 cart가 이렇게 바뀌어요</div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="코드 보기 고르기">
        <span className={`mr-1 text-label ${MUTED}`}>코드 보기</span>
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            aria-pressed={mode === m.id}
            data-mode={m.id}
            className={`tap-feedback min-h-11 px-3 font-mono text-label font-semibold ${mode === m.id ? "btn-action" : "btn"}`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* 메뉴 카드 세 장과 다시 하기 */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5 sm:gap-2.5" role="group" aria-label="메뉴 담기">
        {MENUS.map((m) => (
          <div
            key={m.id}
            className="flex min-w-0 flex-col gap-0.5 border border-line bg-surface px-2 pt-2 pb-2 sm:px-3 dark:border-line-dark dark:bg-surface-dark"
          >
            <span className="text-label font-bold leading-snug break-keep">{m.name}</span>
            <span className={`text-label tabular-nums ${MUTED}`}>{m.price.toLocaleString()}원</span>
            <button
              type="button"
              onClick={() => addMenu(m)}
              aria-label={`${m.name} 담기`}
              className="btn-action tap-feedback mt-1 min-h-11 w-full justify-center px-1 text-label font-semibold"
            >
              담기
            </button>
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className={`text-label leading-snug ${MUTED}`}>
          {last ? (
            <>
              방금 <code className={CODE}>onAdd(menu)</code> → <code className={CODE}>addMenu({last.menu.name})</code>
            </>
          ) : (
            "아메리카노를 두 번, 레몬티, 카페라떼를 한 번씩 눌러 봐요."
          )}
        </p>
        <button type="button" onClick={reset} className="btn tap-feedback min-h-11 px-3 text-label">
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          다시 하기
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 @xl:grid-cols-2" aria-live="polite">
        {/* 왼쪽: addMenu 안에서 일어난 일과 cart 배열 */}
        <section className="flex min-w-0 flex-col gap-4" aria-label="addMenu와 cart 배열">
          {isFor ? (
            <ForLoopView last={last} />
          ) : (
          <div className="flex flex-col gap-1.5">
            <h3 className="text-label font-bold">
              <code className={HEAD_CODE}>addMenu</code>가 탄 갈래
            </h3>
            <p className="font-mono text-label leading-snug [overflow-wrap:anywhere]">
              <span className="block">prev.some((item) =&gt;</span>
              <span className="block pl-4">
                item.menu.id === {last ? last.menu.id : "menu.id"})
              {last ? (
                <>
                  {" "}
                  <span className={`font-sans ${MUTED}`}>→</span>{" "}
                  <span
                    data-some={String(last.exists)}
                    className="rounded-sm bg-ok px-1.5 py-px font-semibold text-surface dark:bg-ok-dark dark:text-background-dark"
                  >
                    {String(last.exists)}
                  </span>
                </>
              ) : null}
              </span>
            </p>

            <div data-branch="true" className={`border px-3 py-2 ${branchBox(last?.exists === true)}`}>
              <p className="text-label font-bold">
                <code className={CODE}>true</code> 이미 담긴 메뉴
              </p>
              <p className="mt-0.5 text-label leading-snug">
                {rich("`map`으로 그 칸만 `{ ...item, quantity: item.quantity + 1 }`, 나머지는 `item` 그대로")}
              </p>
              {last?.exists ? (
                <p className="mt-1 text-label font-semibold leading-snug text-ok dark:text-ok-dark">
                  {last.menu.name} 칸의 quantity {last.before} → {last.before + 1}
                </p>
              ) : null}
            </div>

            <div data-branch="false" className={`border px-3 py-2 ${branchBox(last?.exists === false)}`}>
              <p className="text-label font-bold">
                <code className={CODE}>false</code> 처음 담는 메뉴
              </p>
              <p className="mt-0.5 text-label leading-snug">{rich("`[...prev, { menu, quantity: 1 }]`로 끝에 새 칸을 붙여요")}</p>
              {last && !last.exists ? (
                <p className="mt-1 text-label font-semibold leading-snug text-ok dark:text-ok-dark">
                  {last.menu.name} 칸이 {cart.length}번째로 붙었어요
                </p>
              ) : null}
            </div>
          </div>
          )}

          <div className="flex flex-col gap-1.5">
            <h3 className="text-label font-bold">
              지금 <code className={HEAD_CODE}>cart</code> (새 배열)
            </h3>
            <div data-cart-code className="bg-surface-2 px-3 py-2 font-mono text-label leading-relaxed dark:bg-surface-2-dark">
              {cart.length === 0 ? (
                <div>cart = []</div>
              ) : (
                <>
                  <div>cart = [</div>
                  {cart.map((item) => {
                    const changed = last?.menu.id === item.menu.id;
                    return (
                      <div
                        key={item.menu.id}
                        data-changed={changed || undefined}
                        className={`-mx-1 pr-1 pl-5 [overflow-wrap:anywhere] ${
                          changed ? "bg-ok/15 font-semibold dark:bg-ok-dark/20" : ""
                        }`}
                      >
                        {"{ "}menu: {item.menu.name}, quantity: {item.quantity}
                        {" },"}
                      </div>
                    );
                  })}
                  <div>]</div>
                </>
              )}
            </div>
            <p className={`text-label leading-snug ${MUTED}`}>
              {last ? `색칠한 칸이 방금 바뀐 칸이에요.` : "처음 값은 빈 배열이에요."}
            </p>
          </div>
        </section>

        {/* 오른쪽: 실제 앱의 장바구니 칸과 reduce */}
        <section className="flex min-w-0 flex-col gap-4" aria-label="화면의 장바구니와 합계">
          <div className="flex flex-col gap-1.5">
            <h3 className="text-label font-bold">화면의 장바구니</h3>
            <div className="rounded-md p-3" style={{ background: APP.page }}>
              <div
                data-app-cart
                className="rounded-2xl p-4 shadow-sm"
                style={{ background: APP.bg, color: APP.ink, lineHeight: 1.5 }}
              >
                <p className="text-[1.05rem] font-bold">장바구니</p>
                {cart.length === 0 ? <p className="mt-1 text-label">장바구니가 비어있습니다.</p> : null}
                {cart.map((item) => (
                  <p
                    key={item.menu.id}
                    className={`mt-1 text-label ${last?.menu.id === item.menu.id ? "font-bold" : ""}`}
                  >
                    {item.menu.name} x {item.quantity}
                  </p>
                ))}
                <p className="mt-2 border-t pt-3 text-label font-bold" style={{ borderColor: APP.line }}>
                  합계: {total.toLocaleString()}원
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <h3 className="text-label font-bold">
              {isFor ? (
                <>
                  <code className={HEAD_CODE}>for</code> 문이 쌓는 <code className={HEAD_CODE}>total</code>
                </>
              ) : (
                <>
                  <code className={HEAD_CODE}>reduce</code>가 쌓는 <code className={HEAD_CODE}>sum</code>
                </>
              )}
            </h3>
            <ol data-reduce className="flex flex-wrap items-start gap-x-1 gap-y-2">
              {steps.map((s, i) => (
                <li key={i} className="flex items-start gap-1">
                  {i > 0 ? <ArrowRight className={`mt-1.5 h-4 w-4 shrink-0 ${MUTED}`} aria-hidden="true" /> : null}
                  <span className="flex flex-col items-start gap-0.5">
                    <span
                      className={`border px-2 py-0.5 font-mono text-label font-semibold tabular-nums ${
                        i === steps.length - 1
                          ? "border-accent bg-accent/10 text-accent dark:border-accent-dark dark:bg-accent-dark/15 dark:text-accent-dark"
                          : "border-line bg-surface dark:border-line-dark dark:bg-surface-dark"
                      }`}
                    >
                      {s.sum.toLocaleString()}
                    </span>
                    {isFor ? (
                      <span className={`flex flex-col font-mono text-[0.8rem] leading-tight tabular-nums ${MUTED}`}>
                        <span className="font-semibold">{s.item ? `i = ${i - 1}` : "total = 0"}</span>
                        {s.item ? <span>{`+ ${s.item.menu.price} * ${s.item.quantity}`}</span> : null}
                      </span>
                    ) : (
                      <span className={`${s.item ? "font-mono" : ""} text-[0.8rem] leading-tight tabular-nums ${MUTED}`}>
                        {s.item ? `+ ${s.item.menu.price} * ${s.item.quantity}` : "처음 값"}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
            <p className={`text-label leading-snug ${MUTED}`}>
              {isFor
                ? cart.length === 0
                  ? rich("`cart.length`가 `0`이라 한 번도 돌지 않아요. `total`은 `0` 그대로예요.")
                  : cart.length === 1
                    ? rich("`i`가 `0` 한 번만 돌며 `total`에 `price * quantity`를 더해요.")
                    : rich(`\`i\`가 \`0\`부터 \`${cart.length - 1}\`까지 돌며 \`total\`에 \`price * quantity\`를 더해요.`)
                : cart.length === 0
                  ? rich("칸이 없으면 처음 값 `0`이 그대로 합계예요.")
                  : rich("칸마다 `price * quantity`를 `sum`에 더해요. 마지막 값이 합계예요.")}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

// for...of 보기: prev를 한 칸씩 돌며 next에 무엇을 push했는지, found가 어떻게 바뀌는지, 끝의 if (!found).
function ForLoopView({ last }: { last: Last | null }) {
  const foundChip = (v: boolean) => (
    <span
      className={`rounded-sm px-1.5 py-px font-mono text-label font-semibold ${
        v ? "bg-ok text-surface dark:bg-ok-dark dark:text-background-dark" : `border border-line dark:border-line-dark ${MUTED}`
      }`}
    >
      found = {String(v)}
    </span>
  );
  const pushedNew = last !== null && !last.exists;

  return (
    <div className="flex flex-col gap-1.5" data-for-view>
      <h3 className="text-label font-bold">
        <code className={HEAD_CODE}>for...of</code>로 <code className={HEAD_CODE}>prev</code>를 한 칸씩
      </h3>
      <div className="font-mono text-label leading-snug">
        <div>{"const next = [];"}</div>
        <div>{"let found = false;"}</div>
      </div>

      {last === null ? (
        <p className={`text-label leading-snug ${MUTED}`}>담기를 누르면 칸마다 무엇을 push했는지 여기 나와요.</p>
      ) : last.loop.length === 0 ? (
        <p className={`border border-dashed border-line px-3 py-2 text-label leading-snug dark:border-line-dark ${MUTED}`}>
          {rich("`prev`가 비어 있어 한 번도 돌지 않아요.")}
        </p>
      ) : (
        <ol className="flex flex-col gap-1.5" data-loop>
          {last.loop.map((step, i) => (
            <li
              key={i}
              data-same={step.same || undefined}
              className={`border px-3 py-2 ${
                step.same
                  ? "border-ok bg-ok/8 dark:border-ok-dark dark:bg-ok-dark/12"
                  : "border-line bg-surface-2/40 dark:border-line-dark dark:bg-surface-2-dark/40"
              }`}
            >
              <p className="text-label font-bold">
                {i + 1}번째 칸: item = {step.name} x {step.quantity}
                <span className={`ml-1.5 font-normal ${MUTED}`}>{step.same ? "같은 메뉴" : "다른 메뉴"}</span>
              </p>
              <p className="mt-0.5 text-label leading-snug">
                {step.same
                  ? rich(`\`next.push({ menu: item.menu, quantity: ${step.quantity} + 1 })\` 새 객체`)
                  : rich("`next.push(item)` 그대로")}
              </p>
              <div className="mt-1">{foundChip(step.found)}</div>
            </li>
          ))}
        </ol>
      )}

      {last !== null ? (
        <div
          data-not-found={pushedNew || undefined}
          className={`border px-3 py-2 ${
            pushedNew
              ? "border-ok bg-ok/8 dark:border-ok-dark dark:bg-ok-dark/12"
              : "border-line bg-surface-2/40 opacity-60 dark:border-line-dark dark:bg-surface-2-dark/40"
          }`}
        >
          <p className="text-label font-bold">
            <code className={CODE}>if (!found)</code> {pushedNew ? "통과" : "건너뜀"}
          </p>
          <p className="mt-0.5 text-label leading-snug">
            {pushedNew
              ? rich(`\`found\`가 \`false\`라 \`next.push({ menu: menu, quantity: 1 })\`로 ${last.menu.name} 칸을 끝에 붙여요`)
              : rich("`found`가 `true`라 새 칸을 붙이지 않아요")}
          </p>
        </div>
      ) : null}
    </div>
  );
}
