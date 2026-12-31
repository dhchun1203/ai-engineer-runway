"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { OnAirLamp } from "@/components/offline/on-air-lamp";
import { fetchAuthJson } from "@/lib/offline/auth";
import { CustomIcon, type CustomIconName } from "@/components/illustrations/custom-icon";

// 내비 구조는 D-09가 고정한 4항목 골격을 계승·확장한 것이다. Phase 3가 "오늘의
// 학습"("/")과 "커리큘럼"("/curriculum")을 켰고, 리서치 2단에서 도구 라우트가
// 여럿 늘며(용어집·복습·노트·질문함·일정표·소개) 평면 8항목이 좁은 폭에서 두
// 줄로 접혔다. 이번(quick 260902-iig) 재정리는 8개 평면 항목을 대메뉴 4개 +
// 소메뉴 2단으로 묶는다:
//   1. 오늘의 학습 (/)        — 단독 링크
//   2. 커리큘럼 (/curriculum) — 단독 링크
//   3. 학습 도구 ▾            — 소메뉴: 복습·용어집·노트·북마크·질문함
//   4. 일정·정보 ▾            — 소메뉴: 일정표·PDF 내보내기·소개
// /print(PDF 내보내기)는 지금까지 커리큘럼 페이지 안 버튼으로만 닿던 숨은
// 진입점 — 이번에 "일정·정보" 소메뉴로 승격한다(라우트 자체는 이미 존재).
//
// href === null 은 이제 "드롭다운 부모"(자체 링크 없음, children 보유)를
// 뜻한다 — 예전의 "준비 중 비활성 배지"가 아니다. 렌더 분기는 children 유무로
// 먼저 가른다: children 있으면 드롭다운(데스크톱)·아코디언(모바일), 없으면
// 단독 링크, href·children 둘 다 없는 잔여 케이스만 방어적으로 비활성 배지.
type NavItem = {
  label: string;
  href: string | null;
  children?: readonly NavItem[];
  // 드롭다운 children 안의 구역 소제목(비링크). true면 렌더러가 링크 대신 muted
  // 소제목으로 그린다 — "더보기"처럼 항목이 많은 메뉴를 그룹으로 나눠 잡동사니 느낌을 없앤다.
  heading?: boolean;
  // 사이트 전용 아이콘(src/components/illustrations/custom-icon.tsx). 드롭다운 소메뉴와
  // 1024px 미만 햄버거 패널의 링크 앞에만 그린다. 데스크톱 최상위 행은 글자만 둔다(2026-10-23).
  icon?: CustomIconName;
};

