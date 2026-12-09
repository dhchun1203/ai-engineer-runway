// HTTP 뜯어보기 2~4편이 함께 쓰는 "편지 원문" 부품. 서버 컴포넌트, 클라이언트 컴포넌트 어디서든
// 불러 쓸 수 있게 훅이 없고 "use client"도 아니다.
// - Wire: 요청이나 응답 원문 한 통. 첫 줄은 굵게, 응답이면 상태 숫자를 갈래 색으로 칠한다.
//   빈 줄에서 머리와 본문을 가르고, 짚을 줄(hot)은 형광펜처럼 칠한다.
//   긴 줄은 이 칸 안에서만 가로로 밀린다.
//   names를 주면 줄 묶음마다 공식 명칭(상태줄, 헤더 필드, 메시지 본문)을 작은 글씨로 위에 적는다.
// - FAMILY: 상태 코드 첫 자리별 색(2 초록, 3 파랑, 4 황토, 5 빨강). 문자열을 조립하지 않고 통째로 적는다.
//   en은 그 갈래(상태 코드 클래스)의 공식 이름이다(RFC 9110).

import { Fragment, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Term } from "@/components/http/http-term";

export const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

export type Family = 1 | 2 | 3 | 4 | 5;

export const FAMILY: Record<Family, { text: string; solid: string; soft: string; border: string; left: string; name: string; en: string }> = {
  1: {
    text: MUTED,
    solid: "bg-badge-neutral-text dark:bg-badge-neutral-text-dark",
    soft: "bg-surface-2 dark:bg-surface-2-dark",
    border: "border-line dark:border-line-dark",
    left: "border-l-line dark:border-l-line-dark",
    name: "진행 중",
    en: "Informational",
  },
  2: {
    text: "text-ok dark:text-ok-dark",
    solid: "bg-ok dark:bg-ok-dark",
    soft: "bg-ok/8 dark:bg-ok-dark/12",
    border: "border-ok dark:border-ok-dark",
    left: "border-l-ok dark:border-l-ok-dark",
    name: "성공",
    en: "Successful",
  },
  3: {
    text: "text-accent dark:text-accent-dark",
    solid: "bg-accent dark:bg-accent-dark",
    soft: "bg-accent/8 dark:bg-accent-dark/12",
    border: "border-accent dark:border-accent-dark",
    left: "border-l-accent dark:border-l-accent-dark",
    name: "다른 데로",
    en: "Redirection",
  },
  4: {
    text: "text-warn dark:text-warn-dark",
    solid: "bg-warn dark:bg-warn-dark",
    soft: "bg-warn/10 dark:bg-warn-dark/15",
    border: "border-warn dark:border-warn-dark",
    left: "border-l-warn dark:border-l-warn-dark",
    name: "보낸 쪽 문제",
    en: "Client Error",
  },
  5: {
    text: "text-destructive dark:text-destructive-dark",
    solid: "bg-destructive dark:bg-destructive-dark",
    soft: "bg-destructive/8 dark:bg-destructive-dark/12",
    border: "border-destructive dark:border-destructive-dark",
    left: "border-l-destructive dark:border-l-destructive-dark",
    name: "서버 문제",
    en: "Server Error",
  },
};

export const familyOf = (status: number) => Math.floor(status / 100) as Family;

// 꽉 찬 색 위의 글자(라이트는 흰색, 다크는 어두운 색)
export const ON_SOLID = "text-surface dark:text-background-dark";

// 상태 숫자 이름표: "201 Created"
export function StatusChip({ status, text, big = false }: { status: number; text?: string; big?: boolean }) {
  const f = FAMILY[familyOf(status)];
  return (
    <span className={`inline-flex items-baseline gap-1.5 rounded-sm px-2 py-0.5 font-mono font-bold whitespace-nowrap ${ON_SOLID} ${f.solid} ${big ? "text-subhead" : "text-label"}`}>
      {status}
      {text ? <span className="font-semibold">{text}</span> : null}
    </span>
  );
}

