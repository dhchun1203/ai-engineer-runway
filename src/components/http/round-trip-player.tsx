"use client";

// 1편: https://example.com/ 을 열 때 오가는 것을 세 기둥(브라우저, DNS, 서버) 사이의 편지로 본다.
// 시간은 위에서 아래로 흐르고, 띠의 높이가 그 단계에 든 시간이다(DNS만 너무 얇아 최소 높이를 준다.
// 정확한 비율은 맨 위 두 막대가 보여 준다).
//
// 시간과 글자는 2026-12-02 이 맥에서 직접 잰 값이다.
// - 시간: curl 8.7.1 --http1.1 -w 의 time_namelookup, time_connect, time_appconnect,
//   time_starttransfer 차이(DNS 3ms, TCP 40ms, TLS 52ms, 첫 바이트 45ms). 같은 연결로 한 번 더
//   보낸 두 번째 요청은 첫 바이트까지 47ms.
// - 글자: dig +noall +answer, curl -sv --http1.1 출력 그대로(TLS 단계 이름도 curl이 찍은 이름).
//   "한 번 더" 쪽의 curl 줄과 두 번째 응답은 curl -sv --http1.1 로 같은 주소를 두 번 준 출력이다.

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { BookOpen, Lock, Monitor, Pause, Play, Server } from "lucide-react";
import { MessageText, MUTED, SimPanel, StepNav } from "@/components/http/http-kit";
import { STAGE_TONE, type Stage } from "@/components/http/http-tones";

type Lane = "browser" | "dns" | "server";
type Msg = { title: string; dir?: "out" | "in"; text: string };
type Arrow = { from: Lane; to: Lane; label: string };
type Step = {
  key: Stage;
  name: string;
  ms: number;
  claim: string;
  msgs: Msg[];
  arrows: Arrow[];
  // "같은 연결로 한 번 더"일 때 이 단계가 하는 일. 없으면 처음과 같다.
  again?: { claim: string; msgs: Msg[] };
};

const REQUEST = "GET / HTTP/1.1\nHost: example.com\nUser-Agent: curl/8.7.1\nAccept: */*\n";

