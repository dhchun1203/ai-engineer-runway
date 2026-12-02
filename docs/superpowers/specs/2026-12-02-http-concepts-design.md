# 번외 "HTTP 뜯어보기" 설계

2026-12-02. 사용자 승인 범위(6편, `/concepts` 옆 새 번외 묶음)를 바탕으로 쓴 설계다.

## 왜, 누구를 위해

26회차 HTML, 27회차 CSS, 28회차 JavaScript를 배웠고 곧 `fetch`와 API 수업이 온다. 'HTTP 완벽 가이드'를 통째로 읽는 대신, 지금 수업에 필요한 HTTP만 우리 레슨 방식(주장형 제목, 짧은 글 + 그림 한 장, 실제 숫자, 직접 눌러 보는 시뮬레이터)으로 새로 쓴다. 책 문장은 옮기지 않고, 책에 없는 `fetch`, CORS, HTTP/2 이후 변화도 필요한 만큼 넣는다.

- 목표: 6편을 읽고 나면 크롬 Network 탭과 `curl -i` 출력을 보고 "무슨 일이 일어났는지" 말할 수 있다.
- 비목표: 프로토콜 사양 전체, 프록시, 게이트웨이, 웹 로봇, 인증서 발급 실무.
- 실패 조건: 진도, 일정, 복습 숫자가 바뀐다. 시뮬레이터 글자가 실제 HTTP 메시지 모양과 다르다. 아이패드나 휴대폰에서 가로로 넘친다.

## 방식 비교

| 방식 | 장점 | 단점 |
|---|---|---|
| **A. 새 격리 컬렉션 `httpLessons` + `/http` (채택)** | 진도와 구조적으로 격리, AI 뜯어보기와 같은 모양, 메뉴에 따로 보임 | 리더, 메뉴, 오프라인, 책갈피 키를 한 번씩 이어야 함 |
| B. 기존 `concepts` 컬렉션에 6편 추가 | 코드 추가가 거의 없음 | "AI 뜯어보기"에 HTTP가 섞임, 사용자가 원한 "옆에 새 묶음"이 아님 |
| C. 수업 복습(`/class`) 안내 문서로 | 수업 흐름 바로 옆 | 회차가 아니라 섞이면 헷갈리고, 퀴즈/완료 집계가 붙음 |

사용자가 "옆에 새 묶음"을 정했으므로 A.

## 구조

- **컬렉션**: `velite.config.ts`에 `httpLessons`(name `HttpLesson`, `src/content/http-lessons/**/*.mdx`). 필드: `title`, `order`, `summary`, `slug`, `code`, 변환으로 `permalink: /http/<slug>`, `readingMinutes`. `concepts`처럼 6단 게이트, 용어표, 자가진단을 타지 않는다. 진도, 일정, 복습은 `lessons`만 읽으므로 자동으로 격리.
- **헬퍼**: `src/content/http-lesson-helpers.ts`(`getOrderedHttpLessons`, `getHttpLessonBySlug`, `getAdjacentHttpLessons`).
- **인덱스 `/http`**: `/concepts`와 같은 정적 페이지. 머리글 칩 "번외 커리큘럼", 제목 "HTTP 뜯어보기", 번호 붙은 카드 6장.
- **리더 `/http/[slug]`**: 정적 생성. `/concepts` 리더의 머리글과 이전/다음에, 수업 리더가 쓰는 공통 장치를 더한다.
  - 페이지당 책갈피 하나: `PageBookmark pageKey="http:<slug>"`. `src/lib/bookmark-pages.ts`에 `http` 접두어를 더한다(`/bookmarks` 목록은 정규 레슨만 보여 주는 기존 방침 그대로).
  - 목차 막대: `StageChips compact`.
  - 독서 도우미: `ReadingAssistant`.
  - 본문 부품: 수업 레슨 그림 부품(`lessonFigureComponents`: `Figure`, `Hint`, `Seq`, `Note` 등) + HTTP 전용 시뮬레이터 맵(`src/components/http/`).
- **메뉴**: 더보기 > 학습 도구, "AI 뜯어보기" 바로 아래 "HTTP 뜯어보기"(`/http`). 사이트 전용 아이콘에 `http` 하나 추가(이모지 금지).
- **오프라인**: `public/sw.js`와 `src/lib/offline/offline-logic.ts`의 `CONTENT_EXACT`에 `/http`, `CONTENT_PREFIXES`에 `/http/`(둘이 같게, `check-offline-logic.mjs`로 확인). `offline-manifest.json`에 "HTTP 뜯어보기" 묶음.

## 편별 핵심 주장과 시뮬레이터

예시 출력(`curl` 응답 헤더, 걸린 시간 등)은 이 맥에서 직접 실행한 값만 쓴다. 시뮬레이터가 보여 주는 요청과 응답 글자는 실제 HTTP/1.1 메시지 모양 그대로(시작줄, 헤더, 빈 줄, 본문).

