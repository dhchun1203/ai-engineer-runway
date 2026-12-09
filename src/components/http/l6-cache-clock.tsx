"use client";

// 6편: 캐시 시계. 시간을 움직이며 fetch('/menus')를 눌러, 언제 서버까지 가고 언제 안 가는지 본다.
// - 처음: 저장해 둔 게 없어 서버까지 간다(200, etag, cache-control: max-age=60).
// - 받은 지 60초 안: 브라우저가 저장해 둔 것으로 답한다. 서버 로그에 줄이 안 늘어난다.
// - 60초 뒤: If-None-Match로 표식만 내민다. 그대로면 본문 없는 304, 바뀌었으면 새 본문과 새 etag의 200.
// - 서버 메뉴 값을 중간에 바꿀 수 있다. max-age가 남은 동안에는 브라우저가 바뀐 줄 모른다.
//
// 시간축은 되감을 수 있다. 화면의 상태는 "지금"까지의 일만 다시 재생해 만든 것이라, 되감으면
// 그 뒤의 일은 아직 안 일어난 일로 흐리게 보이고, 되감은 자리에서 새로 누르면 그 뒤의 일은 지워진다.
//
// 요청, 응답, 로그 글자는 2026-12-02 이 맥에서 받은 원문이다(date: 줄만 뺐다).
// - curl 8.7.1로 카페 API(FastAPI 0.165.0)의 /menus를 그냥 부른 것, If-None-Match를 달아 부른 것.
// - "메뉴가 바뀐 경우"는 서버 사본에서 아메리카노 값을 4800으로 고쳐 띄운 뒤 같은 요청을 보내 받았다
//   (옛 표식에는 200과 새 etag "cb6fe49b218a", 새 표식에는 304).
// - 브라우저 쪽 동작은 Chromium에서 확인했다: 60초 안의 두 번째 fetch는 서버 로그에 줄이 없고,
//   100초 뒤의 fetch는 로그에 304 한 줄이 찍히며 fetch가 받은 status는 200이다.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Database, Pause, Play, RotateCcw, Send, Server } from "lucide-react";
import { MUTED, SimPanel } from "@/components/http/http-kit";
import { Term, TermList } from "@/components/http/http-term";
import { C, Msg, NoMsg, ON_SOLID, ServerLog, TINT, logLine, type Tint } from "@/components/http/l5-kit";

const END = 180;
const MAX_AGE = 60;
const PORT0 = 52482;

const ETAG: Record<number, string> = { 4500: '"8521ffd82cdc"', 4800: '"cb6fe49b218a"' };
const body = (price: number) => `[{"menu_id":1,"name":"아메리카노","price":${price}},{"menu_id":2,"name":"카페라테","price":5000}]`;
const request = (etag?: string) => `GET /menus HTTP/1.1\nHost: 127.0.0.1:8000\nUser-Agent: curl/8.7.1\nAccept: */*${etag ? `\nIf-None-Match: ${etag}` : ""}\n`;
const full = (price: number) =>
  `HTTP/1.1 200 OK\nserver: uvicorn\ncontent-length: 102\ncontent-type: application/json\netag: ${ETAG[price]}\ncache-control: max-age=60\n\n${body(price)}`;
const notModified = (price: number) => `HTTP/1.1 304 Not Modified\nserver: uvicorn\netag: ${ETAG[price]}\ncache-control: max-age=60\n`;

type Ev = { t: number; kind: "fetch" | "menu" };
// first = 저장한 게 없어 통째로 받음, cache = 브라우저가 답함, same = 물어봤더니 그대로(304), changed = 물어봤더니 바뀜(200)
type Outcome = "first" | "cache" | "same" | "changed";
type Fetched = { t: number; outcome: Outcome; age: number; got: number; serverPrice: number; sentEtag?: string };

const OUTCOME: Record<Outcome, { name: string; tint: Tint }> = {
  first: { name: "서버까지 감 (200)", tint: "rust" },
  cache: { name: "브라우저가 답함", tint: "ok" },
  same: { name: "재검증 (revalidation, 304)", tint: "blue" },
  changed: { name: "재검증했더니 바뀜 (200)", tint: "rust" },
};

