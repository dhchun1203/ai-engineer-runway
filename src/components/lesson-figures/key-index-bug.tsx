"use client";

// 34회차(React 카페 앱 넷째 날) 9절: key={i}(순서 번호)와 key={menu.id}의 차이.
// 카드마다 useToggle로 찜 상태(state)를 기억한다. React는 key가 같은 카드를 같은 컴포넌트로 보고 상태를 그대로 두고,
// 목록에서 빠진 key의 컴포넌트는 상태와 함께 버리고, 새 key는 처음 상태(false)로 만든다. 그 규칙을 그대로 흉내 낸다.
// 실측(맥 크롬):
//   key={i}: 아이스아메리카노 찜 → "자몽" 검색 → 남은 자몽티가 찜함(자리 0번 상태를 물려받음) → 검색 지우기 → 아이스아메리카노 찜함
//   key={menu.id}: 아이스아메리카노 찜 → "자몽" 검색 → 자몽티 찜하기 → 검색 지우기 → 아이스아메리카노 찜하기(빠질 때 상태도 사라짐)

import { useState } from "react";
import { Heart, RotateCcw, Search, X } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

type Menu = { id: number; name: string; price: number };
const MENUS: Menu[] = [
  { id: 1, name: "아이스아메리카노", price: 5000 },
  { id: 2, name: "카페모카", price: 4000 },
  { id: 3, name: "자몽티", price: 3000 },
];
const QUERY = "자몽";

type Mode = "index" | "id";
// key마다 살아 있는 카드 컴포넌트의 상태. owner는 찜을 누를 때 그 카드에 그려져 있던 메뉴.
type Slot = { on: boolean; owner: number | null };

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

const visible = (query: string) => (query ? MENUS.filter((m) => m.name.includes(query)) : MENUS);
const keysOf = (mode: Mode, list: Menu[]) => list.map((m, i) => (mode === "index" ? i : m.id));
const fresh = (mode: Mode, query: string): Record<number, Slot> =>
  Object.fromEntries(keysOf(mode, visible(query)).map((k) => [k, { on: false, owner: null }]));

