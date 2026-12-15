---
name: class-lesson
description: 그날 수업 정리(사용자 TIL 저장소의 md 링크 또는 노션 링크)를 이 사이트의 수업 복습(/class)에 새 회차로 올린다. 사용자가 "오늘 학습한 내용", "수업 정리 반영", TIL이나 노션 링크를 주며 "사이트에 넣어 줘" 등을 말할 때 쓴다.
---

# 수업 회차 추가

> **묶음 작업(2026-12-03 사용자 지시):** 수업 하루치는 사이트 TIL(`til-post`), 노션 TIL, 사이트 수업 레슨(`class-lesson`)을 한 번에 끝낸다. 하나만 요청받아도 셋 다 진행한다. 노션 TIL은 "학습 문서" 데이터베이스에 `NN. English Title`(번호 = 회차 - 1)로 만들고(속성: 날짜, 선택 `TIL`), 본문은 사이트 TIL과 똑같은 글을 넣는다. 끝에 세 곳 주소를 함께 알린다.

수업 하나를 회차 폴더 하나로 올린다. 설계: `docs/superpowers/specs/2026-10-27-class-data-structure-design.md`.

```
src/content/class-lessons/NN-<주제 영문 kebab>/
  index.mdx    # 본문 + frontmatter
  review.yml   # 퀴즈, 명령어, 용어
```

폴더 이름이 곧 slug이고 주소는 `/class/NN-<주제>`다. NN은 회차 번호 두 자리(100회차부터 세 자리).

## 절대 규칙

- **원본 항목을 하나도 빠뜨리지 않는다.** 정리에 나온 개념, 명령, 주의점, 셀프 체크를 항목 단위로 본문과 대조한다(펼친 쪽이든 접힌 칸이나 CodeWalk 설명 안이든 어딘가에 있으면 된다). 수업 정리가 최우선 원본이다.
- **뜯어보기 방식(2026-12-15 사용자 결정 "지금 레슨 작성하는 방식을 완전히 바꾸자", 36회차 파일럿 확정).** 훑기 형태(2026-11-24)를 대신한다. 개념을 절마다 따로 설명하지 않고, 프로젝트를 0부터 만들고, 전체 흐름을 장면으로 보고, 수업 파일을 줄마다 뜯어본다. 파일끼리 어떻게 맞물려 한 화면이 되는지가 보여야 한다. 본보기는 36회차 `36-nextjs-app-router-blog/index.mdx`, 설계는 `docs/superpowers/specs/2026-12-15-class-lessons-walkthrough-design.md`. 1~35회차는 훑기 형태 그대로 둔다(다시 쓰지 않는다).
- **따라서 실습할 수 있게(2026-11-24 사용자 지시 "내가 따라서 실습할 수 있을 정도로 구성하도록 해").** 새 방식에서도 그대로다.
  - 실습 파일: 프로젝트 회차는 zip(`public/downloads/class-NN-<주제>.zip`, 수업 코드 폴더 + `-answers` 정답 폴더, `node_modules`와 `.venv` 제외), 파이썬과 데이터 회차는 노트북(`public/downloads/class-NN-<주제>.ipynb`). 1절 끝에 `> **실습 파일:**`(또는 `**실습 노트북:**`) `<a href download>` 인용 블록.
  - 노트북: `##` 제목을 레슨 절 번호와 같게, 수업 셀을 순서대로, 칸 위 마크다운에 **나와야 하는 것**(실제 출력 또는 그림 모양). 오류 재현은 주석 칸으로 두고 "`#`을 지워 보세요". 맨 아래 혼자 치기 5문제와 정답. 저장본의 출력은 비운다. 검증: scratchpad의 새 uv 프로젝트에서 정답을 채운 사본을 nbclient로 끝까지 실행해 "나와야 하는 것"과 대조(수업 자료 CSV처럼 없는 파일은 검증용 가짜를 scratchpad에만 만든다, 그 칸의 숫자는 수업 출력이라고 밝힌다).
  - 파일 칸(CodeWalk) 아래에 `> **따라 하기:** ○○를 열어요. ○○가 나오면 맞아요.` 한 줄. 마지막 절에서 혼자 치기로 잇는다.
  - 수업 코드의 빠진 줄(예: `legend()` 없음)은 실습 파일에서 채우고 레슨에 한 줄로 알린다.
  - 만들기와 준비 명령은 scratchpad의 빈 폴더에서 처음부터 실행해 확인한다(질문 문구, 생기는 파일, 출력, 포트 폴백까지 실제 값).