const STEPS: Step[] = [
  {
    key: "parse",
    name: "주소 풀기",
    ms: 0,
    claim: "아직 아무것도 안 나갔어요. 브라우저가 주소를 조각으로 가르기만 해요.",
    msgs: [
      {
        title: "브라우저 안에서",
        text: "스킴    https  (암호 걸기, 기본 포트 443)\n호스트  example.com\n경로    /",
      },
    ],
    arrows: [],
    again: {
      claim: "주소 풀기는 매번 해요. 브라우저 안의 일이라 시간이 거의 안 들어요.",
      msgs: [
        {
          title: "브라우저 안에서",
          text: "스킴    https  (암호 걸기, 기본 포트 443)\n호스트  example.com\n경로    /",
        },
      ],
    },
  },
  {
    key: "dns",
    name: "DNS",
    ms: 3,
    claim: "이름으로는 찾아갈 수 없어서, DNS 서버에 숫자 주소(IP)를 물어봐요.",
    msgs: [
      { title: "DNS 서버에 묻기", dir: "out", text: "example.com 의 A 레코드(IPv4 주소)는?" },
      {
        title: "답 (dig로 본 모양)",
        dir: "in",
        text: "example.com.\t159\tIN\tA\t104.20.23.154\nexample.com.\t159\tIN\tA\t172.66.147.243",
      },
    ],
    arrows: [
      { from: "browser", to: "dns", label: "IP 주소는?" },
      { from: "dns", to: "browser", label: "IP 두 개" },
    ],
    again: {
      claim: "건너뛰어요. 방금 받은 답을 159초 동안 기억해 둬요(답의 159가 그 시간이에요).",
      msgs: [],
    },
  },
  {
    key: "tcp",
    name: "TCP 연결",
    ms: 40,
    claim: "주소를 알았으니 그 컴퓨터의 443번 창구와 선을 이어요. 세 번 주고받는 악수예요.",
    msgs: [
      { title: "SYN", dir: "out", text: "172.66.147.243:443, 연결해도 될까요?" },
      { title: "SYN-ACK", dir: "in", text: "좋아요. 그쪽도 받을 준비 됐죠?" },
      { title: "ACK", dir: "out", text: "네, 시작해요." },
      { title: "curl이 찍은 줄", text: "* Connected to example.com (172.66.147.243) port 443" },
    ],
    arrows: [
      { from: "browser", to: "server", label: "SYN" },
      { from: "server", to: "browser", label: "SYN-ACK" },
      { from: "browser", to: "server", label: "ACK" },
    ],
    again: {
      claim: "건너뛰어요. 앞 응답의 Connection: keep-alive 덕에 선이 아직 이어져 있어요.",
      msgs: [
        {
          title: "curl이 찍은 줄 (첫 응답 뒤, 두 번째 요청 앞)",
          text: "* Connection #0 to host example.com left intact\n* Re-using existing connection with host example.com",
        },
      ],
    },
  },
  {
    key: "tls",
    name: "TLS 악수",
    ms: 52,
    claim: "https라서 엿듣지 못하게 암호를 맞춰요. 서버는 인증서로 \"내가 진짜 example.com\"이라고 보여 줘요.",
    msgs: [
      { title: "Client hello", dir: "out", text: "이런 암호 방식들을 쓸 수 있어요." },
      {
        title: "Server hello, Certificate, Finished",
        dir: "in",
        text: "이 방식으로 하죠.\n인증서: subject: CN=example.com\n        issuer: C=US; O=SSL Corporation; CN=Cloudflare TLS Issuing ECC CA 3",
      },
      { title: "Finished", dir: "out", text: "확인했어요. 이제부터 암호로 말해요." },
      { title: "curl이 찍은 줄", text: "* SSL connection using TLSv1.3 / AEAD-CHACHA20-POLY1305-SHA256" },
    ],
    arrows: [
      { from: "browser", to: "server", label: "Client hello" },
      { from: "server", to: "browser", label: "Server hello, 인증서" },
      { from: "browser", to: "server", label: "Finished" },
    ],
    again: {
      claim: "건너뛰어요. 이어진 선에 맞춰 둔 암호를 그대로 써요.",
      msgs: [],
    },
  },
  {
    key: "http",
    name: "요청과 응답",
    ms: 45,
    claim: "드디어 HTTP예요. 글자로 된 요청 한 통을 보내고 글자로 된 응답 한 통을 받아요.",
    msgs: [
      { title: "요청", dir: "out", text: REQUEST },
      {
        title: "응답",
        dir: "in",
        text:
          "HTTP/1.1 200 OK\nDate: Wed, 02 Dec 2026 08:13:31 GMT\nContent-Type: text/html; charset=utf-8\nTransfer-Encoding: chunked\nConnection: keep-alive\nServer: cloudflare\nlast-modified: Tue, 01 Dec 2026 18:03:11 GMT\nallow: GET, HEAD\nAccept-Ranges: bytes\nAge: 7\ncf-cache-status: HIT\nCF-RAY: a638df6dff3ce37e-NRT\nalt-svc: h3=\":443\"; ma=86400\n\n<!doctype html><html lang=en><head><meta charset=utf-8>...(본문 577바이트)",
      },
    ],
    arrows: [
      { from: "browser", to: "server", label: "GET / HTTP/1.1" },
      { from: "server", to: "browser", label: "HTTP/1.1 200 OK" },
    ],
    again: {
      claim: "준비 없이 바로 HTTP예요. 이어 둔 선 위로 같은 요청을 한 번 더 보내요.",
      msgs: [
        { title: "요청 (첫 번째와 글자까지 같아요)", dir: "out", text: REQUEST },
        {
          title: "응답",
          dir: "in",
          text:
            "HTTP/1.1 200 OK\nDate: Wed, 02 Dec 2026 09:34:53 GMT\nContent-Type: text/html; charset=utf-8\nTransfer-Encoding: chunked\nConnection: keep-alive\nServer: cloudflare\nlast-modified: Tue, 01 Dec 2026 18:03:11 GMT\nallow: GET, HEAD\nAccept-Ranges: bytes\nAge: 7\ncf-cache-status: HIT\nCF-RAY: a63956a19e95e742-NRT\nalt-svc: h3=\":443\"; ma=86400",
        },
      ],
    },
  },
];

