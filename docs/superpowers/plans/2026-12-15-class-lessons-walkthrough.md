# 수업 레슨 새 방식(뜯어보기) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 수업 레슨을 "만들기 → 장면 → 파일 하나씩 → 헷갈리는 점 → 혼자 치기" 뼈대로 바꾸고, 그 부품을 사이트에 만들고, 36회차를 파일럿으로 다시 쓴다.

**Architecture:** 공용 클라이언트 부품 세 개(`CodeWalk`, `SceneStepper`, `BuildSteps`)를 `src/components/lesson-figures/`에 두고 `lessonFigureComponents`에 등록한다. 회차 전용 장면은 `SceneStepper`를 쓰는 TSX 부품 하나로 만든다. 코드 하이라이트는 지금처럼 빌드 때 rehype-pretty-code가 하고, `CodeWalk`는 그 결과의 `[data-line]` 줄에 설명을 붙인다.

**Tech Stack:** Next.js 16 App Router, Velite MDX, Tailwind v4, rehype-pretty-code(Shiki)

**Spec:** `docs/superpowers/specs/2026-12-15-class-lessons-walkthrough-design.md`

## Global Constraints

- 교육기관명 금지, 항상 "AI Engineer 교육과정". 가운데점(·), 긴 하이픈(—), ─ 글리프, 이모지 금지(아이콘은 lucide).
- 누르는 것은 44px 이상. 아이패드 1024x1366, 768x1024, 데스크톱 1440x900, 휴대폰 375x812에서 넘침 없음(`check-figure-fit.mjs`).
- 라이트와 다크(따뜻한 먹색 지면, 크림 잉크) 모두 읽힌다. 기존 토큰을 쓴다.
- 명령 출력, 주소, 오류 문구, 상태 코드는 직접 실행해 본 값만.
- 코드는 한 줄에 한 문장, `;` 금지, 줄 너비 72 이하(한글 2칸).
- 새 방식 회차의 h2는 순서대로 `1.`, `2.`, `3.`, `4.`, `5.`로 시작하는 다섯 개 + `오늘 꼭 기억할 주의점`.
- 접힌 칸(`<details>`) 안에 `## ` 금지.

## Review Focus

1. `CodeWalk`의 묶음 줄 번호가 코드 줄 수를 넘음: 조용히 무시하지 말고 검사에서 실패해야 한다 → Task 3 검사.
2. 움직임 줄이기 설정 기기: 재생이 단계는 넘기되 전환 애니메이션은 없어야 한다 → Task 1 확인 단계.
3. 375px에서 긴 코드 줄: `<pre>` 안에서만 옆으로 스크롤되고 설명 글은 줄바꿈된다 → Task 4 fit 검사.
4. 36회차 h2가 바뀌어 예전 책갈피 위치: 제목 폴백으로 엉뚱한 곳에 가지 않는지 → Task 4 확인 단계.
5. 다크 모드에서 강조된 줄과 펼친 설명의 대비 → Task 4 스크린샷.

---

### Task 1: 공용 부품 세 개 (Fable 5.2 세션)

**Files:**
- Create: `src/components/lesson-figures/code-walk.tsx`, `scene-stepper.tsx`, `build-steps.tsx`
- Modify: `src/components/lesson-figures/lesson-figure-components.ts` (등록)

**Interfaces:**
- Produces (MDX에서 부름):
  - `<CodeWalk file="app/layout.tsx" notes={[{ from: 1, to: 2, text: "..." }]}>` + 자식으로 펜스 코드 블록 하나. 줄 번호는 1부터, 자식 코드의 `[data-line]` 순서. `text`의 백틱은 인라인 코드로 보인다. 묶음 첫 줄 앞 표시, 누르면 그 묶음 바로 아래 설명, "모두 펼치기/접기" 버튼, Enter/Space로 열기. 복사 버튼은 지금 코드 블록 그대로.
  - `<BuildSteps start={{ tree: string[], urls: string[] }}? steps={[{ file: string, tree: string[], urls: string[], caption: string }]} />`. `tree`는 경로 문자열 목록(`"app/page.tsx"`), 그 단계의 `file`을 강조. 이전/다음.
- Produces (TSX에서 부름): `SceneStepper({ scenes }: { scenes: { title: string; captions: string[]; render: (step: number) => ReactNode }[] })`. 탭, 이전, 재생/멈춤, 다음, 단계 점, 캡션(aria-live polite). 재생은 한 단계씩 자동 진행, `prefers-reduced-motion`이면 전환 애니메이션 끔.
- 모양과 동작의 본보기: `/private/tmp/claude-501/s/864918694249/scratchpad/nextjs-blog/index.html` (2절 파일 칸, 1절 장면, 0절 단계).

- [ ] Step 1: 세 부품을 만들고 등록한다.
- [ ] Step 2: `npx next typegen && npx tsc --noEmit -p .` 오류 0.
- [ ] Step 3: 커밋 `feat(class): 뜯어보기 레슨 공용 부품(CodeWalk, SceneStepper, BuildSteps)` (push하지 않음).