const NAV_ITEMS: readonly NavItem[] = [
  // "오늘의 학습(/)"은 네비에서 뺀다(2026-09-12) — 로고(brand-link)가 이미 홈("/")=
  // 오늘의 학습으로 가므로 중복이다. 최상위는 여섯 개까지다(1024px 한 줄 폭). 일곱 개가 되면
  // 로고 위로 겹치니, 새 항목을 올릴 때는 하나를 더보기로 내린다.
  // 2026-10-31: 베이스캠프(개강 전 선행 과제)는 더보기로 내리고, 번외 실습 "파이썬 손풀기"
  // (/practice, 가계부 CLI를 직접 키우는 실습, 진도와 격리)를 최상위에 둔다(사용자 결정).
  { label: "수업 복습", href: "/class", icon: "class" },
  { label: "파이썬 손풀기", href: "/practice", icon: "practice" },
  // 직접 만든 프로젝트 기록(/projects, 2026-12-30).
  { label: "프로젝트", href: "/projects", icon: "projects" },
  // 취업 목표 트랙 "채널톡 AI Engineer 로드맵"(/roadmap) — 정규 커리큘럼과 별개의
  // 별도 커리큘럼. 단독 링크로 두어 한 번에 닿게 한다.
  { label: "채널톡 로드맵", href: "/roadmap", icon: "roadmap" },
  { label: "TIL", href: "/til", icon: "til" },
  // 네비 정리(2026-09-12): 최상위가 많아 두 줄로 접히던 것을, "학습 도구"와 "일정·정보"
  // 두 드롭다운을 "더보기" 하나로 합쳐 최상위 개수를 줄인다(오늘의 학습·베이스캠프·
  // 커리큘럼·채널톡 로드맵·TIL·더보기▾). 채널톡 로드맵·TIL은 사용자 우선순위라 최상위 유지.
  {
    label: "더보기",
    href: null,
    children: [
      // 구역 소제목(heading)마다 데스크톱 드롭다운에서 한 칸이 된다. 2026-12-31에 "읽을거리,
      // 학습 도구, 사이트" 세 칸으로 다시 나눴다. 소유자의 "슬랙"은 맨 끝(사이트 칸)에 붙는다.
      { label: "읽을거리", href: null, heading: true },
      // 커리큘럼(개강 전 사전학습). 프로젝트가 최상위에 들어오며 한 줄에 일곱 개가 되어
      // 1024px에서 로고를 덮었다. 베이스캠프와 같은 이유(개강 뒤)로 여기로 내렸다.
      { label: "커리큘럼", href: "/curriculum", icon: "curriculum" },
      // 베이스캠프(개강 전 선행 과제). 개강 뒤라 최상위에서 내렸다(2026-10-31).
      { label: "베이스캠프", href: "/basecamp", icon: "basecamp" },
      // 번외 "AI 뜯어보기"(/concepts) — 정규 커리큘럼과 별개의 개념 이해 편.
      // isActiveHref가 startsWith라 /concepts/[slug] 리더에서도 활성으로 표시된다.
      { label: "AI 뜯어보기", href: "/concepts", icon: "concepts" },
      // 번외 "HTTP 뜯어보기"(/http, 2026-12-02) — fetch와 API 수업 전에 읽는 HTTP 압축 편.
      { label: "HTTP 뜯어보기", href: "/http", icon: "http" },
      // 아티클(/articles) — 현업 기사를 우리 말로 푼 요약 모음(격리 컬렉션).
      { label: "아티클", href: "/articles", icon: "articles" },
      { label: "학습 도구", href: null, heading: true },
      { label: "복습", href: "/review", icon: "review" },
      { label: "용어집", href: "/glossary", icon: "glossary" },
      { label: "노트", href: "/notes", icon: "notes" },
      { label: "북마크", href: "/bookmarks", icon: "bookmarks" },
      { label: "질문함", href: "/inbox", icon: "inbox" },
      { label: "사이트", href: null, heading: true },
      { label: "PDF 내보내기", href: "/print", icon: "print" },
      // 오프라인 저장(/offline): 전체 받기와 저장본 관리, 오프라인이면 목차 화면.
      { label: "오프라인 저장", href: "/offline", icon: "offline" },
      { label: "소개", href: "/about", icon: "about" },
    ],
  },
];

// 계정 항목은 로그인 상태에 따라 라벨이 달라지므로(비로그인 "로그인" / 로그인 "프로필")
// NAV_ITEMS에 정적으로 넣지 않고 컴포넌트에서 상태로 만들어 덧붙인다. 상태는 서버 세션에
// 직접 의존하지 않고 클라이언트에서 /api/auth를 한 번 조회해 얻는다 — 루트 레이아웃이
// 쿠키를 읽으면 정적 셸 페이지(레슨·Step·커리큘럼)가 동적으로 강등되기 때문이다.
const ACCOUNT_HREF = "/login";

