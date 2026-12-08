'use client';

// 휴대폰에서 본문 SVG 그림(data-diagram)을 크게 보는 창.
//
// 왜: 본문 그림은 viewBox 비율대로 화면 폭에 맞춰 통째로 줄어든다. 아이패드(1024)에서는
// 그림 글자가 13px 안팎이지만 휴대폰(375)에서는 7~8px까지 작아진다
// (2026-12-07 check-figure-fit --font-report 실측, 정규 레슨 156개 중 134개가 9px 미만).
// 그림 121장을 휴대폰용으로 다시 그리지 않고, 휴대폰 폭에서만 "크게 보기"를 붙인다.
// 창 안에서는 그림을 viewBox 원래 크기(1단위 = 1px, 그린 그대로의 글자 크기)로 펼치고,
// 화면보다 넓으면 옆으로 밀어 본다. 아이패드와 데스크톱 화면은 아무것도 바뀌지 않는다.
//
// 루트 레이아웃에 한 번만 둔다. "그림 크게 보기" 버튼은 빌드 때 그림 바로 뒤에 들어가
// 있다(src/lib/rehype-diagram-zoom.ts, CSS로 휴대폰 폭에서만 보인다). 여기서는 그림이나
// 버튼을 누르는 것을 문서 전체에서 한 번에 받아 창을 연다.
// 요약 영상(PlayerFrame) 안의 복제본은 data-print-hide 안이라 뺀다.
// 휴대폰의 뒤로 가기 동작이 레슨을 떠나지 않고 창만 닫도록 history에 한 칸을 쌓는다.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

const PHONE_QUERY = '(max-width: 639px)';
const SOURCE_SELECTOR = '.prose [data-diagram]';
const BUTTON_ATTR = 'data-diagram-zoom';

function isSource(el: Element | null): el is SVGSVGElement {
  return !!el && el.matches(SOURCE_SELECTOR) && !el.closest('[data-print-hide]');
}

// path: 연 페이지. 창이 열린 채 다른 페이지로 가면(링크 이동) 그 창은 버린다.
// step: 레슨 Step(강조색). 창은 .prose 밖이라 globals.css가 이 값으로 그림 색을 다시 준다.
type Open = { svg: SVGSVGElement; title: string; width: number; path: string; step: string };

export function DiagramZoom() {
  const pathname = usePathname();
  const [state, setOpen] = useState<Open | null>(null);
  const open = state && state.path === pathname ? state : null;
  const hostRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const pushedRef = useRef(false);

  const openFor = useCallback((svg: SVGSVGElement, trigger: HTMLElement | null) => {
    const vb = svg.viewBox?.baseVal;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    // 문서 안 중복 id를 만들지 않는다(접근 이름은 창의 aria-label이 준다).
    clone.removeAttribute('aria-labelledby');
    clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    returnFocusRef.current = trigger;
    setOpen({
      svg: clone,
      title: svg.querySelector('title')?.textContent?.trim() ?? '',
      width: vb && vb.width > 0 ? vb.width : svg.getBoundingClientRect().width,
      path: window.location.pathname,
      step: svg.closest<HTMLElement>('[data-step]')?.dataset.step ?? '1',
    });
  }, []);

  // 그림이나 버튼을 누르면 연다. 휴대폰 폭에서만(아이패드, 데스크톱은 지금 그대로).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!window.matchMedia(PHONE_QUERY).matches) return;
      const target = e.target as Element | null;
      if (!target) return;
      const btn = target.closest<HTMLElement>(`[${BUTTON_ATTR}]`);
      if (btn) {
        const svg = btn.previousElementSibling;
        if (isSource(svg)) openFor(svg, btn);
        return;
      }
      const svg = target.closest('svg[data-diagram]');
      if (isSource(svg)) {
        const next = svg.nextElementSibling;
        openFor(svg, next instanceof HTMLElement ? next : null);
      }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [openFor]);

  const close = useCallback(() => {
    // 열 때 쌓은 history 한 칸을 되돌리면 popstate가 창을 닫는다.
    if (pushedRef.current) {
      window.history.back();
    } else {
      setOpen(null);
    }
  }, []);

  // 열려 있는 동안: 복제본 얹기, 본문 스크롤 잠금, Esc와 뒤로 가기로 닫기, 포커스 이동.
  useEffect(() => {
    if (!open) return;
    const host = hostRef.current;
    host?.replaceChildren(open.svg);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    window.history.pushState({ diagramZoom: true }, '');
    pushedRef.current = true;
    const onPop = () => {
      pushedRef.current = false;
      setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();

    return () => {
      pushedRef.current = false;
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      host?.replaceChildren();
      returnFocusRef.current?.focus();
    };
  }, [open, close]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={open.title ? `그림 크게 보기: ${open.title}` : '그림 크게 보기'}
      className="diagram-zoom fixed inset-0 z-50 flex flex-col"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2 dark:border-line-dark">
        {/* 가로로 돌리면 그림이 한 화면에 들어오므로 안내는 세로 화면에서만 보인다(CSS). */}
        <p className="diagram-zoom-hint text-label">옆으로 밀거나 휴대폰을 가로로 돌려 보세요</p>
        <button
          ref={closeRef}
          type="button"
          onClick={close}
          aria-label="크게 보기 닫기"
          className="btn tap-feedback inline-flex min-h-11 min-w-11 items-center justify-center"
        >
          <X aria-hidden="true" size={20} />
        </button>
      </div>
      {/* 가운데 두기는 m-auto로 한다. justify-center로 하면 그림이 화면보다 넓을 때
          왼쪽이 잘려 스크롤로도 못 본다. */}
      <div className="flex flex-1 overflow-auto overscroll-contain px-4 py-6">
        <div
          ref={hostRef}
          data-step={open.step}
          className="diagram-zoom-stage m-auto shrink-0"
          style={{ width: `max(100%, ${open.width}px)` }}
        />
      </div>
      {open.title ? (
        <p className="diagram-zoom-caption border-t border-line px-4 py-3 dark:border-line-dark">{open.title}</p>
      ) : null}
    </div>
  );
}
