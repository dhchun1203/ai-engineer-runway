"use client";

// 수업 레슨 "뜯어보기" 방식 2절: 파일 하나를 통째로 보여 주고, 줄 묶음마다 설명을 붙인다.
// MDX에서 펜스 코드 블록 하나를 자식으로 받는다. 하이라이트는 빌드 때 rehype-pretty-code가 이미 했고
// (브라우저에 하이라이터를 싣지 않는다), 이 부품은 그 결과의 [data-line] 줄에 묶음 표시와 설명 칸만 붙인다.
//   notes: [{ from, to, text, open? }]. 줄 번호는 1부터, 자식 코드의 [data-line] 순서다.
//          text의 `백틱`은 인라인 코드, **굵게**는 굵은 글씨, 빈 줄(\n\n)은 문단 나눔이다.
//          open: true인 묶음은 처음부터 펼쳐 둔다. 아무 묶음에도 없으면 첫 묶음만 펼친다.
// 묶음 첫 줄 앞의 + 표시를 누르거나(줄 어디를 눌러도 된다) Enter, Space로 연다. 설명은 그 묶음 바로 아래에 펼쳐진다.
// 복사 버튼, 언어 딱지, 다크 모드는 지금 코드 블록(code-block.tsx) 그대로다. 복사는 [data-line]만 모으므로 설명은 섞이지 않는다.
//
// 설명 칸은 React가 만든 코드 줄 사이에 DOM으로 끼운 빈 상자이고, 내용은 포털로 그린다.
// 코드 블록은 MDX가 만든 고정 내용이라 다시 그려질 일이 없어서 끼운 상자가 React와 부딪히지 않는다.
// 정리(cleanup) 때 끼운 상자와 붙인 속성을 모두 걷어 낸다.

import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

export type WalkNote = { from: number; to: number; text: string; open?: boolean };

// 코드 줄에 붙는 모양. 사이트 CSS(globals.css)는 건드리지 않고 이 부품 안에서만 쓴다.
// Shiki 규칙(code[data-theme*=" "] span)이 글자 조각마다 바탕을 칠하므로, 그보다 구체적인 선택자로 조각 바탕을 비운다.
const CSS = `
[data-code-walk] [data-code-block] { margin: 0; }
[data-code-walk] pre > code {
  counter-reset: walk-line;
  /* 설명 상자(sticky)는 부모 상자 안에서만 붙어 있는다. code가 가장 긴 줄만큼 넓어야 옆으로 밀어도 따라온다. */
  min-width: max-content;
}
[data-code-walk] pre > code > [data-line] {
  position: relative;
  padding-left: 3.4em;
  counter-increment: walk-line;
}
[data-code-walk] pre > code > [data-line]::before {
  content: counter(walk-line);
  position: absolute;
  left: 0;
  width: 2em;
  text-align: right;
  color: var(--color-badge-neutral-text);
  font-size: 0.85em;
  user-select: none;
}
.dark [data-code-walk] pre > code > [data-line]::before { color: var(--color-badge-neutral-text-dark); }
[data-code-walk] code[data-theme*=" "] > [data-line] span { background-color: transparent; }
[data-code-walk] code[data-theme*=" "] > [data-walk-group] { cursor: pointer; }
[data-code-walk] code[data-theme*=" "] > [data-walk-single] { line-height: 2.75rem; }
[data-code-walk] code[data-theme*=" "] > [data-walk-start]::after {
  content: "+";
  position: absolute;
  left: 2.35em;
  width: 0.9em;
  text-align: center;
  font-weight: 700;
  color: var(--color-action);
  user-select: none;
}
.dark [data-code-walk] code[data-theme*=" "] > [data-walk-start]::after { color: var(--color-action-dark); }
[data-code-walk] code[data-theme*=" "] > [data-walk-start][data-walk-open]::after { content: "-"; }
[data-code-walk] code[data-theme*=" "] > [data-walk-open] {
  background-color: color-mix(in srgb, var(--color-warn) 14%, transparent);
  box-shadow: inset 4px 0 0 var(--color-warn);
}
.dark [data-code-walk] code[data-theme*=" "] > [data-walk-open] {
  background-color: color-mix(in srgb, var(--color-warn-dark) 16%, transparent);
  box-shadow: inset 4px 0 0 var(--color-warn-dark);
}
@media (hover: hover) {
  [data-code-walk] code[data-theme*=" "] > [data-walk-group]:not([data-walk-open]):hover {
    background-color: color-mix(in srgb, var(--color-warn) 7%, transparent);
  }
}
[data-code-walk] code[data-theme*=" "] > [data-walk-start]:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: -2px;
}
.dark [data-code-walk] code[data-theme*=" "] > [data-walk-start]:focus-visible { outline-color: var(--color-accent-dark); }
[data-code-walk] code[data-theme*=" "] > [data-walk-note] {
  position: sticky;
  left: 0;
  width: var(--walk-cw, 100%);
  box-sizing: border-box;
  padding: 0.35rem 0 0.75rem;
  white-space: normal;
  word-break: keep-all;
  overflow-wrap: anywhere;
  font-family: var(--font-pretendard), "Pretendard", ui-sans-serif, system-ui, sans-serif;
  font-size: 0.97rem;
  line-height: 1.7;
  color: var(--color-foreground);
  cursor: auto;
}
.dark [data-code-walk] code[data-theme*=" "] > [data-walk-note] { color: var(--color-foreground-dark); }
[data-code-walk] code[data-theme*=" "] > [data-walk-note][hidden] { display: none; }
[data-code-walk] [data-walk-note-box] {
  display: block;
  border-left: 4px solid var(--color-warn);
  background-color: color-mix(in srgb, var(--color-warn) 7%, var(--color-surface));
  padding: 0.6rem 0.85rem;
}
.dark [data-code-walk] [data-walk-note-box] {
  border-left-color: var(--color-warn-dark);
  background-color: color-mix(in srgb, var(--color-warn-dark) 8%, var(--color-surface-dark));
}
[data-code-walk] code[data-theme*=" "] [data-walk-note] span {
  color: inherit;
  background-color: transparent;
}
[data-code-walk] [data-walk-note-box] > span + span { margin-top: 0.5em; }
[data-code-walk] [data-walk-note-box] code {
  color: var(--color-foreground);
  background-color: var(--color-surface-2);
}
.dark [data-code-walk] [data-walk-note-box] code {
  color: var(--color-foreground-dark);
  background-color: var(--color-surface-2-dark);
}
`;