const HOT = "bg-warn/15 dark:bg-warn-dark/20";

// 원문 한 통. text는 받은(보낸) 글자 그대로이고, 첫 빈 줄에서 머리와 본문을 가른다.
export function Wire({
  title,
  dir,
  text,
  hot = [],
  dim = false,
  after,
  names = false,
}: {
  title?: ReactNode;
  dir?: "out" | "in";
  text: string;
  // 이 글자가 든 머리 줄을 칠한다.
  hot?: string[];
  dim?: boolean;
  after?: ReactNode;
  // 줄 묶음마다 공식 명칭을 적는다.
  names?: boolean;
}) {
  const cut = text.indexOf("\n\n");
  const head = (cut < 0 ? text : text.slice(0, cut)).split("\n");
  const body = cut < 0 ? "" : text.slice(cut + 2);
  const m = /^HTTP\/[\d.]+ (\d{3})/.exec(head[0]);
  const fam = m ? FAMILY[familyOf(Number(m[1]))] : null;
  // 이름 줄은 원문 칸의 너비를 넓히지 않게 너비 0에서 시작해 칸 너비만큼만 차지한다.
  const name = (ko: string, en: string, gap = false) =>
    names ? <Term ko={ko} en={en} className={`w-0 min-w-full font-sans font-semibold whitespace-normal ${gap ? "mt-1.5" : ""} ${MUTED}`} /> : null;
  return (
    <div
      className={`flex min-w-0 flex-col border border-l-4 border-line bg-surface dark:border-line-dark dark:bg-surface-dark ${
        fam ? fam.left : "border-l-foreground dark:border-l-foreground-dark"
      } ${dim ? "opacity-50" : ""}`}
    >
      {title ? (
        <p className={`flex items-center gap-1.5 px-3 pt-2 text-label font-bold ${fam ? fam.text : ""}`}>
          {dir === "out" ? <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
          {dir === "in" ? <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
          {title}
        </p>
      ) : null}
      <div data-scroll-ok className="overflow-x-auto px-3 py-2">
        <div className="flex w-max min-w-full flex-col font-mono text-label leading-relaxed whitespace-pre">
          {m ? name("상태줄", "status line") : name("요청줄", "request line")}
          {head.map((line, i) => {
            const isHot = hot.some((h) => line.includes(h));
            if (i === 0 && m && fam) {
              const at = line.indexOf(m[1]);
              return (
                <span key={i} className="font-bold">
                  {line.slice(0, at)}
                  <span className={fam.text}>{line.slice(at)}</span>
                </span>
              );
            }
            return (
              <Fragment key={i}>
                {i === 1 ? name("헤더 필드", "header fields", true) : null}
                <span className={`${i === 0 ? "font-bold" : ""} ${isHot ? `font-semibold ${HOT}` : ""}`}>{line}</span>
              </Fragment>
            );
          })}
          {cut >= 0 ? (
            <>
              <span className="my-1.5 border-t border-dashed border-line dark:border-line-dark" aria-hidden="true" />
              {name("메시지 본문", "message body")}
              <span>{body === "" ? <span className={`font-sans ${MUTED}`}>(본문 없음)</span> : body}</span>
            </>
          ) : null}
        </div>
      </div>
      {after ? <div className="border-t border-line px-3 py-2 text-label leading-snug break-keep dark:border-line-dark">{after}</div> : null}
    </div>
  );
}

// 터미널에 치는 명령이나 코드 몇 줄. 회색 판 위 고정폭.
export function CodeLines({ label, text }: { label?: string; text: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {label ? <p className={`text-label font-semibold ${MUTED}`}>{label}</p> : null}
      <div data-scroll-ok className="overflow-x-auto rounded-md bg-surface-2 px-3 py-2 dark:bg-surface-2-dark">
        <div className="w-max font-mono text-label leading-relaxed whitespace-pre">{text}</div>
      </div>
    </div>
  );
}