const AGAIN_HTTP_MS = 47;
const SERVER_IP = "172.66.147.243";

type Mode = "first" | "again";

// ---- 시간 계산 -------------------------------------------------------------------------------

// 단계가 끝나는 시각(ms). "한 번 더"에서는 준비 세 단계가 0ms에 끝난다(건너뜀).
function stepEnds(mode: Mode): number[] {
  let sum = 0;
  return STEPS.map((s) => {
    if (mode === "again") {
      sum += s.key === "http" ? AGAIN_HTTP_MS : 0;
    } else {
      sum += s.ms;
    }
    return sum;
  });
}

// ---- 그림 배치 -------------------------------------------------------------------------------

// 세 기둥의 가로 위치(%). 서버를 오른쪽 끝에서 조금 떼어야 휴대폰에서 머리글이 안 넘친다.
const LANE_X: Record<Lane, number> = { browser: 12, dns: 36, server: 80 };
const PX_PER_MS = 2.2;
const MIN_BAND = 64; // DNS 3ms는 7px밖에 안 돼서 편지 두 통이 들어갈 만큼 늘린다
const SKIP_BAND = 44; // "한 번 더"에서 건너뛴 준비 세 단계
const PAD_TOP = 6;
const PAD_BOTTOM = 10;

type Band = {
  keys: Stage[]; // 이 띠가 맡은 단계(건너뜀 띠는 셋)
  label: string;
  ms: number;
  t0: number;
  t1: number;
  y0: number;
  y1: number;
  skipped?: boolean;
};

type PlacedArrow = Arrow & { stage: Stage; t0: number; t1: number; y0: number; y1: number };

function layout(mode: Mode) {
  const bands: Band[] = [];
  let y = PAD_TOP;
  let t = 0;
  if (mode === "again") {
    bands.push({ keys: ["dns", "tcp", "tls"], label: "준비", ms: 0, t0: 0, t1: 0, y0: y, y1: y + SKIP_BAND, skipped: true });
    y += SKIP_BAND;
  }
  for (const s of STEPS) {
    if (s.key === "parse") continue;
    if (mode === "again" && s.key !== "http") continue;
    const ms = mode === "again" ? AGAIN_HTTP_MS : s.ms;
    const h = Math.max(MIN_BAND, ms * PX_PER_MS);
    bands.push({ keys: [s.key], label: s.key === "http" ? "HTTP" : s.name.split(" ")[0], ms, t0: t, t1: t + ms, y0: y, y1: y + h });
    y += h;
    t += ms;
  }
  const height = y + PAD_BOTTOM;

  // 띠 안에서 편지를 고르게 나눈다. 한 통이 띠 시간의 1/n을 쓴다.
  const arrows: PlacedArrow[] = [];
  for (const b of bands) {
    if (b.skipped) continue;
    const step = STEPS.find((s) => s.key === b.keys[0])!;
    const n = step.arrows.length;
    const inner = 10;
    const slot = (b.y1 - b.y0 - inner * 2) / n;
    step.arrows.forEach((a, k) => {
      arrows.push({
        ...a,
        stage: step.key,
        t0: b.t0 + ((b.t1 - b.t0) * k) / n,
        t1: b.t0 + ((b.t1 - b.t0) * (k + 1)) / n,
        y0: b.y0 + inner + slot * k + 4,
        y1: b.y0 + inner + slot * (k + 1) - 4,
      });
    });
  }
  return { bands, arrows, height };
}