function replay(events: Ev[], now: number) {
  let cache: { at: number; price: number } | null = null;
  let serverPrice = 4500;
  let menuAt: number | null = null;
  const fetched: Fetched[] = [];
  const windows: { from: number }[] = [];
  const log: string[] = [];
  for (const e of events) {
    if (e.t > now) break;
    if (e.kind === "menu") {
      serverPrice = 4800;
      menuAt = e.t;
      continue;
    }
    if (!cache) {
      fetched.push({ t: e.t, outcome: "first", age: 0, got: serverPrice, serverPrice });
      log.push(logLine(PORT0 + log.length, "GET /menus", "200 OK"));
      cache = { at: e.t, price: serverPrice };
      windows.push({ from: e.t });
      continue;
    }
    const age: number = e.t - cache.at;
    if (age < MAX_AGE) {
      fetched.push({ t: e.t, outcome: "cache", age, got: cache.price, serverPrice });
      continue;
    }
    const sentEtag = ETAG[cache.price];
    if (cache.price === serverPrice) {
      fetched.push({ t: e.t, outcome: "same", age, got: cache.price, serverPrice, sentEtag });
      log.push(logLine(PORT0 + log.length, "GET /menus", "304 Not Modified"));
    } else {
      fetched.push({ t: e.t, outcome: "changed", age, got: serverPrice, serverPrice, sentEtag });
      log.push(logLine(PORT0 + log.length, "GET /menus", "200 OK"));
    }
    cache = { at: e.t, price: serverPrice };
    windows.push({ from: e.t });
  }
  return { cache, serverPrice, menuAt, fetched, windows, log };
}

const pct = (t: number) => `${(t / END) * 100}%`;