- **교육기관명 금지.** 원본 노트의 폴더, 저장소, 경로, 예시에 기관명이 있으면 `my-project`, `old-project`처럼 바꾼다. 항상 "AI Engineer 교육과정"으로 쓴다.
- 가운데점(·), 긴 하이픈(—), ─ 글리프, 이모지 금지. 한국어는 2~3문장마다 문단을 끊는다.
- **코드는 한 줄에 한 문장(2026-11-25 사용자 지시).** `;`로 여러 문장을 한 줄에 붙이지 않는다. 설명 주석은 코드 뒤에 길게 달지 말고 그 줄 위에 따로 쓴다(짧은 결과 주석 `# 2000` 정도만 뒤에 둔다). 인자가 많아 화면을 넘는 호출은 쉼표 뒤에서 줄을 바꾼다. 요약 블록에 서로 다른 일(글꼴 설정, 선 그래프, 박스플롯)을 몰아 넣지 말고 빈 줄과 위 주석으로 묶음을 나눈다. 검사: 코드 블록 줄 너비(한글 2칸) 72 이하.
- **명령 출력은 직접 실행해 본 값만 쓴다.** 세션 scratchpad에 임시 저장소를 만들어 돌린다. git 설정은 `GIT_CONFIG_GLOBAL=<scratchpad>/gitconfig`로 임시 파일을 써서 사용자의 실제 설정을 건드리지 않는다.
- 이미 쓴 퀴즈 문항 id는 바꾸지 않는다(오답 기록 키 `cl:<slug>:<id>`).
- **모든 회차는 맥(macOS, zsh) 기준으로 쓴다**(2026-11-21 사용자 지시, 1~19회차도 맥 기준으로 고쳐 둠). 설치는 `brew`, 가상환경은 `source .venv/bin/activate`, 파이썬 실행은 `uv run`(맥에는 `python` 명령이 없다), Docker 엔진은 Colima(`colima start`), 키는 `Cmd`/`Option`(터미널 단축키와 VS Code 셀 실행 `Ctrl + Enter`는 그대로 control), 대괄호 든 패키지는 `uv add "psycopg[binary]"`처럼 따옴표. `winget`, Git Bash, `MSYS_NO_PATHCONV`, `//tmp`, Docker Desktop, PowerShell 안내는 쓰지 않는다. 교안이 윈도우 기준이면 맥 명령으로 바꿔 쓰고, 교안과 달라진 점은 한 줄(또는 짧은 TwistBox)로만 알린다. 작업 환경이 맥이므로 명령과 출력은 이 맥의 zsh에서 직접 실행해 확인한다(경로 `/opt/homebrew` 같은 맥 전용 값도 직접 확인한 값을 쓴다). 컨테이너가 필요한 실습은 Colima로 돌린다. 맥 셋업 안내는 `/class/mac-setup`(src/content/guides/mac-setup.mdx).

## 절차

1. **원본 받기**
   - TIL 저장소 md: `https://github.com/dhchun1203/TIL/blob/main/...` 는 `raw.githubusercontent.com/dhchun1203/TIL/main/...`로 받는다.
   - 노션: notion-fetch로 읽는다.
   - 항목 목록을 작업 메모(scratchpad)로 먼저 뽑는다. 이 목록이 대조표다.
