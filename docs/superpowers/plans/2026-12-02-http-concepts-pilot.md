# HTTP 뜯어보기 파일럿 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 격리된 번외 묶음 `/http`의 뼈대와 1편 "URL 한 바퀴"(시뮬레이터 2개)를 배포한다.

**Architecture:** `concepts`와 같은 격리 Velite 컬렉션 `httpLessons`, 정적 인덱스와 리더. 리더는 수업 레슨의 공통 장치(`PageBookmark`, `StageChips compact`, `ReadingAssistant`, `lessonFigureComponents`)에 HTTP 전용 시뮬레이터 맵을 더한다.

**Tech Stack:** Next.js 16 App Router, Velite, Tailwind v4, React 19 클라이언트 컴포넌트.

**Spec:** `docs/superpowers/specs/2026-12-02-http-concepts-design.md`

## Global Constraints

- 교육기관명 금지, 가운데점, 긴 하이픈, 상자 그리기 글리프, 이모지 금지.
- 시뮬레이터 글자는 실제 HTTP/1.1 메시지 모양(시작줄, 헤더, 빈 줄, 본문).
- 실측 숫자는 이 맥의 `curl 8.7.1` 실행 결과만(아래 Task 3 표).
- 터치 칸 44px 이상, 1024x1366과 375px에서 가로 넘침 0.

## Review Focus

- URL 분해기에 이상한 주소(스킴 없음, 빈 칸, 한글)를 쳤을 때: 깨지지 않고 "주소로 읽을 수 없어요" 안내. `new URL` 예외를 잡는다(Task 3).
- 한글 경로와 쿼리: 요청줄에는 퍼센트 인코딩된 글자가 나가야 한다(`URL.pathname`/`search`가 이미 인코딩, Task 3).
- `#` 뒤 조각: 서버로 가지 않음을 요청줄에서 빼고 표시(Task 3).
- 재생기 마지막 단계에서 "다음"이 비활성, 처음으로 되돌리기 가능(Task 3).
- 오프라인 접두어 두 목록 불일치: `check-offline-logic.mjs` 통과(Task 2).

---

### Task 1: 컬렉션과 헬퍼

**Files:** Modify `velite.config.ts`(concepts 블록 뒤), Create `src/content/http-lesson-helpers.ts`
**Produces:** `getOrderedHttpLessons(): HttpLesson[]`, `getHttpLessonBySlug(slug)`, `getAdjacentHttpLessons(slug): {prev, next}`; 항목 필드 `title, order, summary, slug, code, permalink(/http/<slug>), readingMinutes`.
- [ ] `npx velite build` 통과.

### Task 2: 라우트, 메뉴, 오프라인, 책갈피

**Files:** Create `src/app/http/page.tsx`, `src/app/http/[slug]/page.tsx`, `src/components/http/http-components.ts`; Modify `src/components/site-nav.tsx`(AI 뜯어보기 아래 `{ label: "HTTP 뜯어보기", href: "/http", icon: "http" }`), `src/components/illustrations/custom-icon.tsx`(`http` 아이콘), `public/sw.js`와 `src/lib/offline/offline-logic.ts`(`/http`, `/http/`), `src/app/offline-manifest.json/route.ts`(묶음), `src/lib/bookmark-pages.ts`(`http` 접두어).
- [ ] `node scripts/check-offline-logic.mjs` 통과, `npx next typegen && npx tsc --noEmit -p .` 통과.

### Task 3: 1편 본문과 시뮬레이터

**Files:** Create `src/content/http-lessons/url-round-trip.mdx`, `src/components/http/url-anatomy.tsx`(`UrlAnatomy`), `src/components/http/round-trip-player.tsx`(`RoundTripPlayer`).
실측(example.com, 2026-12-02): 첫 접속 DNS 3ms, TCP 38ms, TLS 49ms, 첫 바이트 47ms, 합계 137ms(DNS 캐시 없을 때 10ms). 같은 연결 재사용 두 번째 요청 51ms. HTTP/1.1 요청과 응답 헤더는 `curl -sv --http1.1` 출력 그대로.
- [ ] 검사 5종 통과, 1024x1366과 375px에서 넘침 0, 시뮬레이터 조작 확인.
- [ ] 커밋, 푸시.