export function KeyIndexBug() {
  const [mode, setMode] = useState<Mode>("index");
  const [query, setQuery] = useState("");
  const [slots, setSlots] = useState<Record<number, Slot>>(() => fresh("index", ""));
  const [note, setNote] = useState<string | null>(null);

  const list = visible(query);
  const keys = keysOf(mode, list);

  // 검색어가 바뀌면 React가 하는 일: 같은 key는 그대로, 빠진 key는 상태째 버림, 새 key는 처음 상태로.
  const changeQuery = (next: string) => {
    if (next === query) return;
    const nextKeys = keysOf(mode, visible(next));
    const kept = nextKeys.filter((k) => k in slots);
    const removed = Object.keys(slots)
      .map(Number)
      .filter((k) => !nextKeys.includes(k));
    const added = nextKeys.filter((k) => !(k in slots));
    const nextSlots: Record<number, Slot> = {};
    for (const k of nextKeys) nextSlots[k] = slots[k] ?? { on: false, owner: null };
    setSlots(nextSlots);
    setQuery(next);
    const parts: string[] = [];
    const names = (ks: number[]) => ks.map((k) => `\`key ${k}\``).join(", ");
    if (kept.length) parts.push(`그대로 남은 키 ${names(kept)}: 같은 카드로 보고 상태를 그대로 둬요.`);
    if (removed.length) parts.push(`빠진 키 ${names(removed)}: 카드와 상태를 함께 버려요.`);
    if (added.length) parts.push(`새 키 ${names(added)}: 새로 만들어 \`찜하기\`부터 시작해요.`);
    setNote(parts.join(" "));
  };

  const toggle = (key: number, menu: Menu) => {
    const cur = slots[key];
    setSlots({ ...slots, [key]: { on: !cur.on, owner: !cur.on ? menu.id : null } });
    setNote(`\`key ${key}\` 카드의 상태(state)를 \`${!cur.on}\`로 바꿨어요.`);
  };

  const changeMode = (m: Mode) => {
    if (m === mode) return;
    setMode(m);
    setQuery("");
    setSlots(fresh(m, ""));
    setNote("key 붙이는 법을 바꾸면 카드가 모두 새로 만들어져요. 처음부터 해 봐요.");
  };

  const reset = () => {
    setQuery("");
    setSlots(fresh(mode, ""));
    setNote(null);
  };

  return (
    <div data-figure className="not-prose panel @container my-6 min-w-0 p-4 sm:p-5">
      <div className="text-label font-bold">key가 같으면 같은 카드</div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="key 고르기">
        <span className={`mr-1 text-label ${MUTED}`}>키(key)</span>
        {(
          [
            { id: "index", label: "key={i}" },
            { id: "id", label: "key={menu.id}" },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            data-mode={m.id}
            onClick={() => changeMode(m.id)}
            aria-pressed={mode === m.id}
            className={`tap-feedback min-h-11 px-3 font-mono text-label font-semibold ${mode === m.id ? "btn-action" : "btn"}`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <div
          className="flex min-h-11 min-w-[7rem] flex-1 items-center gap-2 border border-line bg-surface px-3 text-label dark:border-line-dark dark:bg-surface-dark"
          aria-label="검색 칸"
        >
          <Search className={`h-4 w-4 shrink-0 ${MUTED}`} aria-hidden="true" />
          {query ? <span className="font-semibold">{query}</span> : <span className={MUTED}>메뉴 검색</span>}
        </div>
        <button type="button" data-search onClick={() => changeQuery(QUERY)} className="btn tap-feedback min-h-11 px-3 text-label">
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          {QUERY} 검색
        </button>
        <button type="button" data-clear onClick={() => changeQuery("")} className="btn tap-feedback min-h-11 px-3 text-label">
          <X className="h-4 w-4 shrink-0" aria-hidden="true" />
          검색 지우기
        </button>
        <button type="button" onClick={reset} className="btn tap-feedback min-h-11 px-3 text-label">
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          다시 하기
        </button>
      </div>

      {/* 카드 목록 */}
      <div className="mt-3 grid grid-cols-1 gap-2 @lg:grid-cols-3" aria-live="polite">
        {list.map((menu, i) => {
          const key = keys[i];
          const slot = slots[key];
          const inherited = slot.on && slot.owner !== null && slot.owner !== menu.id;
          return (
            <div
              key={`${mode}-${key}`}
              data-card={menu.id}
              data-on={slot.on}
              className={`flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-2 px-3 py-2.5 @lg:flex-col @lg:items-stretch ${
                inherited
                  ? "border-destructive bg-destructive/8 dark:border-destructive-dark dark:bg-destructive-dark/12"
                  : "border-line bg-surface dark:border-line-dark dark:bg-surface-dark"
              }`}
            >
              <div className="min-w-0">
                <span className="rounded-sm bg-foreground px-1.5 py-px font-mono text-[0.8rem] font-semibold text-surface dark:bg-foreground-dark dark:text-background-dark">
                  key {key}
                </span>
                <p className="mt-1 text-label font-bold">{menu.name}</p>
                <p className={`text-label tabular-nums ${MUTED}`}>{menu.price.toLocaleString()}원</p>
              </div>
              <div className="flex flex-col items-stretch gap-1">
                <button
                  type="button"
                  onClick={() => toggle(key, menu)}
                  aria-pressed={slot.on}
                  aria-label={`${menu.name} ${slot.on ? "찜함" : "찜하기"}`}
                  className={`tap-feedback min-h-11 justify-center px-3 text-label font-semibold ${slot.on ? "btn-action" : "btn"}`}
                >
                  <Heart className="h-4 w-4 shrink-0" fill={slot.on ? "currentColor" : "none"} aria-hidden="true" />
                  {slot.on ? "찜함" : "찜하기"}
                </button>
                {inherited ? (
                  <span className="text-label font-semibold leading-snug text-destructive dark:text-destructive-dark">
                    {MENUS.find((m) => m.id === slot.owner)?.name}의 찜을 물려받음
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* React가 기억하는 것 */}
      <div className="mt-3 border border-line bg-surface-2/40 px-3 py-2 dark:border-line-dark dark:bg-surface-2-dark/40">
        <p className="text-label font-bold">React가 기억하는 상태(state)</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {keys.map((k) => (
            <span key={k} className="border border-line bg-surface px-2 py-0.5 font-mono text-label dark:border-line-dark dark:bg-surface-dark">
              key {k}: {String(slots[k].on)}
            </span>
          ))}
        </div>
        <p className={`mt-1.5 text-label leading-snug ${MUTED}`}>
          {note
            ? rich(note)
            : rich("아이스아메리카노를 `찜하기` 한 뒤 `자몽` 검색, 검색 지우기를 차례로 눌러 봐요. 두 키(key)로 한 번씩.")}
        </p>
      </div>

      <p className={`mt-3 text-label leading-snug ${MUTED}`}>
        {rich(
          "카드 한 장 = `MenuCard` 컴포넌트(component), 위의 검은 이름표 = 키(key), `찜함`/`찜하기` = 그 컴포넌트 안의 상태(state, `useToggle`)예요.",
        )}
      </p>
      <p className="mt-2.5 border-t border-line pt-2.5 text-center text-body font-bold dark:border-line-dark">
        React는 key가 같으면 같은 카드로 보고 상태를 그대로 둔다
      </p>
    </div>
  );
}