// 시각 t가 그림에서 어느 높이인지. 띠마다 높이를 늘렸을 수 있어서 띠 안에서만 비례한다.
function yAt(bands: Band[], t: number): number {
  const live = bands.filter((b) => !b.skipped);
  if (t <= 0) return live[0]?.y0 ?? PAD_TOP;
  for (const b of live) {
    if (t <= b.t1) return b.y0 + ((b.y1 - b.y0) * (t - b.t0)) / Math.max(1e-6, b.t1 - b.t0);
  }
  return live[live.length - 1].y1;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// ---- 부품 ------------------------------------------------------------------------------------

export function RoundTripPlayer() {
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [mode, setMode] = useState<Mode>("first");
  const [i, setI] = useState(0);
  const [t, setT] = useState(0); // 그림이 보여 주는 시각(ms). 단계를 넘기면 이 값이 미끄러진다
  const [playing, setPlaying] = useState(false);
  const raf = useRef<number | null>(null);
  const timer = useRef<number | null>(null);
  const tRef = useRef(0);
  tRef.current = t;

  const ends = stepEnds(mode);
  const total = ends[ends.length - 1];
  const { bands, arrows, height } = layout(mode);
  const step = STEPS[i];
  const view = mode === "again" && step.again ? step.again : { claim: step.claim, msgs: step.msgs };

  const cancel = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    if (timer.current !== null) window.clearTimeout(timer.current);
    raf.current = null;
    timer.current = null;
  }, []);
  useEffect(() => cancel, [cancel]);

  // 단계 넘기기: 시각을 그 단계 끝으로 0.5초 동안 미끄러뜨린다(움직임 줄이기면 바로 이동).
  const goTo = useCallback(
    (next: number, nextMode: Mode = mode) => {
      cancel();
      setPlaying(false);
      setI(next);
      const target = stepEnds(nextMode)[next];
      if (reduce) {
        setT(target);
        return;
      }
      const from = tRef.current;
      const start = performance.now();
      const tick = (now: number) => {
        const p = clamp01((now - start) / 500);
        const eased = 1 - Math.pow(1 - p, 3);
        setT(from + (target - from) * eased);
        raf.current = p < 1 ? requestAnimationFrame(tick) : null;
      };
      raf.current = requestAnimationFrame(tick);
    },
    [cancel, mode, reduce],
  );

  const switchMode = (m: Mode) => {
    if (m === mode) return;
    cancel();
    setPlaying(false);
    setMode(m);
    setI(0);
    setT(0);
  };

  // 50배 느리게 재생: 1ms를 50ms로 늘려 처음부터 끝까지 흘린다. 앞의 1초는 "주소 풀기"다.
  // 움직임 줄이기를 켠 기기에서는 미끄러지지 않고 1.4초마다 한 단계씩 넘어간다.
  const play = () => {
    if (playing) {
      cancel();
      setPlaying(false);
      return;
    }
    cancel();
    setPlaying(true);
    if (reduce) {
      let k = 0;
      setI(0);
      setT(0);
      const next = () => {
        k += 1;
        if (k >= STEPS.length) {
          setPlaying(false);
          timer.current = null;
          return;
        }
        setI(k);
        setT(ends[k]);
        timer.current = window.setTimeout(next, 1400);
      };
      timer.current = window.setTimeout(next, 1400);
      return;
    }
    const SLOW = 50;
    const PRE = 20; // 주소 풀기에 보여 줄 시간(ms 단위, 재생에서는 1초)
    const start = performance.now();
    const tick = (now: number) => {
      const tt = (now - start) / SLOW - PRE;
      const clamped = Math.min(total, tt);
      setT(Math.max(0, clamped));
      // 지금 시각이 들어 있는 단계. 건너뛴 단계(끝 시각 0)는 재생 중에 고르지 않는다.
      let k = 0;
      if (tt >= 0) {
        k = STEPS.findIndex((s, idx) => idx > 0 && ends[idx] > 0 && clamped <= ends[idx]);
        if (k < 0) k = STEPS.length - 1;
      }
      setI(k);
      if (tt < total) {
        raf.current = requestAnimationFrame(tick);
      } else {
        raf.current = null;
        setPlaying(false);
      }
    };
    raf.current = requestAnimationFrame(tick);
  };

  const dnsKnown = mode === "again" || t >= ends[1] - 1e-6;
  const tcpState: "none" | "joining" | "up" =
    mode === "again" ? "up" : t >= ends[2] - 1e-6 ? "up" : t > ends[1] + 1e-6 ? "joining" : "none";
  const tlsUp = mode === "again" || t >= ends[3] - 1e-6;
  const activeKey = step.key;
  const nowY = yAt(bands, t);

  return (
    <SimPanel label="한 바퀴 재생기: https://example.com/ 을 열 때">
      {/* 두 경우를 같은 눈금으로 견준 막대. 누르면 그 경우를 아래에서 재생한다. */}
      <div className="flex flex-col gap-2" role="group" aria-label="첫 접속과 두 번째 요청 고르기">
        {(["first", "again"] as const).map((m) => {
          const on = mode === m;
          const segs: { key: Stage; ms: number; t0: number }[] =
            m === "first"
              ? (() => {
                  let acc = 0;
                  return STEPS.filter((s) => s.ms > 0).map((s) => {
                    const seg = { key: s.key, ms: s.ms, t0: acc };
                    acc += s.ms;
                    return seg;
                  });
                })()
              : [{ key: "http", ms: AGAIN_HTTP_MS, t0: 0 }];
          const sum = segs.reduce((a, s) => a + s.ms, 0);
          return (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              aria-pressed={on}
              className={`tap-feedback flex min-h-11 w-full flex-col gap-1.5 rounded-md border-2 px-3 py-2 text-left ${
                on ? "border-foreground dark:border-foreground-dark" : "border-line dark:border-line-dark"
              }`}
            >
              <span className="flex w-full items-baseline justify-between gap-2 text-label">
                <span className={`font-bold ${on ? "" : MUTED}`}>{m === "first" ? "처음 열 때" : "같은 연결로 한 번 더"}</span>
                <span className={`font-mono font-semibold tabular-nums ${on ? "" : MUTED}`}>{sum}ms</span>
              </span>
              <span className="flex h-3 w-full overflow-hidden rounded-sm bg-surface-2 dark:bg-surface-2-dark" aria-hidden="true">
                {segs.map((s) => (
                  <span
                    key={s.key}
                    className={`h-full min-w-1 transition-opacity duration-300 ${STAGE_TONE[s.key].solid} ${
                      !on ? "opacity-30" : t > s.t0 + 1e-6 ? "opacity-100" : "opacity-25"
                    }`}
                    style={{ width: `${(s.ms / 140) * 100}%` }}
                  />
                ))}
                {m === "again" ? (
                  <span
                    className={`h-full border-y border-r border-dashed border-line dark:border-line-dark ${on ? "" : "opacity-30"}`}
                    style={{ width: `${((140 - AGAIN_HTTP_MS) / 140) * 100}%` }}
                  />
                ) : null}
              </span>
            </button>
          );
        })}
        <ul className={`flex flex-wrap gap-x-3 gap-y-0.5 text-label tabular-nums ${MUTED}`} aria-label="단계별 시간">
          {STEPS.filter((s) => s.ms > 0).map((s) => (
            <li key={s.key} className="flex items-center gap-1">
              <span className={`inline-block h-2.5 w-2.5 rounded-sm ${STAGE_TONE[s.key].solid}`} aria-hidden="true" />
              {s.key === "http" ? "HTTP" : s.name.split(" ")[0]} {mode === "again" ? (s.key === "http" ? AGAIN_HTTP_MS : 0) : s.ms}ms
            </li>
          ))}
        </ul>
      </div>

      {/* 단계 칩 */}
      <ol className="grid grid-cols-5 gap-1" aria-label="단계">
        {STEPS.map((s, idx) => {
          const skipped = mode === "again" && s.key !== "parse" && s.key !== "http";
          const current = idx === i;
          return (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => goTo(idx)}
                aria-current={current ? "step" : undefined}
                className={`tap-feedback relative flex min-h-11 w-full flex-col items-center justify-center overflow-hidden rounded-md border px-0.5 pt-2 pb-1 text-center text-label leading-tight font-semibold break-keep ${
                  current
                    ? "border-foreground bg-foreground text-surface dark:border-foreground-dark dark:bg-foreground-dark dark:text-background-dark"
                    : idx < i
                      ? "border-line bg-surface-2 dark:border-line-dark dark:bg-surface-2-dark"
                      : `border-line dark:border-line-dark ${MUTED}`
                }`}
              >
                <span className={`absolute inset-x-0 top-0 h-1 ${STAGE_TONE[s.key].solid}`} aria-hidden="true" />
                <span className={skipped ? "line-through decoration-2" : ""}>{s.name}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* 시퀀스 그림 */}
      <div className="flex flex-col gap-1" aria-hidden="true">
        <div className={`flex items-baseline justify-between gap-2 text-label tabular-nums ${MUTED}`}>
          <span>
            여기까지 <span className="font-mono font-semibold text-foreground dark:text-foreground-dark">{Math.round(t)}ms</span>
            {playing && !reduce ? " (50배 느리게)" : ""}
          </span>
          <span>첫 바이트까지 {total}ms</span>
        </div>

        {/* 기둥 머리글 */}
        <div className="relative ml-11 h-14">
          {(
            [
              { lane: "browser", name: "브라우저", sub: "내 맥", Icon: Monitor },
              { lane: "dns", name: "DNS", sub: "전화번호부", Icon: BookOpen },
              { lane: "server", name: "example.com", sub: dnsKnown ? SERVER_IP : "IP 모름", Icon: Server },
            ] as const
          ).map(({ lane, name, sub, Icon }) => {
            const lit =
              (lane === "browser" && activeKey === "parse") ||
              (lane === "dns" && activeKey === "dns" && mode === "first");
            return (
              <div
                key={lane}
                className="absolute top-0 flex -translate-x-1/2 flex-col items-center whitespace-nowrap"
                style={{ left: `${LANE_X[lane]}%` }}
              >
                <span
                  className={`flex items-center gap-1 rounded-sm border-2 px-1.5 py-0.5 text-label font-bold ${
                    lit
                      ? "border-foreground bg-foreground text-surface dark:border-foreground-dark dark:bg-foreground-dark dark:text-background-dark"
                      : "border-foreground bg-surface dark:border-foreground-dark dark:bg-surface-dark"
                  } ${lane === "dns" && mode === "again" ? "opacity-40" : ""}`}
                >
                  <Icon className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true" />
                  {name}
                </span>
                <span
                  className={`mt-0.5 text-label leading-tight ${
                    lane === "server" && dnsKnown ? `font-mono ${STAGE_TONE.dns.text}` : MUTED
                  }`}
                >
                  {sub}
                </span>
              </div>
            );
          })}
        </div>

        {/* 연결 선: 없음 → 잇는 중 → TCP 선 → TLS 자물쇠 */}
        <div className="relative ml-11 h-9">
          <div
            className={`absolute top-1/2 -translate-y-1/2 transition-colors duration-300 ${
              tcpState === "none"
                ? "border-t-2 border-dashed border-line dark:border-line-dark"
                : tcpState === "joining"
                  ? `border-t-2 border-dashed ${STAGE_TONE.tcp.border}`
                  : `border-t-4 ${tlsUp ? STAGE_TONE.tls.border : STAGE_TONE.tcp.border}`
            }`}
            style={{ left: `${LANE_X.browser}%`, right: `${100 - LANE_X.server}%` }}
          />
          <span
            className={`absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-sm border bg-surface px-1.5 py-0.5 text-label font-semibold whitespace-nowrap dark:bg-surface-dark ${
              tcpState === "none"
                ? `border-line dark:border-line-dark ${MUTED}`
                : tlsUp
                  ? `${STAGE_TONE.tls.border} ${STAGE_TONE.tls.text}`
                  : `${STAGE_TONE.tcp.border} ${STAGE_TONE.tcp.text}`
            }`}
            style={{ left: `${(LANE_X.browser + LANE_X.server) / 2 + 4}%` }}
          >
            {tlsUp ? <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
            {tcpState === "none" ? "아직 선 없음" : tcpState === "joining" ? "선 잇는 중" : tlsUp ? "선 + 암호" : "TCP 선"}
          </span>
        </div>

        <div className="flex">
          {/* 띠 이름(왼쪽 여백) */}
          <div className="relative w-11 shrink-0" style={{ height }}>
            {bands.map((b) => {
              const key = b.keys[0];
              const on = b.keys.includes(activeKey);
              return (
                <div
                  key={b.label}
                  className="absolute left-0 flex w-11 -translate-y-1/2 flex-col pr-1 leading-tight"
                  style={{ top: (b.y0 + b.y1) / 2 }}
                >
                  <span className={`text-label font-bold ${b.skipped ? MUTED : STAGE_TONE[key].text} ${on ? "" : "opacity-60"}`}>
                    {b.skipped ? "준비" : b.label}
                  </span>
                  <span className={`font-mono text-label tabular-nums ${MUTED}`}>{b.skipped ? "0ms" : `${b.ms}ms`}</span>
                </div>
              );
            })}
          </div>

          <div className="min-w-0 flex-1">
            <svg width="100%" height={height} className="block overflow-visible">
              <defs>
                {(["dns", "tcp", "tls", "http"] as const).map((k) => (
                  <marker
                    key={k}
                    id={`${uid}-${k}`}
                    viewBox="0 0 10 10"
                    refX="10"
                    refY="5"
                    markerWidth="10"
                    markerHeight="10"
                    markerUnits="userSpaceOnUse"
                    orient="auto"
                  >
                    <path d="M0 0L10 5L0 10z" className={STAGE_TONE[k].fill} />
                  </marker>
                ))}
              </defs>

              {/* 띠: 지금 단계는 옅게 칠하고, 띠 사이에 가는 구분선 */}
              {bands.map((b) => {
                const on = b.keys.includes(activeKey);
                return (
                  <g key={b.label}>
                    {on ? (
                      <rect
                        x="0"
                        y={b.y0}
                        width="100%"
                        height={b.y1 - b.y0}
                        className={b.skipped ? "fill-surface-2 dark:fill-surface-2-dark" : STAGE_TONE[b.keys[0]].band}
                      />
                    ) : null}
                    <line x1="0" x2="100%" y1={b.y1} y2={b.y1} className="stroke-line dark:stroke-line-dark" strokeWidth="1" strokeDasharray="3 4" />
                  </g>
                );
              })}

              {/* 기둥(생명선). DNS 기둥은 DNS 띠까지만 */}
              <line x1={`${LANE_X.browser}%`} x2={`${LANE_X.browser}%`} y1="0" y2={height} className="stroke-foreground dark:stroke-foreground-dark" strokeWidth="2" />
              <line x1={`${LANE_X.server}%`} x2={`${LANE_X.server}%`} y1="0" y2={height} className="stroke-foreground dark:stroke-foreground-dark" strokeWidth="2" />
              {mode === "first" ? (
                <line x1={`${LANE_X.dns}%`} x2={`${LANE_X.dns}%`} y1="0" y2={bands[0].y1} className="stroke-foreground dark:stroke-foreground-dark" strokeWidth="2" strokeDasharray="5 4" />
              ) : null}

              {/* 건너뛴 준비 */}
              {bands
                .filter((b) => b.skipped)
                .map((b) => (
                  <text
                    key="skip"
                    x={`${(LANE_X.browser + LANE_X.server) / 2}%`}
                    y={(b.y0 + b.y1) / 2 + 4}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="700"
                    className="fill-badge-neutral-text stroke-surface dark:fill-badge-neutral-text-dark dark:stroke-surface-dark"
                    strokeWidth="4"
                    paintOrder="stroke"
                  >
                    DNS, TCP, TLS 건너뜀
                  </text>
                ))}

              {/* 편지 */}
              {arrows.map((a, k) => {
                const p = clamp01((t - a.t0) / (a.t1 - a.t0));
                if (p <= 0) return null;
                const x1 = LANE_X[a.from];
                const x2 = LANE_X[a.to];
                const tipX = x1 + (x2 - x1) * p;
                const tipY = a.y0 + (a.y1 - a.y0) * p;
                const past = a.stage !== activeKey;
                const toDns = a.from === "dns" || a.to === "dns";
                // DNS 편지 이름은 DNS 기둥 오른쪽 빈자리에, 나머지는 선 한가운데 위에 둔다.
                const lx = toDns ? LANE_X.dns + 2.5 : (x1 + x2) / 2;
                const ly = toDns ? (a.y0 + a.y1) / 2 + 4 : (a.y0 + a.y1) / 2 - 5;
                return (
                  <g key={k} className={`transition-opacity duration-300 ${past ? "opacity-40" : ""}`}>
                    <line
                      x1={`${x1}%`}
                      y1={a.y0}
                      x2={`${tipX}%`}
                      y2={tipY}
                      className={STAGE_TONE[a.stage].stroke}
                      strokeWidth="2.5"
                      markerEnd={p >= 1 ? `url(#${uid}-${a.stage})` : undefined}
                    />
                    {p < 1 ? <circle cx={`${tipX}%`} cy={tipY} r="5" className={STAGE_TONE[a.stage].fill} /> : null}
                    <text
                      x={`${lx}%`}
                      y={ly}
                      textAnchor={toDns ? "start" : "middle"}
                      fontSize="12.5"
                      fontWeight="700"
                      className={`${STAGE_TONE[a.stage].fill} stroke-surface dark:stroke-surface-dark ${toDns ? "" : "font-mono"}`}
                      strokeWidth="4"
                      strokeLinejoin="round"
                      paintOrder="stroke"
                    >
                      {a.label}
                    </text>
                  </g>
                );
              })}

              {/* 재생 중 지금 시각 */}
              {playing && !reduce ? (
                <line x1="0" x2="100%" y1={nowY} y2={nowY} className="stroke-foreground dark:stroke-foreground-dark" strokeWidth="1" strokeDasharray="2 3" />
              ) : null}
            </svg>
          </div>
        </div>
      </div>

      {/* 지금 단계의 설명과 오가는 글자 그대로 */}
      <div className="flex flex-col gap-3">
        <p className="flex items-start gap-2 text-body leading-relaxed font-semibold break-keep" aria-live="polite">
          <span className={`mt-1.5 inline-block h-3 w-3 shrink-0 rounded-sm ${STAGE_TONE[step.key].solid}`} aria-hidden="true" />
          <span>{view.claim}</span>
        </p>
        {view.msgs.map((m, idx) => (
          <MessageText key={`${mode}-${step.key}-${idx}`} title={m.title} dir={m.dir} stage={m.dir ? step.key : undefined}>
            {m.text}
          </MessageText>
        ))}
      </div>

      <StepNav
        i={i}
        count={STEPS.length}
        onChange={(n) => goTo(n)}
        lead={
          <button type="button" onClick={play} aria-pressed={playing} className="btn tap-feedback min-h-11 text-label">
            {playing ? <Pause className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Play className="h-4 w-4 shrink-0" aria-hidden="true" />}
            {playing ? "멈춤" : reduce ? "차례로 보기" : "50배 느리게 재생"}
          </button>
        }
      />
    </SimPanel>
  );
}