| # | slug(안) | 핵심 주장(절 제목 후보) | 시뮬레이터 |
|---|---|---|---|
| 1 | `url-round-trip` | 주소창의 한 줄은 네 번의 왕복이다: 주소 풀기, DNS, 연결(TCP, TLS), 요청과 응답 | **URL 분해기**(주소를 고르거나 치면 scheme, host, port, path, query로 갈라지고 기본 포트가 채워짐) + **한 바퀴 재생기**(단계를 눌러 넘기면 브라우저와 서버 사이에 오가는 것이 차례로 보이고, 단계마다 `curl -w`로 잰 실제 ms가 막대로 쌓임) |
| 2 | `request-response` | 요청은 편지 봉투다: 첫 줄, 헤더, 빈 줄, 본문 | **요청 조립기**: 26회차 회원가입 폼 같은 입력칸과 GET/POST 스위치. GET이면 값이 주소 `?` 뒤로, POST면 본문으로 옮겨 가는 것이 원문 메시지로 바로 보임 |
| 3 | `status-codes` | 첫 자리만 봐도 누구 잘못인지 안다(2 성공, 3 다른 데로, 4 내 잘못, 5 서버 잘못) | **상황 고르기**: 상황 카드(없는 주소, 로그인 안 함, 권한 없음, 입력 형식 틀림 등)를 누르면 응답 첫 줄과 크롬 Network 탭에 보이는 모양이 나옴. 10개 후보: 200, 201, 204, 301, 304, 400, 401, 403, 404, 422, 500 중 10개(FastAPI 수업에서 실제로 본 422 포함) |
| 4 | `content-type-json-fetch` | `Content-Type`은 상자에 붙인 품목 라벨이다, `fetch`는 응답을 두 번 연다 | **fetch 단계 재생기**: `fetch` 코드 줄을 한 줄씩 진행하면 오가는 메시지, `response.status`, `response.ok`, `await response.json()` 결과가 차례로 보임. 라벨을 빼거나 틀리게 보내는 스위치, 404여도 `fetch`가 에러를 던지지 않는 경우 포함 |
| 5 | `cookies-sessions-tokens` | 서버는 기억력이 없다, 그래서 손목 띠(쿠키)를 채운다 | **로그인 재생기**: 로그인하면 `Set-Cookie`가 오고 다음 요청마다 `Cookie`가 자동으로 붙는 것이 보임. 세션 방식(서버 쪽 표)과 토큰 방식(`Authorization: Bearer`, JWT 세 조각 펼쳐 보기)을 탭으로 비교, 쿠키 지우기 누르면 401 |
| 6 | `cache-https-cors` | 같은 걸 두 번 안 받는 법, 엿듣지 못하게 하는 법, 남의 집 물건은 허락받고 | 세 칸: **캐시 시계**(`max-age` 동안은 요청 없음, 지나면 `ETag`로 물어서 304), **HTTPS 엿보기**(같은 요청을 평문과 암호문으로 토글), **CORS 판정기**(내 페이지 주소와 API 주소, 서버의 `Access-Control-Allow-Origin`을 바꾸면 브라우저가 막는지, 사전 요청 `OPTIONS`가 가는지 보임). HTTP/1.1, 2, 3 차이는 그림 한 장 |

## 정규 레슨과 잇기

억지로 잇지 않는다. 실제로 같은 내용일 때만:
- 1편: `2-2-browser-and-ui`(주소 입력 뒤 렌더 흐름)와 같은 흐름이라 "화면 그리기 쪽은 여기" 링크 하나.
- 2편: 26회차 수업(`/class/26-html-tags-forms-semantic`)의 폼 GET/POST.
- 3편: `2-5-express-rest-api`의 상태 코드 부분은 실제 겹치는지 대조 후 결정.

## 문체와 규칙

해요체, 2~3문장마다 문단, 주장형 절 제목, 코드와 헤더 이름은 제목에서도 백틱, 코드는 한 줄에 한 문장(설명 주석은 위 줄). 맥 기준(`curl`, 크롬 `Cmd + Option + I`의 Network 탭). 교육기관명, 가운데점, 긴 하이픈, 상자 그리기 글리프, 이모지 금지.

## 진행

1. 이 문서 승인.
2. 파일럿: 1편과 뼈대(컬렉션, `/http` 인덱스와 리더, 메뉴, 오프라인, 책갈피) → 검사(`velite build`, 타입, 브랜드, 글꼴 글리프, 오프라인 로직) → 아이패드(1024x1366)와 휴대폰(375px) 넘침 0 확인 → master 푸시. 사용자가 아이패드로 확인.
3. 승인 후 나머지 5편, 같은 검사와 화면 확인 후 푸시.

## 빌더에게 맡기는 것

시뮬레이터 세부 배치와 색, 편별 절 수, 상태 코드 10개의 최종 선택(위 후보 안에서), 1편 실측에 쓸 주소.