2. **회차와 모듈 정하기**
   - session: 지금 가장 큰 회차 + 1 (`ls src/content/class-lessons`).
   - module: `src/content/modules.ts`의 모듈 id 중 그날 수업이 실제로 속한 것(예: Git은 `1-2`, Python 기초는 `1-3`). 애매하면 그날 가장 큰 주제를 따른다.
   - topic: 짧은 주제 이름(`Git`, `Python`, `SQL`). 같은 주제는 앞 회차와 같은 글자로 쓴다(`grep -h "^topic:" src/content/class-lessons/*/index.mdx`).
   - preStudy: 개강 전에 읽은 정규 레슨 중 **내용이 실제로 같은 것만** slug로(`src/content/lessons/`를 grep해서 확인). 같은 모듈이라도 주제가 다르면 넣지 않는다(예: Git 수업에 생성형 AI 레슨). 없으면 `[]`.
3. **본문 `index.mdx`** (뜯어보기 방식, 본보기는 36회차 `36-nextjs-app-router-blog/index.mdx`)
   ```mdx
   ---
   title: "..."
   session: 37
   date: "YYYY-MM-DD"
   summary: "목록과 머리에 보일 두세 줄 요약"
   slug: "37-..."
   module: "2-3"
   topic: "Next.js"
   preStudy: []
   format: "walkthrough"
   ---
   ```
   - `format: "walkthrough"`를 꼭 넣는다(검사가 이 표시로 갈린다).
   - **뼈대(h2 여섯 개, 이 순서와 번호 그대로).** 번호는 1부터(목차 막대가 h2를 1부터 세서, 0부터 쓰면 막대 번호와 한 칸 어긋난다).
     ```
     도입 2~3문장: 오늘 만드는 것, "이 레슨은 이 순서로 따라가요"로 다섯 절 소개, 확인한 환경(버전), 끝에 퀴즈 5문항
     ## 1. 프로젝트 만들기
     ## 2. 전체 구조를 N장면으로
     ## 3. 파일을 하나씩 열어 봐요
     ## 4. 헷갈리는 점 N가지
     ## 5. 혼자 치기: ...
     ## 오늘 꼭 기억할 주의점
     ```
     h2 뒤의 글은 회차에 맞게 바꿔도 되지만 번호와 순서는 고정이다. 소제목은 `###`.
   - **회차 성격에 따라 이름만 바꾼다.** 어제 프로젝트를 이어 가는 날은 1절이 "어제 코드에서 이어 가기"(어제 끝난 폴더 구조와 오늘 새로 생기거나 바뀌는 파일만, 처음부터 만드는 명령은 "프로젝트가 없다면" 접힌 칸). 파이썬과 데이터 회차는 1절이 "환경 만들기"(uv 프로젝트, 노트북), 3절이 "셀을 하나씩 열어 봐요"(셀 단위 CodeWalk). SQL과 Docker 회차는 3절이 "명령을 하나씩"(명령 블록 단위). 뼈대와 부품은 같다.
   - **1절 프로젝트 만들기**: 준비물(버전 확인 명령과 이 맥의 실제 출력) → 만들기 명령(질문이 있으면 실제 문구와 각 답이 바꾸는 것을 접힌 칸에) → 만들어진 폴더(`text` 블록 트리, 수업에서 손대는 파일 표시) → 켜기(실제 출력, 첫 화면, 관련 명령 표) → `<BuildSteps>`로 빈 프로젝트(또는 어제 상태)에서 수업 코드까지 단계별로 → 실습 파일로 바로 시작하기 → `<details><summary>막히면</summary>`(`- 실제 오류 메시지: 할 일` 목록).
   - **2절 장면**: 회차 전용 장면 부품 하나(`<XxxScenes />`, 안에서 `SceneStepper` 사용). 주소나 입력을 넣은 순간부터 결과가 나오기까지를 장면 4~6개로. 아래에 한 문장 요약.
   - **3절 파일 하나씩**: 수업 파일마다 `### 파일 경로: 한 줄 역할` + `<CodeWalk>`. 코드는 실습 파일에 든 그대로 넣어 줄 번호가 편집기와 같게 한다(그래서 CodeWalk 안 코드는 줄 너비 72 규칙의 예외, 칸 안에서 옆으로 스크롤된다). 묶음 설명은 그 줄이 하는 일 + 앞 회차와의 연결 + 직접 잰 값. 공식 명칭(영문 용어)은 처음 나올 때 같이 쓴다. 긴 측정 결과는 그 파일 칸 아래 접힌 칸에.
   - **4절 헷갈리는 점**: 직접 재현한 함정만. 틀린 코드와 맞는 코드, 실제 오류 문구(`text` 블록), 실제 상태 코드나 숫자. 3~5개.
   - **5절 혼자 치기**: 5문제(그림 `Seq` 등) + `따라 하기`(정답 비교 명령) + 접힌 칸에 정답 코드와 실행해 확인한 결과.
   - `<details>`는 질문 목록, 막히면, 긴 측정, 정답처럼 꼭 필요한 곳에만. `<summary>`에는 무엇이 들었는지 쓴다("자세히 보기" 고정 아님). `<summary>` 다음과 `</details>` 앞의 빈 줄을 빼면 MDX가 코드 블록을 글자로 찍는다. 접힌 칸 안에 `## `를 쓰지 않는다(목차 막대, 책갈피가 h2 기준).
   - **공용 부품**(`src/components/lesson-figures/`, 사용법은 각 파일 머리 주석):
     - `<CodeWalk file="app/page.tsx" notes={[{ from: 1, to: 2, text: "..." }]}>` + 빈 줄 + 펜스 코드 블록 하나 + 빈 줄 + `</CodeWalk>`. 줄 번호는 1부터, 묶음끼리 겹치지 않게, `text`의 백틱은 인라인 코드로 보인다. 글에 큰따옴표가 들면 `\"`로.
     - `<BuildSteps start={{ tree: [...], urls: [...] }} steps={[{ file, tree, urls, caption }]} />`. `tree`는 경로 문자열 목록, `urls`는 `"/posts  게시글 목록"`처럼 주소와 설명을 공백 두 칸으로 나눈다. `start`는 빈 프로젝트나 어제 끝난 상태.
     - `SceneStepper`는 TSX에서만 쓴다(`scenes: { title, captions, render(step) }[]`). 회차 장면은 `nextjs-blog-scenes.tsx`를 본보기로 새로 만들어 `lesson-figure-components.ts`에 등록한다.
   - 그림 부품(`src/components/lesson-figures/figures.tsx`): Layers, Boxes, Trail, Blueprint, GateFlow, DictView, Relay, Seq, SharedRef, Inherit, FanOut. 고칠 거리는 `<Note title="...">`로 모은다. 그 밖에 `<TwistBox title="...">`, `<PredictPrompt />`.
   - 직접 눌러 보는 것이 도움이 되면 레슨 전용 시뮬레이터 하나를 `src/components/lesson-figures/`에 만들고 `lesson-figure-components.ts`에 등록한다(본보기 `cart-simulator.tsx`, 출력은 실제 출력 글자 그대로).
   - 그림과 시뮬레이터는 Fable 세션에 맡기고, 브리프에 "끝 기준: `scripts/check-figure-fit.mjs` 네 폭 모두 통과 + 폭별 스크린샷 눈 검수"를 반드시 넣는다. 그림 안 코드는 짧게 쓴다(상자 한 칸에 긴 코드 한 줄을 넣으면 태블릿에서도 넘친다).
   - 명령어 목록, 옵션 같은 참조용 내용은 표로 두고, 개념 설명용 표는 그림으로 바꾼다.
   - 어제 배운 것과 이어지는 곳은 "어제 배운 X가 여기서 쓰여요"처럼 한 줄로 잇는다.