// 데스크톱 행과 640px 미만 패널이 같은 활성 판정을 쓰게 하는 순수 함수 —
// 두 곳이 나중에 어긋나는 것을 막는다(quick task 260827-g6u).
function isActiveHref(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

// 대메뉴 활성 판정 — children이 있으면 자식 href 중 하나라도 활성이면 대메뉴가
// 활성이고(그때 트리거를 chip-solid로 표시), 없으면 자기 href로 판정한다.
// isActiveHref 위에 얹은 얇은 헬퍼로, 데스크톱 행과 햄버거 패널이 공유한다.
function isMenuActive(pathname: string, item: NavItem): boolean {
  if (item.children && item.children.length > 0) {
    return item.children.some(
      (child) => child.href !== null && isActiveHref(pathname, child.href),
    );
  }
  return item.href !== null && isActiveHref(pathname, item.href);
}

// 데스크톱 드롭다운을 구역 소제목(heading) 기준으로 나눈다. 소제목마다 새 칸이 시작되고,
// 소제목이 없는 메뉴는 한 칸 그대로다.
function splitSections(children: readonly NavItem[]): NavItem[][] {
  const sections: NavItem[][] = [];
  for (const child of children) {
    if (child.heading || sections.length === 0) sections.push([]);
    sections[sections.length - 1].push(child);
  }
  return sections;
}

function NavBadge() {
  return (
    <span className="chip text-label">
      준비 중
    </span>
  );
}

// reduced-motion 여부 — SSR(window 없음)에서는 false. 펼침/접힘 패널의 즉시
// 언마운트 경로가 이 값을 본다: reduced-motion에선 animation:none이라
// onAnimationEnd가 영영 안 뜨므로 패널을 애니메이션 종료가 아니라 이 판정으로
// 즉시 내려야 한다(quick 260902-j7t·dropanim).
function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // 햄버거 패널을 실제로 DOM에 두는지 여부. open(논리 토글)과 분리한다 — 닫힘
  // 애니메이션(conceal)이 끝날 때까지 패널을 잠깐 더 마운트해 둬야 접힘이 보인다
  // (quick 260902-j7t). open=true면 즉시 마운트(reveal 발화), open=false면 여기서
  // 바로 언마운트하지 않고 onAnimationEnd(또는 reduced-motion 즉시 경로)에서 내린다.
  const [panelMounted, setPanelMounted] = useState(false);
  // 열린 대메뉴 하나만 식별한다(라벨을 키로). 동시에 하나만 열린다 — 다른
  // 트리거를 누르면 그쪽으로 전환된다.
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  // 데스크톱 드롭다운 패널을 실제로 DOM에 두는 대메뉴(햄버거 panelMounted와 같은
  // 게이트). openMenu(논리)와 분리해 닫힘(conceal) 애니메이션이 끝날 때까지 패널을
  // 잠깐 더 마운트해 접힘을 보이게 한다(quick 260902-dropanim).
  const [mountedMenu, setMountedMenu] = useState<string | null>(null);
  // 로그인 상태 — 계정 항목 라벨("로그인"/"프로필")을 고르는 데만 쓴다. null은 "아직 모름"
  // (그 동안 "로그인"으로 보수적으로 표시). /api/auth를 마운트·경로 변경 시 조회한다.
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  // 소유자 전용 항목("슬랙" 피드)을 내비에 보일지. /api/auth가 함께 내려준다.
  const [isOwner, setIsOwner] = useState(false);
  // 채널톡 로드맵을 볼 수 있는 계정인지(소유자 + 허용 테스터). 아니면 "채널톡 로드맵"
  // 항목을 아예 숨긴다. /api/auth가 함께 내려준다.
  const [roadmapViewer, setRoadmapViewer] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  // 데스크톱 대메뉴 행 컨테이너 — 바깥 클릭 판정의 경계다. 이 안(트리거·패널)의
  // 클릭은 유지, 밖(로고·토글·본문)의 클릭은 드롭다운을 닫는다.
  const desktopNavRef = useRef<HTMLDivElement>(null);

  // 헤더의 실제 높이를 --site-header-height에 실어 보낸다(quick 260831-0f5).
  // 이 값을 소비하는 곳은 두 군데다: 구간 테이프가 서는 자리(.section-tape의
  // top)와 h2 착지 오프셋(--section-tape-scroll-offset). 상수로 둘 수 없어
  // 실측한다 — 햄버거 패널을 펼치면 헤더가 자라고, 그때 테이프가 따라 내려가지
  // 않으면 다시 헤더 뒤로 들어간다. 데스크톱 드롭다운은 absolute(문서 흐름 밖)
  // 라 헤더 실측 높이에 영향이 없어 테이프가 흔들리지 않는다.
  //
  // CSS 변수만 쓰고 상태를 만들지 않는다 — 이 값은 렌더에 쓰이지 않으므로
  // setState는 리렌더만 유발한다. 서버 렌더 마크업도 건드리지 않아
  // 하이드레이션 불일치 경로가 없다(globals.css의 기본값 62px이 첫 페인트를 맡는다).
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;

    const apply = () => {
      document.documentElement.style.setProperty(
        "--site-header-height",
        `${Math.round(el.getBoundingClientRect().height)}px`,
      );
    };

    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 드롭다운이 열려 있을 때만 바깥 클릭·Esc 리스너를 붙이고, 닫히면(또는 언마운트
  // 시) 반드시 해제한다 — 누수·중복 등록 방지(T-nav-02). 데스크톱 대메뉴 행
  // 컨테이너 바깥에서의 pointerdown이면 닫고, Esc keydown이면 닫는다. 다른 대메뉴
  // 트리거로의 전환은 그 트리거 자신의 onClick이 처리한다(컨테이너 안이라 이
  // 바깥-클릭 핸들러는 관여하지 않는다).
  useEffect(() => {
    if (openMenu === null) return;

    const onPointerDown = (event: PointerEvent) => {
      const container = desktopNavRef.current;
      if (container && !container.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  // 드롭다운 패널 마운트 게이트(햄버거 panelMounted와 대칭, quick 260902-dropanim).
  // effect가 아니라 렌더 중 조정(React "adjusting state during render")으로 둔다 —
  // openMenu 변화에 맞춰 mountedMenu를 동기화하는 파생 상태이지 외부 시스템과의
  // 동기화가 아니므로, effect 안에서 setState하면 cascading render를 부른다.
  // openMenu가 값이면 그 대메뉴를 즉시 마운트해 reveal이 발화한다(다른 대메뉴로
  // 전환하면 mountedMenu가 새 라벨로 바뀌어 이전 패널은 즉시 언마운트되고 새 패널이
  // 펴진다 — 메뉴바 표준 동작). openMenu가 null이면 여기서 내리지 않고 conceal
  // 애니메이션이 끝나면 패널의 onAnimationEnd가 mountedMenu를 내린다. 단
  // reduced-motion에선 animation:none이라 onAnimationEnd가 영영 안 뜨므로(패널이 남음)
  // 그 경우에만 즉시 내린다. 두 분기 모두 값이 실제로 다를 때만 setState해 렌더
  // 루프를 막는다.
  // 주소가 바뀌면 펼친 메뉴(드롭다운, 햄버거)를 바로 접는다(2026-11-13). 안 접으면 열린 채
  // 다른 화면으로 넘어간다. 특히 /login은 내비를 숨겨 바깥 클릭으로도 못 닫혀서, 거기서
  // "가입 승인"을 누르면 /admin에 더보기 드롭다운이 펼친 채로 나타나 화면을 덮었다.
  // 위 마운트 게이트와 같은 렌더 중 조정 패턴이다. 새 화면에서 접힘 애니메이션은 필요 없어
  // 마운트 상태까지 한 번에 내린다.
  const [navPath, setNavPath] = useState(pathname);
  const pathChanged = navPath !== pathname;
  if (pathChanged) {
    setNavPath(pathname);
    setOpenMenu(null);
    setMountedMenu(null);
    setOpen(false);
    setPanelMounted(false);
  }

  // 주소가 막 바뀐 렌더에서는 아래 두 게이트를 건너뛴다. 이 렌더의 openMenu, open은 아직
  // 옛 값이라, 돌리면 방금 내린 패널을 다시 마운트한다.
  if (pathChanged) {
    // 위에서 모두 내렸다.
  } else if (openMenu !== null) {
    if (mountedMenu !== openMenu) setMountedMenu(openMenu);
  } else if (mountedMenu !== null && prefersReducedMotion()) {
    setMountedMenu(null);
  }

  // 햄버거 패널 마운트 게이트(quick 260902-j7t). 위 드롭다운 게이트와 같은 렌더 중
  // 조정 패턴. open=true면 즉시 마운트해 reveal이 발화한다. open=false면 여기서
  // 언마운트하지 않는다 — conceal 애니메이션이 끝나면 패널의 onAnimationEnd가
  // panelMounted를 내린다. 단 reduced-motion에서는 animation:none이라 onAnimationEnd가
  // 영영 안 뜨므로(패널이 남아 클릭을 가로챔), 그 경우에만 즉시 내린다.
  if (pathChanged) {
    // 위에서 모두 내렸다.
  } else if (open) {
    if (!panelMounted) setPanelMounted(true);
  } else if (panelMounted && prefersReducedMotion()) {
    setPanelMounted(false);
  }

  // 로그인 상태 조회 — 마운트와 경로 변경(로그인/로그아웃 리다이렉트 후 재조회) 때 부른다.
  // setState는 async 콜백 안에서만 부르므로 렌더 중 동기 setState 규칙에 걸리지 않는다.
  // 조회는 오프라인 런타임과 함께 쓰는 auth.ts를 거친다(같은 이동에서 요청이 한 번만 나간다).
  // 조회가 실패하면(null, 경고는 auth.ts가 남긴다) 라벨은 보수적으로 "로그인"에 머문다.
  useEffect(() => {
    let active = true;
    void fetchAuthJson().then((json) => {
      if (!active || typeof json !== "object" || json === null) return;
      const data = json as { loggedIn?: unknown; isOwner?: unknown; roadmapViewer?: unknown };
      setLoggedIn(Boolean(data.loggedIn));
      setIsOwner(Boolean(data.isOwner));
      setRoadmapViewer(Boolean(data.roadmapViewer));
    });
    return () => {
      active = false;
    };
  }, [pathname]);

  // 4개 대메뉴 + 상태에 따른 계정 항목("로그인"/"프로필"). 데스크톱·모바일 두 렌더가
  // 같은 목록을 쓰게 한 벌만 만든다.
  // 슬랙 피드는 소유자 전용이라 소유자일 때만, 그리고 최상위가 아니라 "더보기" 하위 메뉴에
  // 넣는다(사용자 요청 2026-09-12). 가입 승인(/admin)은 더보기에서 빼 프로필 페이지 안으로
  // 옮겼다(2026-09-14, 소유자 전용). "더보기" 항목의 children 끝에 슬랙만 덧붙인다.
  const accountItem = { label: loggedIn ? "프로필" : "로그인", href: ACCOUNT_HREF, icon: "account" } as const;
  const navItems: readonly NavItem[] = [
    ...NAV_ITEMS
      // 채널톡 로드맵은 허용 계정(소유자 + 테스터)에게만 보인다 — 그 외에는 항목 자체를 뺀다.
      .filter((item) => item.href !== "/roadmap" || roadmapViewer)
      .map((item): NavItem =>
      item.label === "더보기" && isOwner
        ? {
            ...item,
            children: [
              ...(item.children ?? []),
              { label: "슬랙", href: "/slack", icon: "slack" },
            ],
          }
        : item,
    ),
    accountItem,
  ];

  // 로그인/회원가입 화면에서는 상단 내비를 숨긴다(전체 로그인 게이트의 유일한 공개
  // 진입점이자 소개 랜딩 — 로그아웃 상태라 내비 링크는 어차피 다시 /login으로 튕긴다).
  // 모든 훅 호출과 렌더 중 파생 setState 뒤, return 직전에 둬 Rules of Hooks를 지킨다.
  if (pathname === "/login" || pathname === "/signup") {
    return null;
  }

  return (
    // 크림 지면과 같은 색 + 굵은 잉크 밑줄 하나(.site-header) — 얇은 회색 경계선은
    // 이 디자인의 문법이 아니다. sticky로 두어 긴 레슨에서도 내비가 따라온다.
    <header ref={headerRef} className="site-header sticky top-0 z-20">
      <nav
        aria-label="주요 내비게이션"
        className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:flex-nowrap lg:px-8"
      >
        <Link
          href="/"
          className="brand-link flex min-h-11 shrink-0 items-center gap-2 text-heading font-extrabold"
        >
          <span className="brand-mark" aria-hidden="true" />
          AI Engineer Hub
        </Link>
        {/* 한 줄을 지킨다. 두 줄이 되면 sticky 헤더가 두 배로 커져 본문을 가린다. 항목 여섯 개의 폭 합이
            약 480px, 가장 좁은 1024px에서 쓸 수 있는 폭이 약 540px라 간격 8px이 들어간다. */}
        <div
          ref={desktopNavRef}
          className="hidden min-w-0 flex-1 flex-nowrap items-center justify-center gap-x-2 whitespace-nowrap lg:flex"
        >
          {navItems.filter((item) => item.href !== ACCOUNT_HREF).map((item, index) => {
            // 드롭다운 부모 — 클릭 토글(hover 아님, 아이패드 터치 대응).
            if (item.children && item.children.length > 0) {
              const isOpen = openMenu === item.label;
              const isMounted = mountedMenu === item.label;
              const menuActive = isMenuActive(pathname, item);
              const panelId = `nav-dropdown-${index}`;
              return (
                <div key={item.label} className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu((current) =>
                        current === item.label ? null : item.label,
                      )
                    }
                    aria-haspopup="true"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className={`nav-link tap-feedback flex min-h-11 items-center gap-1 px-3 text-label font-bold ${
                      menuActive
                        ? "chip-solid"
                        : "text-muted dark:text-muted-dark"
                    }`}
                  >
                    {item.label}
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isMounted && (
                    // 절대배치(top-full) — 문서 흐름 밖이라 헤더 실측 높이 불변,
                    // 구간 테이프가 안 흔들린다. 바깥 껍데기는 unfold 애니메이션
                    // (grid-rows 0fr→1fr)만 맡고, 크림 지면 + 굵은 잉크 경계
                    // (border-2 border-foreground · bg-background)는 clip 안쪽의
                    // 실제 패널이 그린다. data-state로 reveal/conceal을 가르고,
                    // 닫힘 애니메이션이 끝나면 onAnimationEnd가 이 패널을 언마운트한다.
                    <div
                      id={panelId}
                      data-state={isOpen ? "open" : "closed"}
                      onAnimationEnd={(e) => {
                        // 패널 자신의 애니메이션만 본다. 닫히는 중(openMenu가 이
                        // 대메뉴가 아님)에 끝났으면 이제 언마운트한다.
                        if (
                          e.target === e.currentTarget &&
                          openMenu !== item.label
                        ) {
                          setMountedMenu((current) =>
                            current === item.label ? null : current,
                          );
                        }
                      }}
                      // 여러 칸이라 넓어서, 버튼 오른쪽 끝에 맞춰 왼쪽으로 펼친다
                      // (더보기가 행 끝이라 left-0이면 좁은 창에서 오른쪽으로 넘친다).
                      // w-max: 절대배치 폭이 좁은 버튼 칸에 묶여 두 번째 칸이 잘리지 않게.
                      className="nav-dropdown-reveal absolute right-0 top-full z-30 w-max min-w-48"
                    >
                      <div className="nav-panel-clip">
                        <div className="flex min-w-48 flex-col border-2 border-foreground bg-background dark:border-foreground-dark dark:bg-background-dark">
                          {/* 대메뉴(카테고리) 이름을 가장자리까지 꽉 채운 잉크 머리띠로
                              얹는다 — 아래 소메뉴 링크는 크림 지면 위에 p-1로 안쪽에
                              들어앉으므로, 채운 잉크 띠(그룹 이름)와 크림 위 항목이라는
                              위계가 한눈에 잡힌다. 활성 소메뉴의 chip-solid도 잉크지만
                              p-1만큼 안으로 들어와 있어 가장자리까지 꽉 찬 머리띠와
                              구분된다(quick 260902-drop). */}
                          <span className="bg-foreground px-3 py-1.5 text-label font-bold tracking-wide text-background dark:bg-foreground-dark dark:text-background-dark">
                            {item.label}
                          </span>
                          {/* 구역(소제목부터 다음 소제목 전까지)마다 한 칸씩 나란히 놓는다
                              (2026-11-04). 한 줄로 쌓으면 항목이 열두 개라 FHD 100%에서
                              화면 아래로 넘쳤다. 그래도 짧은 창이면 nav-dropdown-scroll이
                              헤더 아래 남은 높이로 가두고 안에서 스크롤시킨다. */}
                          <div className="nav-dropdown-scroll flex">
                            {splitSections(item.children).map((section, si) => (
                              <div
                                key={section[0]?.label ?? si}
                                className={`flex min-w-48 flex-col p-1 ${
                                  si > 0
                                    ? "border-l-2 border-line dark:border-line-dark"
                                    : ""
                                }`}
                              >
                                {section.map((child, ci) => {
                                  // 구역 소제목 — 링크가 아니라, 한 단계 진한 면(line) 배경을 깐
                                  // muted 소제목 띠. 크림 지면 위 항목들과 배경으로 또렷이 구분된다.
                                  // -mx-1로 p-1 컨테이너를 상쇄해 위 "더보기" 잉크 머리띠와 폭을
                                  // 맞춘다(가장자리까지 닿는 띠).
                                  if (child.heading) {
                                    return (
                                      <span
                                        key={child.label}
                                        className={`-mx-1 bg-line px-3 py-1 text-label font-semibold text-badge-neutral-text dark:bg-line-dark dark:text-badge-neutral-text-dark ${
                                          ci === 0 ? "-mt-1" : "mt-1"
                                        }`}
                                      >
                                        {child.label}
                                      </span>
                                    );
                                  }
                                  if (!child.href) return null;
                                  const childActive = isActiveHref(
                                    pathname,
                                    child.href,
                                  );
                                  return (
                                    <Link
                                      key={child.label}
                                      href={child.href}
                                      onClick={() => setOpenMenu(null)}
                                      className={`nav-link nav-sublink tap-feedback flex min-h-11 items-center gap-2.5 pl-4 pr-3 text-label font-bold ${
                                        childActive
                                          ? "chip-solid"
                                          : "text-muted dark:text-muted-dark"
                                      }`}
                                    >
                                      {child.icon ? <CustomIcon name={child.icon} className="h-4.5 w-4.5" /> : null}
                                      {child.label}
                                    </Link>
                                  );
                                })}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            }
            // 잔여 방어 케이스 — href·children 둘 다 없음(현재 트리엔 없음).
            if (!item.href) {
              return (
                <span
                  key={item.label}
                  aria-disabled="true"
                  className="flex min-h-11 cursor-not-allowed items-center gap-2 text-label font-semibold text-badge-neutral-text opacity-70 dark:text-badge-neutral-text-dark"
                >
                  {item.label}
                  <NavBadge />
                </span>
              );
            }
            // 단독 링크.
            const isActive = isActiveHref(pathname, item.href);
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`nav-link tap-feedback flex min-h-11 items-center px-3 text-label font-bold ${
                  isActive
                    ? "chip-solid"
                    : "text-muted dark:text-muted-dark"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
        {/* 1024px 미만(아이패드 세로·폰)에서 항목 컨테이너가 사라지면 nav의 justify-between이
            로고·햄버거·토글을 3등분으로 흩어 놓는다 — 래퍼로 묶어 로고 왼쪽 / 컨트롤 오른쪽을
            유지한다. 1024px 이상에서는 lg:contents로 래퍼가 박스 트리에서 사라져 nav의 직계
            자식 구성이 (로고, 항목 컨테이너, 토글 버튼)과 동일해진다(08-05 패턴). 네비 정리
            (2026-09-12)로 데스크톱 행/햄버거 분기를 sm→lg로 올려, 아이패드 세로(768)에서
            최상위 항목이 두 줄로 접히지 않고 깔끔한 햄버거를 쓴다. */}
        <div className="flex items-center gap-1 lg:contents">
          {/* ON AIR 램프(오프라인 모드). 로그인 상태에서만. 1024px 이상에서는 래퍼가
              contents라 nav의 직계 자식(로고, 항목, 램프, 테마 버튼)으로 선다. */}
          {loggedIn ? <OnAirLamp /> : null}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="site-nav-panel"
            aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
            className="tap-feedback flex min-h-11 min-w-11 shrink-0 items-center justify-center text-badge-neutral-text hover:bg-badge-neutral-bg dark:text-badge-neutral-text-dark dark:hover:bg-badge-neutral-bg-dark lg:hidden"
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
          <ThemeToggle />
          {/* 계정은 폭을 아끼려고 아이콘만 보인다(사용자 결정 2026-10-31). 테마 버튼 오른쪽에 같은
              모양과 호버, 눌림으로 선다. 좁은 화면에서는 햄버거 패널에 글자로 있으니 숨긴다. */}
          <Link
            href={accountItem.href}
            aria-label={accountItem.label}
            title={accountItem.label}
            className="tap-feedback hidden min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-badge-neutral-text hover:bg-badge-neutral-bg dark:text-badge-neutral-text-dark dark:hover:bg-badge-neutral-bg-dark lg:flex"
          >
            <CustomIcon name={accountItem.icon} className="h-5 w-5" />
          </Link>
        </div>
      </nav>
      {panelMounted && (
        <div
          id="site-nav-panel"
          data-state={open ? "open" : "closed"}
          onAnimationEnd={(e) => {
            // 패널 자신의 애니메이션만 본다(자식 transition은 animationend를 안 쏘지만
            // 방어적으로 currentTarget 일치도 확인). 닫히는 중(open=false)에 애니메이션이
            // 끝났으면 이제 언마운트한다.
            if (e.target === e.currentTarget && !open) {
              setPanelMounted(false);
            }
          }}
          // 절대배치 오버레이(quick 260904-a1o) — 데스크톱 드롭다운과 같은 이유로
          // 문서 흐름 밖(absolute top-full)에 둔다. 예전엔 sticky 헤더 안 in-flow
          // 블록이라 펼치면 헤더가 자라며 아래 본문을 밀어냈다 — 이제 헤더 높이는
          // 그대로고(--site-header-height 불변) 패널이 본문 위로 덮인다. 흐름 밖이라
          // 배경을 직접 칠하고(지면색) 아래는 굵은 잉크 선으로 닫는다. 위 경계는
          // 헤더의 border-bottom이 맡으므로 .hairline은 뺀다.
          className="nav-panel-reveal absolute inset-x-0 top-full z-30 border-b-2 border-foreground bg-background dark:border-foreground-dark dark:bg-background-dark lg:hidden"
        >
          {/* grid 자식을 overflow:hidden으로 잘라 0fr→1fr 펼침 동안 콘텐츠가 새지
              않게 하는 클립 래퍼(globals.css .nav-panel-clip). 이 한 겹 외에 로직
              변경은 없다. */}
          <div className="nav-panel-clip">
            <div className="nav-panel-scroll mx-auto flex w-full max-w-5xl flex-col px-4 pb-2">
            {navItems.map((item) => {
              // 드롭다운 부모 — 640px 미만에서는 드롭다운이 아니라 항상 펼친
              // 아코디언. 대메뉴 라벨은 비링크 소제목(span), 그 아래 자식 링크를
              // 좌측 잉크 라인으로 들여쓴 그룹으로 배치한다.
              if (item.children && item.children.length > 0) {
                return (
                  <div key={item.label} className="flex flex-col">
                    {/* 대메뉴 라벨 — 데스크톱 드롭다운 머리띠와 같은 잉크 블록 문법으로
                        맞춰, 아래 좌측 잉크 라인으로 들여쓴 소메뉴 링크와 위계를 못 박는다. */}
                    <span className="mt-2 mb-1 inline-flex self-start bg-foreground px-3 py-1 text-label font-bold tracking-wide text-background dark:bg-foreground-dark dark:text-background-dark">
                      {item.label}
                    </span>
                    <div className="ml-3 flex flex-col border-l-2 border-foreground pl-3 dark:border-foreground-dark">
                      {item.children.map((child, ci) => {
                        // 구역 소제목 — 한 단계 진한 면(line) 배경 띠(데스크톱 드롭다운과 동형).
                        if (child.heading) {
                          return (
                            <span
                              key={child.label}
                              className={`bg-line px-3 py-1 text-label font-semibold text-badge-neutral-text dark:bg-line-dark dark:text-badge-neutral-text-dark ${
                                ci === 0 ? "" : "mt-1"
                              }`}
                            >
                              {child.label}
                            </span>
                          );
                        }
                        if (!child.href) return null;
                        const childActive = isActiveHref(pathname, child.href);
                        return (
                          <Link
                            key={child.label}
                            href={child.href}
                            onClick={() => setOpen(false)}
                            className={`nav-link tap-feedback flex min-h-11 items-center gap-2.5 px-3 text-label font-bold ${
                              childActive
                                ? "chip-solid"
                                : "text-muted dark:text-muted-dark"
                            }`}
                          >
                            {child.icon ? <CustomIcon name={child.icon} className="h-4.5 w-4.5" /> : null}
                            {child.label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              }
              // 잔여 방어 케이스 — href·children 둘 다 없음.
              if (!item.href) {
                return (
                  <span
                    key={item.label}
                    aria-disabled="true"
                    className="flex min-h-11 cursor-not-allowed items-center gap-2 border-l-2 border-transparent pl-3 text-label font-semibold text-badge-neutral-text opacity-70 dark:text-badge-neutral-text-dark"
                  >
                    {item.label}
                    <NavBadge />
                  </span>
                );
              }
              // 단독 링크.
              const isActive = isActiveHref(pathname, item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`nav-link tap-feedback flex min-h-11 items-center gap-2.5 px-3 text-label font-bold ${
                    isActive
                      ? "chip-solid"
                      : "text-muted dark:text-muted-dark"
                  }`}
                >
                  {item.icon ? <CustomIcon name={item.icon} className="h-4.5 w-4.5" /> : null}
                  {item.label}
                </Link>
              );
            })}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