function NoteBody({ text }: { text: string }) {
  const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <span data-walk-note-box>
      {paras.map((p, i) => (
        <span key={i} className="block">
          {rich(p)}
        </span>
      ))}
    </span>
  );
}

function initialOpen(notes: WalkNote[]) {
  const any = notes.some((n) => n.open);
  return notes.map((n, i) => (any ? Boolean(n.open) : i === 0));
}

export function CodeWalk({ file, notes, children }: { file: string; notes: WalkNote[]; children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const [open, setOpen] = useState<boolean[]>(() => initialOpen(notes));
  // 묶음마다 설명 상자(끼운 DOM). 줄 범위가 틀린 묶음은 null이다.
  const [slots, setSlots] = useState<(HTMLElement | null)[]>([]);
  // 묶음마다 그 묶음에 든 줄 요소.
  const groupLines = useRef<HTMLElement[][]>([]);
  // MDX는 다시 그릴 때마다 notes 배열을 새로 만든다. 내용이 같으면 줄 표시를 다시 붙이지 않게 글자로 비교한다.
  const notesKey = JSON.stringify(notes.map((n) => [n.from, n.to]));
  const notesRef = useRef(notes);
  useLayoutEffect(() => {
    notesRef.current = notes;
  });

  const toggle = useCallback((i: number) => {
    setOpen((cur) => cur.map((v, j) => (j === i ? !v : v)));
  }, []);

  // 코드 줄에 묶음 표시를 붙이고, 묶음 끝 줄 뒤에 설명 상자를 끼운다.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const code = root?.querySelector<HTMLElement>("pre > code");
    if (!root || !code) return;
    const lines = Array.from(code.children).filter((el): el is HTMLElement => el.hasAttribute("data-line"));
    const made: (HTMLElement | null)[] = [];
    const touched: HTMLElement[] = [];
    const used = new Set<number>();
    groupLines.current = [];

    notesRef.current.forEach((note, gi) => {
      const ok =
        Number.isInteger(note.from) &&
        Number.isInteger(note.to) &&
        note.from >= 1 &&
        note.from <= note.to &&
        note.to <= lines.length &&
        !Array.from({ length: note.to - note.from + 1 }, (_, k) => note.from + k).some((n) => used.has(n));
      if (!ok) {
        console.error(`CodeWalk(${file}): 묶음 ${gi + 1}의 줄 범위 ${note.from}-${note.to}이 코드(${lines.length}줄)와 맞지 않거나 다른 묶음과 겹쳐요.`);
        made.push(null);
        groupLines.current.push([]);
        return;
      }
      const group = lines.slice(note.from - 1, note.to);
      group.forEach((el, k) => {
        used.add(note.from + k);
        el.setAttribute("data-walk-group", String(gi));
        if (group.length === 1) el.setAttribute("data-walk-single", "");
        touched.push(el);
      });
      const first = group[0];
      const noteId = `${baseId}-note-${gi}`;
      first.setAttribute("data-walk-start", "");
      first.setAttribute("role", "button");
      first.setAttribute("tabindex", "0");
      first.setAttribute("aria-controls", noteId);
      first.setAttribute(
        "aria-label",
        note.from === note.to ? `${file} ${note.from}번 줄 설명` : `${file} ${note.from}번에서 ${note.to}번 줄 설명`,
      );
      const box = document.createElement("div");
      box.setAttribute("data-walk-note", "");
      box.id = noteId;
      group[group.length - 1].after(box);
      made.push(box);
      groupLines.current.push(group);
    });

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const line = target?.closest<HTMLElement>("[data-walk-group]");
      if (!line || line.parentElement !== code) return;
      // 글자를 끌어 고르던 중이면 펼치지 않는다.
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().length > 0) return;
      toggle(Number(line.getAttribute("data-walk-group")));
    };
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.hasAttribute("data-walk-start") || target.parentElement !== code) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle(Number(target.getAttribute("data-walk-group")));
      }
    };
    code.addEventListener("click", onClick);
    code.addEventListener("keydown", onKey);
    setSlots(made);

    return () => {
      code.removeEventListener("click", onClick);
      code.removeEventListener("keydown", onKey);
      made.forEach((box) => box?.remove());
      for (const el of touched) {
        for (const a of [
          "data-walk-group",
          "data-walk-single",
          "data-walk-start",
          "data-walk-open",
          "role",
          "tabindex",
          "aria-controls",
          "aria-label",
          "aria-expanded",
        ]) {
          el.removeAttribute(a);
        }
      }
      groupLines.current = [];
      setSlots([]);
    };
  }, [notesKey, file, baseId, toggle]);

  // 펼침 상태를 줄 속성과 설명 상자에 옮긴다.
  useLayoutEffect(() => {
    slots.forEach((box, gi) => {
      const lines = groupLines.current[gi] ?? [];
      const isOpen = Boolean(open[gi]);
      lines.forEach((el) => {
        if (isOpen) el.setAttribute("data-walk-open", "");
        else el.removeAttribute("data-walk-open");
      });
      lines[0]?.setAttribute("aria-expanded", isOpen ? "true" : "false");
      if (box) box.hidden = !isOpen;
    });
  }, [open, slots]);

  // 설명 상자는 코드가 옆으로 밀려도 화면 안에 붙어 있게 한다(sticky). 그 너비를 코드 칸의 보이는 폭에 맞춘다.
  useEffect(() => {
    const root = rootRef.current;
    const pre = root?.querySelector<HTMLElement>("pre");
    if (!root || !pre) return;
    const fit = () => {
      // sticky의 left: 0은 pre의 안쪽 여백 안쪽 끝이다. 상자 너비는 그 여백을 뺀 보이는 폭이다.
      const ps = getComputedStyle(pre);
      const pad = (parseFloat(ps.paddingLeft) || 0) + (parseFloat(ps.paddingRight) || 0);
      root.style.setProperty("--walk-cw", `${Math.max(0, pre.clientWidth - pad)}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(pre);
    return () => ro.disconnect();
  }, []);

  const valid = slots.filter(Boolean).length;
  const allOpen = valid > 0 && slots.every((box, i) => !box || open[i]);

  return (
    <div ref={rootRef} data-code-walk className="my-6">
      <style href="lesson-code-walk" precedence="default">
        {CSS}
      </style>
      <div className="not-prose flex flex-wrap items-center gap-2 border border-b-0 border-line bg-surface px-3 py-2 dark:border-line-dark dark:bg-surface-dark">
        <span className="min-w-0 bg-foreground px-2 py-0.5 font-mono text-label font-semibold text-background [overflow-wrap:anywhere] dark:bg-foreground-dark dark:text-background-dark">
          {file}
        </span>
        <span className="text-[0.8rem] text-badge-neutral-text dark:text-badge-neutral-text-dark">
          + 표시가 붙은 줄을 누르면 설명이 나와요
        </span>
        <button
          type="button"
          onClick={() => setOpen(notes.map(() => !allOpen))}
          aria-pressed={allOpen}
          className="btn tap-feedback ml-auto min-h-11 px-3 text-label font-semibold"
        >
          {allOpen ? (
            <ChevronsDownUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronsUpDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {allOpen ? "설명 모두 접기" : "설명 모두 펼치기"}
        </button>
      </div>
      {children}
      {slots.map((box, i) =>
        box ? <Fragment key={`${baseId}-${i}`}>{createPortal(<NoteBody text={notes[i].text} />, box)}</Fragment> : null,
      )}
    </div>
  );
}