export function CacheClock() {
  const [now, setNow] = useState(0);
  const [events, setEvents] = useState<Ev[]>([]);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number | null>(null);

  // 끝(3분)에 닿으면 시계가 선다.
  const ticking = playing && now < END;
  useEffect(() => {
    if (!ticking) return;
    timer.current = window.setInterval(() => setNow((n) => Math.min(END, n + 1)), 150);
    return () => {
      if (timer.current !== null) window.clearInterval(timer.current);
    };
  }, [ticking]);

  const { cache, serverPrice, menuAt, fetched, windows, log } = replay(events, now);
  const last = fetched.length > 0 && fetched[fetched.length - 1].t === now ? fetched[fetched.length - 1] : null;
  const age = cache ? now - cache.at : 0;
  const left = cache ? Math.max(0, MAX_AGE - age) : 0;
  const future = events.filter((e) => e.t > now);

  // 지금 시각에 일을 하나 더한다. 되감은 자리라면 그 뒤의 일은 지운다.
  const act = (kind: Ev["kind"]) => {
    setPlaying(false);
    setEvents((prev) => [...prev.filter((e) => e.t <= now && !(e.t === now && e.kind === kind)), { t: now, kind }]);
  };
  const jump = (dt: number) => {
    setPlaying(false);
    setNow((n) => Math.min(END, n + dt));
  };
  const reset = () => {
    setPlaying(false);
    setEvents([]);
    setNow(0);
  };

  let say: ReactNode;
  if (!last) {
    say =
      fetched.length === 0 ? (
        <>
          <C>fetch 실행</C>을 눌러 첫 요청을 보내 보세요. 그다음 시간을 조금씩 옮기며 다시 눌러 보세요.
        </>
      ) : left > 0 ? (
        <>
          받은 지 {age}초예요. 아직 신선해서(fresh) 앞으로 {left}초 동안은 <C>fetch</C>를 눌러도 서버에 가지 않아요.
        </>
      ) : (
        <>
          받은 지 {age}초, 60초가 지났어요. 저장해 둔 건 그대로 있지만 오래됐어요(stale). 이제는 쓰기 전에 서버에 물어봐야 해요(재검증, revalidation).
        </>
      );
  } else if (last.outcome === "first") {
    say = (
      <>
        저장해 둔 게 없어서 서버까지 갔어요. 응답의 <C>cache-control: max-age=60</C>을 보고, 브라우저는 이 응답을 60초 동안 다시 쓰기로 해요.
      </>
    );
  } else if (last.outcome === "cache") {
    say =
      last.got !== last.serverPrice ? (
        <>
          받은 지 {last.age}초라 브라우저가 저장해 둔 걸로 답했어요. 서버 메뉴는 그새 4800원으로 바뀌었지만 브라우저는 몰라요. 60초 동안은 묻지 않기로 했으니까요.
        </>
      ) : (
        <>
          받은 지 {last.age}초, 아직 60초가 안 지났어요. 브라우저가 저장해 둔 걸로 바로 답했고, 서버에는 아무것도 보내지 않았어요. 서버 로그가 그대로예요.
        </>
      );
  } else if (last.outcome === "same") {
    say = (
      <>
        받은 지 {last.age}초라 그냥 쓸 수 없어요. 통째로 다시 받는 대신 <C>If-None-Match</C>에 표식을 넣어 물었고(조건부 요청, conditional request), 서버는 본문 없는 304로 답했어요. 가진 걸 60초 더 써요.
      </>
    );
  } else {
    say = (
      <>
        표식을 내밀어 물었더니 서버 메뉴가 바뀌어 있었어요. 서버는 304 대신 새 본문을 200으로 통째로 주고 새 <C>etag</C>를 붙였어요.
      </>
    );
  }

  return (
    <SimPanel label="캐시 시계: 시간을 옮기며 fetch를 눌러 보세요">
      {/* 시간축 */}
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-label font-bold">
            지금 <span className="font-mono text-heading tabular-nums">{now}</span>초
          </p>
          <p className={`text-label tabular-nums ${MUTED}`}>첫 요청부터 3분</p>
        </div>

        <div className="px-3">
          <div className="relative h-16" aria-hidden="true">
            {/* 바탕 줄 */}
            <div className="absolute inset-x-0 top-7 h-5 bg-surface-2 dark:bg-surface-2-dark" />
            {/* 다시 써도 되는 60초 구간 */}
            {windows.map((w, i) => {
              const to = Math.min(END, w.from + MAX_AGE);
              return (
                <div
                  key={i}
                  className={`absolute top-7 h-5 border-y-2 ${TINT.ok.border} ${TINT.ok.soft}`}
                  style={{ left: pct(w.from), width: pct(to - w.from) }}
                />
              );
            })}
            {/* 메뉴가 바뀐 때 */}
            {menuAt !== null ? (
              <div className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: pct(menuAt) }}>
                <span className={`rounded-sm px-1 text-label leading-tight font-bold whitespace-nowrap ${ON_SOLID} ${TINT.amber.solid}`}>값 바뀜</span>
                <span className={`h-10 w-0.5 ${TINT.amber.solid}`} />
              </div>
            ) : null}
            {/* fetch 자국 */}
            {events
              .filter((e) => e.kind === "fetch")
              .map((e) => {
                const f = fetched.find((x) => x.t === e.t);
                return (
                  <span
                    key={e.t}
                    className={`absolute top-[1.4rem] h-7 w-2 -translate-x-1/2 rounded-sm border border-surface dark:border-surface-dark ${
                      f ? TINT[OUTCOME[f.outcome].tint].solid : "bg-line dark:bg-line-dark"
                    }`}
                    style={{ left: pct(e.t) }}
                  />
                );
              })}
            {/* 지금 */}
            <div className="absolute top-5 bottom-4 w-0.5 -translate-x-1/2 bg-foreground dark:bg-foreground-dark" style={{ left: pct(now) }} />
            {/* 눈금 */}
            {[0, 30, 60, 90, 120, 150, 180].map((s) => (
              <span
                key={s}
                className={`absolute bottom-0 font-mono text-label leading-none tabular-nums ${MUTED} ${s === 0 ? "" : s === END ? "-translate-x-full" : "-translate-x-1/2"} ${
                  s % 60 === 0 ? "" : "hidden sm:inline"
                }`}
                style={{ left: pct(s) }}
              >
                {s}
              </span>
            ))}
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={END}
          step={1}
          value={now}
          onChange={(e) => {
            setPlaying(false);
            setNow(Number(e.target.value));
          }}
          aria-label="지금 시각(초)"
          className="h-11 w-full cursor-pointer accent-action dark:accent-action-dark"
        />

        <p className={`flex flex-wrap gap-x-4 gap-y-1 text-label ${MUTED}`}>
          <Key tint="rust">서버까지 감</Key>
          <Key tint="ok">브라우저가 답함</Key>
          <Key tint="blue">재검증 (revalidation, 304)</Key>
          <span className="inline-flex items-center gap-1.5">
            <span className={`h-3 w-5 shrink-0 border-y-2 ${TINT.ok.border} ${TINT.ok.soft}`} aria-hidden="true" />
            신선한 (fresh) 60초
          </span>
        </p>
      </div>

      {/* 단추 */}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => act("fetch")} className="btn-action tap-feedback min-h-11 font-mono text-label">
          <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
          fetch 실행
        </button>
        <button type="button" onClick={() => jump(10)} disabled={now >= END} className="btn tap-feedback min-h-11 text-label disabled:cursor-not-allowed disabled:opacity-50">
          10초 지남
        </button>
        <button type="button" onClick={() => jump(60)} disabled={now >= END} className="btn tap-feedback min-h-11 text-label disabled:cursor-not-allowed disabled:opacity-50">
          60초 지남
        </button>
        <button
          type="button"
          onClick={() => setPlaying(!ticking)}
          aria-pressed={ticking}
          disabled={now >= END}
          className="btn tap-feedback min-h-11 text-label disabled:cursor-not-allowed disabled:opacity-50"
        >
          {ticking ? <Pause className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Play className="h-4 w-4 shrink-0" aria-hidden="true" />}
          {ticking ? "시계 멈춤" : "시계 흐르게"}
        </button>
        <button type="button" onClick={reset} className="btn tap-feedback min-h-11 text-label">
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          처음부터
        </button>
      </div>
      {future.length > 0 ? (
        <p className={`text-label leading-snug break-keep ${MUTED}`}>
          시간을 되감았어요. 회색 자국 {future.length}개는 아직 일어나지 않은 일이에요. 여기서 새로 누르면 그 뒤의 일은 지워져요.
        </p>
      ) : null}

      {/* 양쪽이 지금 들고 있는 것 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className={`flex min-w-0 flex-col gap-2 border-2 p-3 ${TINT.blue.border}`}>
          <p className={`flex items-center gap-1.5 text-label font-bold ${TINT.blue.text}`}>
            <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-keep">
              브라우저 캐시: <Term ko="사설 캐시" en="private cache" />
            </span>
          </p>
          {cache ? (
            <>
              <p className="font-mono text-label leading-relaxed break-all">
                /menus <span className={MUTED}>표식(ETag)</span> {ETAG[cache.price]}
                <br />
                아메리카노 <strong>{cache.price}</strong>
              </p>
              <div className="flex flex-col gap-1">
                <p className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-label">
                  <span className={`font-semibold ${left > 0 ? TINT.ok.text : TINT.amber.text}`}>{left > 0 ? "신선 (fresh): 그냥 써도 돼요" : "오래됨 (stale): 쓰기 전에 물어봐야 해요"}</span>
                  <span className="font-mono tabular-nums">
                    받은 지 {age}초 <span className={MUTED}>/ 60초</span>
                  </span>
                </p>
                <div className="h-2.5 w-full bg-surface-2 dark:bg-surface-2-dark" aria-hidden="true">
                  <div className={`h-full ${TINT.ok.solid}`} style={{ width: `${(left / MAX_AGE) * 100}%` }} />
                </div>
              </div>
            </>
          ) : (
            <p className={`border border-dashed border-line px-2 py-1 text-label dark:border-line-dark ${MUTED}`}>비어 있어요</p>
          )}
        </div>

        <div className={`flex min-w-0 flex-col gap-2 border-2 p-3 ${TINT.rust.border}`}>
          <p className={`flex items-center gap-1.5 text-label font-bold ${TINT.rust.text}`}>
            <Server className="h-4 w-4 shrink-0" aria-hidden="true" />
            서버 (카페 API)
          </p>
          <p className="font-mono text-label leading-relaxed break-all">
            /menus <span className={MUTED}>표식(ETag)</span> {ETAG[serverPrice]}
            <br />
            아메리카노 <strong>{serverPrice}</strong>
          </p>
          <button
            type="button"
            onClick={() => act("menu")}
            disabled={serverPrice === 4800}
            className="btn tap-feedback mt-auto min-h-11 self-start text-label disabled:cursor-not-allowed disabled:opacity-50"
          >
            {serverPrice === 4800 ? "값을 4800으로 바꿨어요" : "아메리카노 값을 4800으로 바꾸기"}
          </button>
        </div>
      </div>

      {/* 방금 누른 fetch */}
      <div aria-live="polite" className="flex min-w-0 flex-col gap-3">
        <p className={`text-body leading-relaxed break-keep ${last ? "font-semibold" : MUTED}`}>
          {last ? (
            <span className={`mr-1.5 rounded-sm px-1.5 py-0.5 text-label font-bold whitespace-nowrap ${ON_SOLID} ${TINT[OUTCOME[last.outcome].tint].solid}`}>
              {OUTCOME[last.outcome].name}
            </span>
          ) : null}
          {say}
        </p>
        {last ? (
          <>
            {last.outcome === "cache" ? (
              <NoMsg>요청이 나가지 않았어요. 오간 글자가 한 줄도 없어요.</NoMsg>
            ) : (
              <div className="grid min-w-0 grid-cols-1 gap-3">
                <Msg title="요청" dir="out" aside="curl로 재현한 원문(크롬은 User-Agent가 달라요)" text={request(last.sentEtag)} mark={["if-none-match:"]} />
                <Msg
                  title="응답"
                  dir="in"
                  text={last.outcome === "same" ? notModified(last.got) : full(last.got)}
                  status={last.outcome === "same" ? 304 : 200}
                  mark={["etag:", "cache-control:"]}
                  aside={last.outcome === "same" ? "본문 0바이트" : "본문 102바이트"}
                />
                <TermList
                  wide
                  items={[
                    { code: "cache-control", note: "캐시에게 내리는 지시를 싣는 헤더" },
                    { code: "max-age=60", ko: "디렉티브", en: "directive", note: "60초 동안 신선(fresh)하다는 지시" },
                    { code: "etag", en: "ETag (entity tag)", note: "내용에 붙인 표식. 이런 값을 검증자(validator)라고 해요" },
                    ...(last.sentEtag
                      ? [{ code: "If-None-Match", ko: "조건부 요청", en: "conditional request", note: "표식이 다를 때만 본문을 달라는 요청 헤더" }]
                      : []),
                  ]}
                />
              </div>
            )}
            <p className="text-label leading-relaxed break-keep">
              <span className={`font-bold ${MUTED}`}>JavaScript가 받은 것 </span>
              <C>res.status</C> 200, 아메리카노 {last.got}
              {last.outcome === "same" ? <span className={MUTED}> (304는 브라우저가 처리하고, 코드에는 저장해 둔 본문을 200으로 건네요)</span> : null}
              {last.outcome === "cache" ? <span className={MUTED}> (저장해 둔 본문 그대로)</span> : null}
            </p>
          </>
        ) : null}
      </div>

      <ServerLog lines={log} fresh={last && last.outcome !== "cache" ? log.length - 1 : undefined} empty="아직 서버에 도착한 요청이 없어요." />
    </SimPanel>
  );
}

function Key({ tint, children }: { tint: Tint; children: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-3.5 w-2 shrink-0 rounded-sm ${TINT[tint].solid}`} aria-hidden="true" />
      {children}
    </span>
  );
}