4. **복습 데이터 `review.yml`** (앞 회차 파일을 본보기로)
   - 복습 체크리스트는 두지 않는다(2026-11-02 폐지). 회차 완료는 퀴즈를 다 풀었는지로 정해지므로, 원본의 복습 체크 항목은 퀴즈 문항으로 녹인다.
   - `quiz`: 딱 5문항(2026-11-24 사용자 결정, 10문항에서 줄임). 그날 절 요점을 고르게 묻는 것으로. 코드나 명령의 결과, 동작을 묻는 문항은 질문에 코드를 섞어 쓰지 말고 반드시 `code`에 실제 코드를 보여 준다("구구단 코드에서"처럼 본문을 기억해야 풀 수 있는 문제 금지). 파이썬 코드의 정답은 직접 실행해 확인한다. 문항마다 `id`(영문 소문자, 숫자, - 로 내용을 나타내게, 숫자만은 금지), `q`, 필요하면 `code`(블록은 `|-`), 보기 4개, `answer`(0부터), `explain`(정답 이유와 헷갈리는 보기 설명). 정답 위치는 화면에서 섞이니 신경 쓰지 않아도 된다.
   - `commands`: 그날 나온 명령어, 단축키, 편집기 키를 빠짐없이. `cmd`, `desc`(무엇을 하는지 한 줄), `group`(`Git`, `터미널`, `단축키`, `vim`처럼 명령어 모음의 묶음 이름. 앞 회차와 같은 글자로).
   - `terms`: 그날 새로 나온 핵심 용어 5~10개. `word`(한글 (English) 꼴 권장), `definition`(한두 문장).
