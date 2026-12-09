"use client";

// 6편: 두 주소가 같은 출처인지 맞대어 본다. 주소를 가르는 일과 출처 계산은 브라우저의 URL 파서
// (new URL(...).origin)가 그대로 한다. 그래서 기본 포트가 채워지는 것, 경로가 출처에 안 들어가는 것이
// 실제 브라우저와 같다.

import { useId, useState } from "react";
import { Check, Equal, EqualNot, X } from "lucide-react";
import { Choice, MUTED, SimPanel } from "@/components/http/http-kit";
import { Term } from "@/components/http/http-term";
import { C, ON_SOLID, TINT } from "@/components/http/l5-kit";

const PAGE = "http://localhost:5173/";
const PRESETS = [
  { value: "http://localhost:5173/menus?page=2", text: "경로만 다름" },
  { value: "http://localhost:5174/", text: "포트가 다름" },
  { value: "http://127.0.0.1:5173/", text: "호스트가 다름" },
  { value: "https://localhost:5173/", text: "스킴이 다름" },
  { value: "http://127.0.0.1:8000/menus/1", text: "카페 API" },
] as const;

const DEFAULT_PORT: Record<string, string> = { "http:": "80", "https:": "443" };

function parse(input: string): URL | null {
  try {
    const u = new URL(input.trim());
    return u.protocol === "http:" || u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

type Part = { key: "scheme" | "host" | "port"; name: string; en: string; a: string; b: string; ghostA: boolean; ghostB: boolean };

export function OriginCompare() {
  const id = useId();
  const [a, setA] = useState<string>(PAGE);
  const [b, setB] = useState<string>(PRESETS[1].value);
  const ua = parse(a);
  const ub = parse(b);
  const preset = PRESETS.some((p) => p.value === b) && a === PAGE ? b : "";

  const field = (label: string, key: string, value: string, set: (v: string) => void, bad: boolean) => (
    <div className="min-w-0">
      <label htmlFor={`${id}-${key}`} className="block text-label font-semibold">
        {label}
      </label>
      <input
        id={`${id}-${key}`}
        value={value}
        onChange={(e) => set(e.target.value)}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        inputMode="url"
        aria-invalid={bad}
        className={`min-h-11 w-full rounded-md border bg-surface px-3 font-mono text-body dark:bg-surface-dark ${
          bad ? TINT.red.border : "border-line dark:border-line-dark"
        }`}
      />
    </div>
  );

  let parts: Part[] = [];
  if (ua && ub) {
    parts = [
      { key: "scheme", name: "스킴", en: "scheme", a: ua.protocol.slice(0, -1), b: ub.protocol.slice(0, -1), ghostA: false, ghostB: false },
      { key: "host", name: "호스트", en: "host", a: ua.hostname, b: ub.hostname, ghostA: false, ghostB: false },
      {
        key: "port",
        name: "포트",
        en: "port",
        a: ua.port || DEFAULT_PORT[ua.protocol],
        b: ub.port || DEFAULT_PORT[ub.protocol],
        ghostA: !ua.port,
        ghostB: !ub.port,
      },
    ];
  }
  const diff = parts.filter((p) => p.a !== p.b);
  const same = ua && ub ? ua.origin === ub.origin : false;
  const rest = (u: URL) => u.pathname + u.search + u.hash;

  return (
    <SimPanel label="출처 맞대어 보기: 둘째 주소를 고르거나 고쳐 보세요">
      <Choice
        label="견줄 주소 고르기"
        value={preset}
        onChange={(v) => {
          setA(PAGE);
          setB(v);
        }}
        options={PRESETS.map((p) => ({ value: p.value, text: p.text }))}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {field("내 페이지 주소", "a", a, setA, !ua)}
        {field("부르려는 주소", "b", b, setB, !ub)}
      </div>

      {!ua || !ub ? (
        <p className={`text-body ${TINT.red.text}`} aria-live="polite">
          주소로 읽을 수 없어요. http:// 나 https:// 로 시작하게 써 주세요.
        </p>
      ) : (
        <div className="flex flex-col gap-3" aria-live="polite">
          <p className="text-label leading-snug font-bold break-keep">
            <Term ko="출처" en="origin" /> = 스킴 + 호스트 + 포트
          </p>
          {/* 세 조각 맞대기 */}
          <div className="flex flex-col border-2 border-foreground dark:border-foreground-dark">
            {parts.map((p, i) => {
              const eq = p.a === p.b;
              const Mark = eq ? Equal : EqualNot;
              return (
                <div
                  key={p.key}
                  className={`grid grid-cols-[3.25rem_1fr_2rem_1fr] items-center gap-x-2 px-2.5 py-2 sm:grid-cols-[4rem_1fr_2.5rem_1fr] ${
                    i > 0 ? "border-t border-line dark:border-line-dark" : ""
                  } ${eq ? "" : TINT.red.soft}`}
                >
                  <span className="flex min-w-0 flex-col text-label leading-tight">
                    <span className="font-bold">{p.name}</span>
                    <span lang="en" className={`font-mono ${MUTED}`}>
                      {p.en}
                    </span>
                  </span>
                  <Cell text={p.a} ghost={p.ghostA} />
                  <span
                    className={`flex h-7 w-7 items-center justify-center justify-self-center rounded-sm sm:h-8 sm:w-8 ${ON_SOLID} ${eq ? TINT.ok.solid : TINT.red.solid}`}
                  >
                    <Mark className="h-4 w-4" aria-hidden="true" />
                    <span data-scroll-ok className="sr-only">
                      {eq ? "같음" : "다름"}
                    </span>
                  </span>
                  <Cell text={p.b} ghost={p.ghostB} bad={!eq} />
                </div>
              );
            })}
            <div className="grid grid-cols-[3.25rem_1fr_2rem_1fr] items-center gap-x-2 border-t border-dashed border-line px-2.5 py-2 sm:grid-cols-[4rem_1fr_2.5rem_1fr] dark:border-line-dark">
              <span className={`text-label font-semibold ${MUTED}`}>나머지</span>
              <span className={`min-w-0 font-mono text-label break-all ${MUTED}`}>{rest(ua)}</span>
              <span className={`justify-self-center text-label ${MUTED}`}>안 봄</span>
              <span className={`min-w-0 font-mono text-label break-all ${MUTED}`}>{rest(ub)}</span>
            </div>
          </div>
          <p className={`text-label leading-snug break-keep ${MUTED}`}>
            나머지는 경로(path), 쿼리(query), 프래그먼트(fragment)예요. 출처를 가릴 때는 보지 않아요.
          </p>

          {/* 판정 */}
          <div className={`flex min-w-0 items-start gap-2 border-2 px-3 py-2.5 ${same ? TINT.ok.border : TINT.red.border}`}>
            <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm ${ON_SOLID} ${same ? TINT.ok.solid : TINT.red.solid}`}>
              {same ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> : <X className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-body leading-snug font-bold break-keep">
                {same ? "같은 출처(same-origin)예요" : `다른 출처(cross-origin)예요 (${diff.map((d) => d.name).join(", ")}${diff[diff.length - 1]?.key === "scheme" ? "이" : "가"} 달라요)`}
              </p>
              <p className="font-mono text-label leading-relaxed break-all">
                <span className={`inline-block max-w-full ${TINT.ok.text}`}>{ua.origin}</span>
                <span className={`font-sans ${MUTED}`}> 와 </span>
                <span className={`inline-block max-w-full ${same ? TINT.ok.text : TINT.red.text}`}>{ub.origin}</span>
              </p>
              <p className={`text-label leading-relaxed break-keep ${MUTED}`}>
                {same ? (
                  <>세 조각이 글자까지 같아요. 경로나 <C>?</C> 뒤는 달라도 상관없어요. 이 주소는 허락 없이 읽을 수 있어요.</>
                ) : ua.hostname !== ub.hostname && ["localhost", "127.0.0.1"].includes(ua.hostname) && ["localhost", "127.0.0.1"].includes(ub.hostname) ? (
                  <>
                    <C>localhost</C>와 <C>127.0.0.1</C>은 같은 컴퓨터를 가리키지만, 브라우저는 글자를 견줘요. 글자가 다르면 다른 출처라서, 응답을 읽으려면 그 서버의 허락(CORS)이 필요해요.
                  </>
                ) : (
                  <>하나만 달라도 다른 출처예요. 브라우저의 동일 출처 정책(same-origin policy) 때문에, 이 주소의 응답을 JavaScript로 읽으려면 그 서버의 허락(CORS, Cross-Origin Resource Sharing)이 필요해요.</>
                )}
              </p>
            </div>
          </div>
        </div>
      )}
    </SimPanel>
  );
}

function Cell({ text, ghost, bad = false }: { text: string; ghost: boolean; bad?: boolean }) {
  return (
    <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
      <span className={`min-w-0 font-mono text-body font-semibold break-all ${bad ? TINT.red.text : ""}`}>{text}</span>
      {ghost ? <span className={`text-label break-keep ${MUTED}`}>(생략된 기본 포트, default port)</span> : null}
    </span>
  );
}