### Task 2: 36회차 장면 그림 (Fable 5.2 세션)

**Files:**
- Create: `src/components/lesson-figures/nextjs-blog-scenes.tsx` (`export function NextjsBlogScenes()`), 등록

**Interfaces:**
- Consumes: `SceneStepper` (Task 1)
- Produces: MDX `<NextjsBlogScenes />`. 장면은 아티팩트 1절의 여섯 개(주소 찾기, layout으로 감싸기, 서버에서 데이터, loading, 동적 경로, 버튼만 브라우저로)를 옮긴다. 기존 `RouteMap`, `ServerClientSplit`를 흡수할지는 빌더 판단.

- [ ] Step 1: 만들고 등록, tsc 오류 0.
- [ ] Step 2: 커밋 `feat(class): 36회차 Next.js 장면 그림` (push하지 않음).

### Task 3: 스키마 표시와 검사 (이 세션)

**Files:**
- Modify: `velite.config.ts` classLessons 스키마에 `format: s.enum(["skim", "walkthrough"]).default("skim")`
- Modify: `scripts/check-class-skim.mjs` frontmatter `format: "walkthrough"`인 회차는 건너뜀
- Create: `scripts/check-class-walkthrough.mjs`: `format: "walkthrough"` 회차마다 (a) h2 순서가 Global Constraints대로, (b) `<details>` 안 `## ` 없음, (c) 각 `<CodeWalk>`의 모든 `to`가 자식 코드 블록 줄 수 이하이고 `from <= to`, (d) 묶음끼리 겹치지 않음. 위반 시 exit 1.

- [ ] Step 1: 일부러 틀린 임시 회차(`to`가 줄 수 초과, h2 순서 틀림)를 scratchpad 복사본에 두고 검사가 exit 1인지 본다(검사 스크립트가 경로 인자를 받게 한다).
- [ ] Step 2: 바른 36회차로 exit 0, `node scripts/check-class-skim.mjs`가 36회차를 건너뛰고 나머지 통과.

### Task 4: 36회차 다시 쓰기, 확인, 배포 (이 세션)

**Files:**
- Modify: `src/content/class-lessons/36-nextjs-app-router-blog/index.mdx` (`format: "walkthrough"`, 새 뼈대)
- 그대로: `review.yml`(퀴즈 id 유지), 실습 zip

- [ ] Step 1: 대조표: 수업 저장소 커밋 55190f2 파일 목록 + 지금 레슨의 모든 코드 블록, 막히면 항목, 혼자 치기 정답, 주의점을 scratchpad에 뽑는다.
- [ ] Step 2: 새 뼈대로 쓴다. 0절은 실측값(node v26.14.0, npm 11.21.3, 첫 질문 "recommended defaults", 질문 문구, `AGENTS.md`는 create-next-app이 만듦, `--yes`는 `agentFeedback` 없음, 포트 폴백), `BuildSteps`. 1절 `<NextjsBlogScenes />`. 2절 파일마다 `CodeWalk`. 3절 실측 함정(`/posts/999`가 200, `await` 빼면 TS2339, 문자열 id면 TS2345, 서버 컴포넌트 onClick 오류, `"use client"` 위치, `notFound()`+`loading.tsx`면 200). 4절 혼자 치기 그대로.
- [ ] Step 3: 대조표 항목이 모두 본문에 있는지 확인.
- [ ] Step 4: `npx velite build`, tsc, `check-class.mjs`, `check-class-walkthrough.mjs`, `check-brand.mjs | grep class-lessons`(출력 없음), `check-font-glyph-coverage.mjs`(누락 시 `subset-font.mjs`).
- [ ] Step 5: dev 끄고 `npx next build`, dev 다시 켬. `check-figure-fit.mjs --shots`로 `/class/36-nextjs-app-router-blog` 네 폭, 스크린샷을 눈으로 본다(라이트, 다크). 내장 브라우저로 줄 누르기, 장면 재생, 단계 넘기기, 책갈피 동작 확인.
- [ ] Step 6: 커밋 `feat(class): 36회차를 뜯어보기 방식으로 다시 쓰기`(설계, 계획 문서 포함), push, 배포 상태 success 확인.
- [ ] Step 7: 사용자에게 아이패드 확인 요청. 승인 대기.

### Task 5: 레슨 작성 규칙 고치기 (승인 뒤, 이 세션)

**Files:**
- Modify: `.claude/skills/class-lesson/SKILL.md`: 훑기 규칙을 새 뼈대, 부품 사용법, 회차 성격별 0절/2절 이름(이어 가기, 환경 만들기, 셀 하나씩, 명령 하나씩), 새 검사 명령으로 바꾼다. 회차 전용 장면은 Fable 세션에 맡긴다고 적는다.
- Memory: 새 방식 메모 추가, 훑기 관련 메모 갱신.

- [ ] Step 1: 고치고 커밋(사이트 변경 없음이라 push는 다음 레슨과 함께).