5. **검사** (하나라도 실패하면 고친다)
   - `npx velite build`: 회차 짝, 퀴즈 id 규칙과 중복, 정답 범위, 모듈 id를 검사해 실패시킨다. 출력에 오류가 없어야 통과.
   - `npx next typegen && npx tsc --noEmit -p .`
   - `node scripts/check-class.mjs`
   - `node scripts/check-class-walkthrough.mjs <slug>`: h2 번호와 순서, 접힌 칸 안 h2, CodeWalk 줄 번호 범위와 겹침을 본다. 문제 0이어야 통과.
   - `node scripts/check-brand.mjs 2>&1 | grep -i "class-lessons"` 가 아무것도 출력하지 않아야 한다.
   - `node scripts/check-font-glyph-coverage.mjs 2>&1 | tail -4`: 새 한글 누락이 나오면 `node scripts/subset-font.mjs`.
   - 대조표의 항목이 본문에 모두 있는지 마지막으로 한 번 더 본다.
6. **화면 확인과 배포**
   - dev 서버가 켜져 있으면 끄고 `npx next build`, 끝나면 dev를 다시 켠다(켜 둔 채 빌드하면 .velite가 비워져 dev가 깨진다).
   - **그림 기기별 검수(2026-12-07 사용자 지시, 빠뜨리면 안 됨).** dev 서버를 켠 채 `node --env-file=.env.local scripts/check-figure-fit.mjs --shots <scratchpad>/figfit /class/<slug>`를 돌린다. 데스크톱 1440, 태블릿 1024와 768, 휴대폰 375 네 폭에서 접힌 칸을 다 펼치고, 모든 그림(`[data-figure]`)과 그 안 요소의 넘침(글자가 상자 밖으로, 그림이 틀 안에서 가로 스크롤)을 잡는다. "모두 통과"가 나와야 하고, 숫자가 통과해도 `--shots`로 저장된 그림 PNG를 폭마다 전부 열어 겹침, 잘림, 어색한 줄바꿈, 너무 작은 글자를 눈으로 본다. 페이지 전체 넘침만 재는 검사는 그림 안 넘침을 못 잡는다(그림 틀이 자기 안에서 스크롤되기 때문, 31회차에서 이렇게 놓쳤다).
   - 내장 브라우저로 `/class/<slug>`, `/class`, `/class/commands`를 태블릿(1024x1366)과 휴대폰(375x812)으로 열어 스크린샷으로 본다. 가로 넘침이 없는지 잰다.
   - 커밋 메시지 `feat(class): N회차 <주제> 레슨`, push, Vercel 배포가 READY인지 확인한다.
   - 내장 브라우저에서 CodeWalk 줄 하나를 눌러 설명이 열리는지, 장면 재생과 BuildSteps 다음이 도는지, 목차 막대 번호가 h2 번호와 같은지 본다.
   - 사용자에게 무엇을 담았는지(절 목록, 파일 칸 수, 퀴즈 수, 명령어 수)와 주소를 알린다. 아이패드에서 새로고침해 보라고 한다.
