"use client";

// 5편: 로그인 응답의 set-cookie 한 줄을 칸마다 읽는다(실측 원문 그대로).
// 위 칸은 한 줄 그대로, 아래는 조각마다의 뜻이다. 조각을 누르면 그 조각만 또렷해지고,
// "이 규칙이 지키는 것"이 한 줄 더 보인다. 아무것도 안 눌러도 뜻은 다 읽힌다.
// 조각 이름은 RFC 6265의 이름이다: 맨 앞은 쿠키 쌍(cookie-pair = cookie-name "=" cookie-value),
// 세미콜론 뒤는 쿠키 속성(cookie attribute, 명세의 cookie-av).

import { Fragment, useState } from "react";
import { Clock, EyeOff, Route, ShieldCheck, Ticket, type LucideIcon } from "lucide-react";
import { MUTED, SimPanel } from "@/components/http/http-kit";
import { Term } from "@/components/http/http-term";
import { C, TINT, type Tint } from "@/components/http/l5-kit";

type Piece = { key: string; text: string; name: string; en: string; tint: Tint; Icon: LucideIcon; note: string; guard: string };

const PIECES: Piece[] = [
  {
    key: "pair",
    text: "session_id=1sgPCABZMtUCAgyyxXJknA",
    name: "쿠키 쌍",
    en: "cookie-pair",
    tint: "blue",
    Icon: Ticket,
    note: "띠 그 자체예요. = 앞이 쿠키 이름(cookie-name), 뒤가 쿠키 값(cookie-value)이에요. 여기서는 값이 세션 ID(session ID)예요. 다음 요청부터 Cookie 헤더에 이 부분만 실려요.",
    guard: "값은 서버가 뽑은 무작위 번호라서, 누가 봐도 kim이라는 걸 알 수 없어요.",
  },
  {
    key: "httponly",
    text: "HttpOnly",
    name: "스크립트 금지",
    en: "HttpOnly attribute",
    tint: "rust",
    Icon: EyeOff,
    note: "페이지의 JavaScript가 이 쿠키를 읽지 못해요. 브라우저만 들고 다녀요.",
    guard: "페이지에 나쁜 스크립트가 끼어들어도(XSS, Cross-Site Scripting) document.cookie로 띠를 훔쳐 갈 수 없어요.",
  },
  {
    key: "maxage",
    text: "Max-Age=3600",
    name: "수명",
    en: "Max-Age attribute",
    tint: "amber",
    Icon: Clock,
    note: "3600초, 곧 1시간 뒤에 브라우저가 이 쿠키를 버려요.",
    guard: "띠를 영원히 들고 다니지 않게 해요. 시간이 지나면 다시 로그인해야 해요.",
  },
  {
    key: "path",
    text: "Path=/",
    name: "붙일 경로",
    en: "Path attribute",
    tint: "ink",
    Icon: Route,
    note: "이 사이트의 / 아래, 곧 모든 주소로 가는 요청에 붙여요.",
    guard: "Path=/admin 이었다면 /admin 아래로 가는 요청에만 붙어요.",
  },
  {
    key: "samesite",
    text: "SameSite=lax",
    name: "다른 사이트에서 올 때",
    en: "SameSite attribute",
    tint: "ok",
    Icon: ShieldCheck,
    note: "다른 사이트의 페이지가 몰래 보내는 요청에는 붙이지 않아요. 링크를 눌러 넘어올 때는 붙여요.",
    guard: "남의 사이트가 내 로그인을 빌려 몰래 주문을 넣는 공격(CSRF, Cross-Site Request Forgery)을 막아요.",
  },
];

export function CookieAnatomy() {
  const [focus, setFocus] = useState<string | null>(null);
  const dim = (k: string) => (focus && focus !== k ? "opacity-30" : "");
  const pick = (k: string) => setFocus((f) => (f === k ? null : k));

  return (
    <SimPanel label="set-cookie 한 줄 읽기: 조각을 눌러 보세요">
      <div className="rounded-md bg-surface-2 px-3 py-2 dark:bg-surface-2-dark">
        <div className="flex flex-wrap items-end gap-x-1 gap-y-1 font-mono text-label font-semibold whitespace-pre sm:text-body">
          <span className={`pb-2 ${MUTED}`}>set-cookie: </span>
          {PIECES.map((p, i) => (
            <span key={p.key} className="flex items-end">
              <button
                type="button"
                onClick={() => pick(p.key)}
                aria-pressed={focus === p.key}
                aria-label={`${p.text}, ${p.name} (${p.en})`}
                className={`tap-feedback flex min-h-11 items-end rounded-sm border-b-4 px-0.5 pb-1 font-mono font-semibold transition-opacity ${TINT[p.tint].border} ${TINT[p.tint].text} ${dim(p.key)} ${
                  focus === p.key ? "bg-surface dark:bg-surface-dark" : ""
                }`}
              >
                {p.text}
              </button>
              {i < PIECES.length - 1 ? <span className={`pb-2 ${MUTED}`}>; </span> : null}
            </span>
          ))}
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
        {PIECES.map((p, i) => (
          <Fragment key={p.key}>
            {i === 1 ? (
              <li className={`min-w-0 border-t border-line pt-2.5 text-label leading-snug font-bold break-keep sm:col-span-2 dark:border-line-dark ${MUTED}`}>
                세미콜론 뒤 네 조각은 <Term ko="쿠키 속성" en="cookie attribute" />
              </li>
            ) : null}
          <li className={`min-w-0 transition-opacity ${dim(p.key)} ${i === 0 ? "sm:col-span-2" : ""}`}>
            <button
              type="button"
              onClick={() => pick(p.key)}
              aria-pressed={focus === p.key}
              className={`tap-feedback flex min-h-11 w-full min-w-0 flex-col gap-0.5 border-l-4 py-0.5 pl-2.5 text-left ${TINT[p.tint].left}`}
            >
              <span className={`flex min-w-0 flex-wrap items-center gap-x-1.5 text-label font-bold ${TINT[p.tint].text}`}>
                <p.Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-mono break-all">{p.text}</span>
              </span>
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-label leading-snug">
                <span className="font-bold break-keep">{p.name}</span>
                <span lang="en" className={`font-mono ${MUTED}`}>
                  {p.en}
                </span>
              </span>
              <span className="text-label leading-snug break-keep">{p.note}</span>
              {focus === p.key ? <span className={`text-label leading-snug break-keep ${MUTED}`}>{p.guard}</span> : null}
            </button>
          </li>
          </Fragment>
        ))}
      </ul>

      <p className={`text-label leading-relaxed break-keep ${MUTED}`}>
        맨 앞 <C>set-cookie</C>는 이 줄의 헤더 필드 이름(field name)이에요. 세미콜론 뒤의 쿠키 속성 넷은 브라우저만 읽는 규칙이에요. 서버로 돌아가는 건 맨 앞 쿠키 쌍뿐이라, 다음 요청에는 <C>Cookie: session_id=1sgPCABZMtUCAgyyxXJknA</C> 한 줄만 실려요.
      </p>
    </SimPanel>
  );
}
