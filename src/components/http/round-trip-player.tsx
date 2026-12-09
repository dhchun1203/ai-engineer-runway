"use client";

// 1편: https://example.com/ 을 열 때 오가는 편지를 한 통씩 보내 본다.
// 세 기둥(브라우저, DNS, 서버) 사이로 편지가 날아가고, 시간은 위에서 아래로 흐른다.
// - "다음"을 한 번 누르면 편지 한 통이 가고, 옆(휴대폰은 아래) 칸에 그 편지 한 통만 열린다.
//   그래서 화살표 하나와 글 하나가 늘 짝이다.
// - 띠의 높이가 그 단계에 든 시간이다. DNS(3ms)만 너무 얇아서 최소 높이를 줬고, 정확한 비율은
//   맨 위 두 막대가 보여 준다. 띠 안에서 편지를 고르게 나눈 것은 그림을 위한 배치다. 그래서
//   시간 숫자는 단계가 끝날 때만 올린다(편지 한 통마다의 시간은 잰 적이 없다).
// - TCP가 끝나면 두 기둥 사이가 파랗게(선이 이어짐), TLS가 끝나면 초록으로(암호가 걸림) 칠해진다.
//   그 뒤의 편지는 그 색 위로 다닌다.
// - 편지마다 "오간 글자 그대로"인지 "뜻을 풀어 쓴 말"인지 표시한다. 사람이 읽을 수 있는 글자로
//   오가는 건 마지막 HTTP 두 통뿐이라는 게 이 편의 요점이라서다.
//
// 시간과 글자는 2026-12-02 이 맥에서 직접 잰 값이다.
// - 시간: curl 8.7.1 --http1.1 -w 의 time_namelookup, time_connect, time_appconnect,
//   time_starttransfer 차이(DNS 3ms, TCP 40ms, TLS 52ms, 첫 바이트 45ms). 같은 연결로 한 번 더
//   보낸 두 번째 요청은 첫 바이트까지 47ms.
// - 글자: dig +noall +answer, curl -sv --http1.1 출력 그대로. TLS 메시지 이름은 RFC 8446 표기
//   (ClientHello, ServerHello, Certificate, Finished)로 적는다. curl은 "Client hello"처럼 띄어 찍는다.
// - 편지마다 terms로 그 편지의 조각을 부르는 공식 명칭을 붙인다(원문 글자는 그대로 두고 아래에 적는다).
//   "한 번 더" 쪽의 curl 줄과 두 번째 응답은 curl -sv --http1.1 로 같은 주소를 두 번 준 출력이다.

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, BookOpen, Lock, Monitor, Pause, Play, RotateCcw, Server } from "lucide-react";
import { MUTED, SimPanel } from "@/components/http/http-kit";
import { TermList, type TermItem } from "@/components/http/http-term";
import { STAGE_TONE, type Stage } from "@/components/http/http-tones";

type Lane = "browser" | "dns" | "server";
// raw = 실제로 오간 글자, gist = 사람 말로 풀어 쓴 뜻, tool = 도구(dig)가 보여 준 모양
type Kind = "raw" | "gist" | "tool";
type Letter = { from: Lane; to: Lane; label: string; title: string; kind: Kind; text: string; terms?: TermItem[] };
type Step = {
  key: Stage;
  name: string;
  short: string;
  ms: number;
  claim: string;
  letters: Letter[];
  // 그 단계가 끝났을 때 curl이 찍은 줄
  note?: string;
  // "한 번 더"에서 이 단계를 건너뛰는 까닭
  skip?: string;
};

const LANE_NAME: Record<Lane, string> = { browser: "브라우저", dns: "DNS", server: "서버" };
const KIND_NAME: Record<Kind, string> = {
  raw: "오간 글자 그대로",
  gist: "뜻을 풀어 쓴 말",
  tool: "dig가 보여 준 모양",
};

const REQUEST = "GET / HTTP/1.1\nHost: example.com\nUser-Agent: curl/8.7.1\nAccept: */*\n";
const PARSED = "scheme  https\nhost    example.com\nport    443\npath    /";
const PARSED_TERMS: TermItem[] = [
  { ko: "스킴", en: "scheme", note: "https라서 암호를 걸어요" },
  { ko: "호스트", en: "host", note: "DNS에 물어볼 이름" },
  { ko: "포트", en: "port", note: "주소에 없어서 https의 기본 포트(default port) 443" },
  { ko: "경로", en: "path", note: "서버 안에서 달라는 것" },
];
const REQUEST_TERMS: TermItem[] = [
  { where: "첫 줄", ko: "요청줄", en: "request line", note: "method, request-target, HTTP-version" },
  { where: "그 아래", ko: "헤더 필드", en: "header fields", note: "field name: field value" },
];
const RESPONSE_TERMS: TermItem[] = [
  { where: "첫 줄", ko: "상태줄", en: "status line", note: "HTTP-version, status code, reason phrase" },
  { where: "그 아래", ko: "헤더 필드", en: "header fields", note: "field name: field value" },
];

const STEPS: Step[] = [
  {
    key: "parse",
    name: "주소 풀기",
    short: "주소",
    ms: 0,
    claim: "아직 아무것도 안 나갔어요. 브라우저가 주소를 조각으로 가르기만 해요.",
    letters: [],
  },
  {
    key: "dns",
    name: "DNS",
    short: "DNS",
    ms: 3,
    claim: "이름으로는 찾아갈 수 없어서, DNS 서버에 숫자 주소(IP)를 물어봐요.",
    letters: [
      { from: "browser", to: "dns", label: "IP 주소는?", title: "DNS 서버에 묻기", kind: "gist", text: "example.com 의 A 레코드(IPv4 주소)는?",
        terms: [
          { ko: "DNS 질의", en: "DNS query", note: "이름을 주고 레코드를 묻는 편지" },
          { ko: "리졸버", en: "resolver", note: "대신 찾아서 답해 주는 DNS 서버" },
        ],
      },
      {
        from: "dns",
        to: "browser",
        label: "IP 두 개",
        title: "답",
        kind: "tool",
        text: "example.com.\t159\tIN\tA\t104.20.23.154\nexample.com.\t159\tIN\tA\t172.66.147.243",
        terms: [{ ko: "리소스 레코드", en: "resource record", note: "답 한 줄. 칸은 왼쪽부터 NAME, TTL, CLASS, TYPE, RDATA" }],
      },
    ],
    skip: "방금 받은 답을 159초 동안 기억해 둬요(답의 TTL 159가 그 시간이에요).",
  },
  {
    key: "tcp",
    name: "TCP 연결",
    short: "TCP",
    ms: 40,
    claim: "주소를 알았으니 그 컴퓨터의 443번 창구와 선을 이어요. 세 번 주고받는 악수(3-way handshake)예요.",
    letters: [
      { from: "browser", to: "server", label: "SYN", title: "SYN", kind: "gist", text: "172.66.147.243:443, 연결해도 될까요?", terms: [{ en: "SYN", note: "synchronize. 연결을 열자는 신호" }] },
      { from: "server", to: "browser", label: "SYN-ACK", title: "SYN-ACK", kind: "gist", text: "좋아요. 그쪽도 받을 준비 됐죠?", terms: [{ en: "SYN-ACK", note: "받았다는 확인(acknowledgment)과 나도 열자는 신호를 한 통에" }] },
      { from: "browser", to: "server", label: "ACK", title: "ACK", kind: "gist", text: "네, 시작해요.",
        terms: [
          { en: "ACK", note: "acknowledgment. 받았다는 확인" },
          { en: "3-way handshake", note: "SYN, SYN-ACK, ACK 세 통을 묶어 부르는 이름" },
        ],
      },
    ],
    note: "* Connected to example.com (172.66.147.243) port 443",
    skip: "앞 응답의 Connection: keep-alive 덕에 선이 아직 이어져 있어요(지속 연결, persistent connection).",
  },
  {
    key: "tls",
    name: "TLS 악수",
    short: "TLS",
    ms: 52,
    claim: "https라서 엿듣지 못하게 암호를 맞춰요(TLS 핸드셰이크, TLS handshake). 서버는 인증서로 \"내가 진짜 example.com\"이라고 보여 줘요.",
    letters: [
      {
        from: "browser",
        to: "server",
        label: "ClientHello",
        title: "ClientHello",
        kind: "gist",
        text: "이런 암호 방식들을 쓸 수 있어요.",
        terms: [
          { en: "ClientHello", note: "TLS 핸드셰이크의 첫 메시지" },
          { ko: "암호 스위트", en: "cipher suite", note: "쓸 수 있는 암호 방식 묶음" },
          { en: "SNI (Server Name Indication)", note: "가려는 사이트 이름 example.com을 적는 칸" },
        ],
      },
      {
        from: "server",
        to: "browser",
        label: "ServerHello, 인증서",
        title: "ServerHello, Certificate, Finished",
        kind: "gist",
        text: "이 방식으로 하죠.\n인증서: subject: CN=example.com\n        issuer: C=US; O=SSL Corporation; CN=Cloudflare TLS Issuing ECC CA 3",
        terms: [
          { en: "ServerHello", note: "고른 암호 스위트(cipher suite)를 알리는 메시지" },
          { ko: "인증서", en: "Certificate", note: "서버가 누구인지 증명하는 문서" },
          { code: "subject", ko: "주체", note: "인증서의 주인" },
          { code: "issuer", ko: "발급자", note: "인증서를 내준 기관" },
          { code: "CN", en: "Common Name", note: "이름을 적는 칸" },
        ],
      },
      {
        from: "browser",
        to: "server",
        label: "Finished",
        title: "Finished",
        kind: "gist",
        text: "확인했어요. 이제부터 암호로 말해요.",
        terms: [
          { en: "Finished", note: "핸드셰이크를 마친다는 메시지" },
          { ko: "TLS 핸드셰이크", en: "TLS handshake", note: "ClientHello부터 Finished까지를 묶어 부르는 이름" },
        ],
      },
    ],
    note: "* SSL connection using TLSv1.3 / AEAD-CHACHA20-POLY1305-SHA256",
    skip: "이어진 선에 맞춰 둔 암호를 그대로 써요.",
  },
  {
    key: "http",
    name: "요청과 응답",
    short: "HTTP",
    ms: 45,
    claim: "드디어 HTTP예요. 글자로 된 요청 한 통을 보내고 글자로 된 응답 한 통을 받아요.",
    letters: [
      { from: "browser", to: "server", label: "GET / HTTP/1.1", title: "요청", kind: "raw", text: REQUEST, terms: REQUEST_TERMS },
      {
        from: "server",
        to: "browser",
        label: "HTTP/1.1 200 OK",
        title: "응답",
        kind: "raw",
        text:
          "HTTP/1.1 200 OK\nDate: Wed, 02 Dec 2026 08:13:31 GMT\nContent-Type: text/html; charset=utf-8\nTransfer-Encoding: chunked\nConnection: keep-alive\nServer: cloudflare\nlast-modified: Tue, 01 Dec 2026 18:03:11 GMT\nallow: GET, HEAD\nAccept-Ranges: bytes\nAge: 7\ncf-cache-status: HIT\nCF-RAY: a638df6dff3ce37e-NRT\nalt-svc: h3=\":443\"; ma=86400\n\n<!doctype html><html lang=en><head><meta charset=utf-8>...(본문 577바이트)",
        terms: [...RESPONSE_TERMS, { where: "빈 줄 뒤", ko: "메시지 본문", en: "message body" }],
      },
    ],
  },
];

// "같은 연결로 한 번 더"의 HTTP 두 통. 요청은 첫 번째와 글자까지 같고, 응답은 그때 받은 그대로다.
const AGAIN_LETTERS: Letter[] = [
  { ...STEPS[4].letters[0], title: "요청 (첫 번째와 글자까지 같아요)" },
  {
    ...STEPS[4].letters[1],
    text:
      "HTTP/1.1 200 OK\nDate: Wed, 02 Dec 2026 09:34:53 GMT\nContent-Type: text/html; charset=utf-8\nTransfer-Encoding: chunked\nConnection: keep-alive\nServer: cloudflare\nlast-modified: Tue, 01 Dec 2026 18:03:11 GMT\nallow: GET, HEAD\nAccept-Ranges: bytes\nAge: 7\ncf-cache-status: HIT\nCF-RAY: a63956a19e95e742-NRT\nalt-svc: h3=\":443\"; ma=86400",
    terms: RESPONSE_TERMS,
  },
];
const AGAIN_NOTE = "* Connection #0 to host example.com left intact\n* Re-using existing connection with host example.com";
const AGAIN_HTTP_MS = 47;
const FIRST_TOTAL = 140;
const SERVER_IP = "172.66.147.243";

type Mode = "first" | "again";

// ---- 그림 배치 -------------------------------------------------------------------------------

// 세 기둥의 가로 위치(%). 서버를 오른쪽 끝에서 조금 떼어야 휴대폰에서 머리글이 안 넘친다.
const LANE_X: Record<Lane, number> = { browser: 12, dns: 36, server: 80 };
const PX_PER_MS = 2.4;
const MIN_BAND = 72; // DNS 3ms는 7px밖에 안 돼서 편지 두 통이 들어갈 만큼 늘린다
const SKIP_BAND = 56; // "한 번 더"에서 건너뛴 준비 세 단계
const PAD_TOP = 14;
const PAD_BOTTOM = 10;

type Band = { step: number; key: Stage; label: string; ms: number; t0: number; t1: number; y0: number; y1: number; skipped?: boolean };
type Flight = Letter & { step: number; stage: Stage; t0: number; t1: number; y0: number; y1: number };
// 한 박자 = "다음" 한 번. 편지 한 통, 또는 편지 없는 박자(주소 풀기, 준비 건너뜀).
type Beat = { step: number; flight: number | null; skip?: boolean; end: number };

function layout(mode: Mode) {
  const bands: Band[] = [];
  const flights: Flight[] = [];
  const beats: Beat[] = [{ step: 0, flight: null, end: 0 }];
  let y = PAD_TOP;
  let t = 0;
  if (mode === "again") {
    bands.push({ step: 1, key: "parse", label: "준비", ms: 0, t0: 0, t1: 0, y0: y, y1: y + SKIP_BAND, skipped: true });
    beats.push({ step: 1, flight: null, skip: true, end: 0 });
    y += SKIP_BAND;
  }
  STEPS.forEach((s, idx) => {
    if (s.key === "parse" || (mode === "again" && s.key !== "http")) return;
    const ms = mode === "again" ? AGAIN_HTTP_MS : s.ms;
    const letters = mode === "again" ? AGAIN_LETTERS : s.letters;
    const h = Math.max(MIN_BAND, ms * PX_PER_MS);
    bands.push({ step: idx, key: s.key, label: s.short, ms, t0: t, t1: t + ms, y0: y, y1: y + h });
    // 띠 안에서 편지를 고르게 나눈다(그림을 위한 배치).
    const inner = 16;
    const slot = (h - inner * 2) / letters.length;
    letters.forEach((l, k) => {
      const f: Flight = {
        ...l,
        step: idx,
        stage: s.key,
        t0: t + (ms * k) / letters.length,
        t1: t + (ms * (k + 1)) / letters.length,
        y0: y + inner + slot * k + 4,
        y1: y + inner + slot * (k + 1) - 4,
      };
      beats.push({ step: idx, flight: flights.length, end: f.t1 });
      flights.push(f);
    });
    y += h;
    t += ms;
  });
  return { bands, flights, beats, height: y + PAD_BOTTOM, total: t };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const EPS = 1e-6;

// ---- 부품 ------------------------------------------------------------------------------------

export function RoundTripPlayer() {
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [mode, setMode] = useState<Mode>("first");
  const [b, setB] = useState(0); // 지금 박자
  const [t, setT] = useState(0); // 그림이 보여 주는 시각(ms). 박자를 넘기면 이 값이 미끄러진다
  const [playing, setPlaying] = useState(false);
  const raf = useRef<number | null>(null);
  const timer = useRef<number | null>(null);
  const tRef = useRef(0);
  tRef.current = t;

  const { bands, flights, beats, height, total } = layout(mode);
  const beat = beats[b];
  const step = STEPS[beat.step];
  const flight = beat.flight === null ? null : flights[beat.flight];
  const atEnd = b === beats.length - 1;
  // 그 단계의 마지막 편지까지 왔을 때만 curl이 찍은 줄을 보여 준다.
  const stepDone = flight !== null && (atEnd || beats[b + 1].step !== beat.step);

  const cancel = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    if (timer.current !== null) window.clearTimeout(timer.current);
    raf.current = null;
    timer.current = null;
  }, []);
  useEffect(() => cancel, [cancel]);

  // 박자 넘기기: 시각을 그 편지가 닿는 때로 0.55초 동안 미끄러뜨린다(움직임 줄이기면 바로 이동).
  const goTo = (next: number, m: Mode = mode, from = tRef.current) => {
    cancel();
    setPlaying(false);
    setMode(m);
    setB(next);
    const target = layout(m).beats[next].end;
    if (reduce || from === target) {
      setT(target);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const p = clamp01((now - start) / 550);
      setT(from + (target - from) * (1 - Math.pow(1 - p, 3)));
      raf.current = p < 1 ? requestAnimationFrame(tick) : null;
    };
    raf.current = requestAnimationFrame(tick);
  };

  const switchMode = (m: Mode) => goTo(0, m, 0);

  // 50배 느리게 재생: 1ms를 50ms로 늘려 처음부터 끝까지 흘린다. 편지 없는 박자는 1초씩 보여 준다.
  // 움직임 줄이기를 켠 기기에서는 미끄러지지 않고 1.2초마다 한 박자씩 넘어간다.
  const play = () => {
    cancel();
    if (playing) {
      setPlaying(false);
      return;
    }
    setPlaying(true);
    setB(0);
    setT(0);
    if (reduce) {
      let k = 0;
      const next = () => {
        k += 1;
        if (k >= beats.length) {
          setPlaying(false);
          timer.current = null;
          return;
        }
        setB(k);
        setT(beats[k].end);
        timer.current = window.setTimeout(next, 1200);
      };
      timer.current = window.setTimeout(next, 1200);
      return;
    }
    const SLOW = 50;
    const still = beats.filter((x) => x.flight === null).length; // 편지 없는 박자 수
    const PRE = still * 20; // 박자마다 1초씩
    const start = performance.now();
    const tick = (now: number) => {
      const tt = (now - start) / SLOW - PRE;
      setT(clamp01(tt / total) * total);
      let k: number;
      if (tt < 0) {
        k = Math.min(still - 1, Math.floor((tt + PRE) / 20));
      } else {
        const fi = flights.findIndex((f) => tt <= f.t1);
        k = beats.findIndex((x) => x.flight === (fi < 0 ? flights.length - 1 : fi));
      }
      setB(k);
      if (tt < total) {
        raf.current = requestAnimationFrame(tick);
      } else {
        raf.current = null;
        setPlaying(false);
      }
    };
    raf.current = requestAnimationFrame(tick);
  };

  // 끝난 단계의 시간만 더한다.
  const doneMs = bands.filter((x) => !x.skipped && t >= x.t1 - EPS).reduce((a, x) => a + x.ms, 0);
  const band = (key: Stage) => bands.find((x) => x.key === key && !x.skipped);
  const dnsKnown = mode === "again" || t >= (band("dns")?.t1 ?? 0) - EPS;
  const tcpBand = band("tcp");
  const tlsBand = band("tls");
  const tcpUp = mode === "again" || (tcpBand ? t >= tcpBand.t1 - EPS : false);
  const tlsUp = mode === "again" || (tlsBand ? t >= tlsBand.t1 - EPS : false);
  const laneSpan = { x: `${LANE_X.browser}%`, width: `${LANE_X.server - LANE_X.browser}%` };
  const mid = (LANE_X.browser + LANE_X.server) / 2;

  const chipTarget = (idx: number) => {
    const k = beats.findIndex((x) => x.step === idx);
    return k >= 0 ? k : beats.findIndex((x) => x.skip);
  };
  const chipOn = (idx: number) => beat.step === idx || (beat.skip === true && idx >= 1 && idx <= 3);

  return (
    <SimPanel label="한 바퀴 재생기: https://example.com/ 을 열 때">
      {/* 두 경우를 같은 눈금으로 견준 막대. 누르면 그 경우를 아래에서 본다. */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label="첫 접속과 두 번째 요청 고르기">
        {(["first", "again"] as const).map((m) => {
          const on = mode === m;
          let acc = 0;
          const segs =
            m === "first"
              ? STEPS.filter((s) => s.ms > 0).map((s) => {
                  const seg = { key: s.key, ms: s.ms, t0: acc };
                  acc += s.ms;
                  return seg;
                })
              : [{ key: "http" as Stage, ms: AGAIN_HTTP_MS, t0: 0 }];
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
                      !on ? "opacity-30" : t >= s.t0 + s.ms - EPS ? "opacity-100" : "opacity-25"
                    }`}
                    style={{ width: `${(s.ms / FIRST_TOTAL) * 100}%` }}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      {/* 단계 칩 */}
      <ol className="grid grid-cols-5 gap-1" aria-label="단계">
        {STEPS.map((s, idx) => {
          const skipped = mode === "again" && idx >= 1 && idx <= 3;
          const current = chipOn(idx);
          return (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => goTo(chipTarget(idx))}
                aria-current={current ? "step" : undefined}
                className={`tap-feedback relative flex h-full min-h-11 w-full flex-col items-center justify-center overflow-hidden rounded-md border px-0.5 pt-2 pb-1 text-center text-label leading-tight font-semibold break-keep ${
                  current
                    ? "border-foreground bg-foreground text-surface dark:border-foreground-dark dark:bg-foreground-dark dark:text-background-dark"
                    : idx < beat.step
                      ? "border-line bg-surface-2 dark:border-line-dark dark:bg-surface-2-dark"
                      : `border-line dark:border-line-dark ${MUTED}`
                }`}
              >
                <span className={`absolute inset-x-0 top-0 h-1 ${STAGE_TONE[s.key].solid}`} aria-hidden="true" />
                <span className={skipped ? "line-through decoration-2" : ""}>{s.name}</span>
                <span className={`font-mono tabular-nums ${current ? "" : MUTED}`}>
                  {idx === 0 || skipped ? "0ms" : `${mode === "again" ? AGAIN_HTTP_MS : s.ms}ms`}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* 왼쪽: 그림과 단추. 단추가 늘 그림 바로 아래라서 누르면서 그림을 본다. */}
        <div className="flex min-w-0 flex-col gap-3 sm:w-7/12">
          <div className="flex flex-col gap-1" aria-hidden="true">
            {/* 기둥 머리글 */}
            <div className="relative ml-11 h-14">
              {(
                [
                  { lane: "browser", name: "브라우저", sub: "내 맥", Icon: Monitor },
                  { lane: "dns", name: "DNS", sub: "전화번호부", Icon: BookOpen },
                  { lane: "server", name: "example.com", sub: dnsKnown ? SERVER_IP : "IP 모름", Icon: Server },
                ] as const
              ).map(({ lane, name, sub, Icon }) => {
                const lit = flight ? flight.from === lane || flight.to === lane : lane === "browser";
                return (
                  <div
                    key={lane}
                    className={`absolute top-0 flex -translate-x-1/2 flex-col items-center whitespace-nowrap transition-opacity ${
                      lane === "dns" && mode === "again" ? "opacity-40" : ""
                    }`}
                    style={{ left: `${LANE_X[lane]}%` }}
                  >
                    <span
                      className={`flex items-center gap-1 rounded-sm border-2 border-foreground px-1.5 py-0.5 text-label font-bold dark:border-foreground-dark ${
                        lit
                          ? "bg-foreground text-surface dark:bg-foreground-dark dark:text-background-dark"
                          : "bg-surface dark:bg-surface-dark"
                      }`}
                    >
                      <Icon className="hidden h-4 w-4 shrink-0 lg:block" aria-hidden="true" />
                      {name}
                    </span>
                    <span className={`mt-0.5 text-label leading-tight ${lane === "server" && dnsKnown ? `font-mono ${STAGE_TONE.dns.text}` : MUTED}`}>
                      {sub}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex">
              {/* 띠 이름과 시간(왼쪽 여백). 지금 단계는 굵은 막대로 짚는다. */}
              <div className="relative w-11 shrink-0" style={{ height }}>
                {bands.map((x) => {
                  const on = x.skipped ? beat.skip === true : beat.step === x.step;
                  return (
                    <div key={x.label} className="absolute inset-x-0" style={{ top: x.y0, height: x.y1 - x.y0 }}>
                      <span
                        className={`absolute inset-y-1 right-1 w-1 rounded-sm transition-opacity ${
                          x.skipped ? "bg-line dark:bg-line-dark" : STAGE_TONE[x.key].solid
                        } ${on ? "opacity-100" : "opacity-0"}`}
                      />
                      <div className="absolute top-1/2 left-0 flex -translate-y-1/2 flex-col leading-tight">
                        <span className={`text-label font-bold ${x.skipped ? MUTED : STAGE_TONE[x.key].text} ${on ? "" : "opacity-60"}`}>{x.label}</span>
                        <span className={`font-mono text-label tabular-nums ${MUTED}`}>{x.ms}ms</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="relative min-w-0 flex-1">
                <svg width="100%" height={height} className="block overflow-visible">
                  <defs>
                    {(["dns", "tcp", "tls", "http"] as const).map((k) => (
                      <marker key={k} id={`${uid}-${k}`} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto">
                        <path d="M0 0L10 5L0 10z" className={STAGE_TONE[k].fill} />
                      </marker>
                    ))}
                  </defs>

                  {/* 이어진 선: TCP가 끝난 곳부터 파랑, TLS가 끝난 곳부터 초록 */}
                  {mode === "again" ? (
                    <rect {...laneSpan} y="0" height={height} className={STAGE_TONE.tls.band} />
                  ) : (
                    <>
                      {tcpUp && tcpBand ? (
                        <rect {...laneSpan} y={tcpBand.y1} height={(tlsUp && tlsBand ? tlsBand.y1 : height) - tcpBand.y1} className={STAGE_TONE.tcp.band} />
                      ) : null}
                      {tlsUp && tlsBand ? <rect {...laneSpan} y={tlsBand.y1} height={height - tlsBand.y1} className={STAGE_TONE.tls.band} /> : null}
                    </>
                  )}

                  {/* 띠 사이 가는 구분선 */}
                  {bands.map((x) => (
                    <line key={x.label} x1="0" x2="100%" y1={x.y1} y2={x.y1} className="stroke-line dark:stroke-line-dark" strokeWidth="1" strokeDasharray="3 4" />
                  ))}

                  {/* 기둥(생명선). DNS 기둥은 DNS 띠까지만 */}
                  <line x1={`${LANE_X.browser}%`} x2={`${LANE_X.browser}%`} y1="0" y2={height} className="stroke-foreground dark:stroke-foreground-dark" strokeWidth="2" />
                  <line x1={`${LANE_X.server}%`} x2={`${LANE_X.server}%`} y1="0" y2={height} className="stroke-foreground dark:stroke-foreground-dark" strokeWidth="2" />
                  {mode === "first" ? (
                    <line x1={`${LANE_X.dns}%`} x2={`${LANE_X.dns}%`} y1="0" y2={bands[0].y1} className="stroke-foreground dark:stroke-foreground-dark" strokeWidth="2" strokeDasharray="5 4" />
                  ) : null}

                  {/* 편지 */}
                  {flights.map((f, k) => {
                    const p = clamp01((t - f.t0) / (f.t1 - f.t0));
                    if (p <= 0) return null;
                    const x1 = LANE_X[f.from];
                    const x2 = LANE_X[f.to];
                    const tipX = x1 + (x2 - x1) * p;
                    const tipY = f.y0 + (f.y1 - f.y0) * p;
                    const current = beat.flight === k;
                    const past = f.step !== beat.step;
                    const toDns = f.from === "dns" || f.to === "dns";
                    // DNS 편지 이름은 DNS 기둥 오른쪽 빈자리에, 나머지는 선 한가운데 위에 둔다.
                    const lx = toDns ? LANE_X.dns + 2.5 : (x1 + x2) / 2;
                    const ly = toDns ? (f.y0 + f.y1) / 2 + 4 : (f.y0 + f.y1) / 2 - 6;
                    return (
                      <g key={k} className={`transition-opacity duration-300 ${past ? "opacity-40" : ""}`}>
                        <line
                          x1={`${x1}%`}
                          y1={f.y0}
                          x2={`${tipX}%`}
                          y2={tipY}
                          className={STAGE_TONE[f.stage].stroke}
                          strokeWidth={current ? 3.5 : 2.5}
                          markerEnd={p >= 1 ? `url(#${uid}-${f.stage})` : undefined}
                        />
                        {p >= 1 ? null : (
                          <svg x={`${tipX}%`} y={tipY} overflow="visible">
                            <rect x="-9" y="-6.5" width="18" height="13" className={`${STAGE_TONE[f.stage].stroke} fill-surface dark:fill-surface-dark`} strokeWidth="2" />
                            <path d="M-9 -6.5L0 1L9 -6.5" fill="none" className={STAGE_TONE[f.stage].stroke} strokeWidth="2" />
                          </svg>
                        )}
                        <text
                          x={`${lx}%`}
                          y={ly}
                          textAnchor={toDns ? "start" : "middle"}
                          fontSize="12.5"
                          fontWeight="700"
                          className={`${STAGE_TONE[f.stage].fill} stroke-surface dark:stroke-surface-dark ${toDns ? "" : "font-mono"}`}
                          strokeWidth="4"
                          strokeLinejoin="round"
                          paintOrder="stroke"
                        >
                          {f.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* 선 상태 이름표. 띠 경계선 위에 걸쳐 놓는다. */}
                {mode === "again" ? (
                  <>
                    <Tag y={0} left={mid} stage="tls" lock>
                      선 + 암호 그대로
                    </Tag>
                    <Tag y={(bands[0].y0 + bands[0].y1) / 2 + 6} left={mid} muted>
                      DNS, TCP, TLS 건너뜀
                    </Tag>
                  </>
                ) : (
                  <>
                    {tcpUp && tcpBand ? (
                      <Tag y={tcpBand.y1} left={mid} stage="tcp">
                        선이 이어짐
                      </Tag>
                    ) : null}
                    {tlsUp && tlsBand ? (
                      <Tag y={tlsBand.y1} left={mid} stage="tls" lock>
                        암호가 걸림
                      </Tag>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={play} aria-pressed={playing} className="btn tap-feedback min-h-11 text-label">
              {playing ? <Pause className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Play className="h-4 w-4 shrink-0" aria-hidden="true" />}
              {playing ? "멈춤" : "재생"}
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goTo(Math.max(0, b - 1))}
                disabled={b === 0}
                className="btn tap-feedback min-h-11 text-label disabled:cursor-not-allowed disabled:opacity-50"
              >
                이전
              </button>
              {!atEnd ? (
                <button type="button" onClick={() => goTo(b + 1)} className="btn-action tap-feedback min-h-11 text-label">
                  {b === 0 ? "보내기 시작" : "다음 편지"}
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              ) : mode === "first" ? (
                <button type="button" onClick={() => switchMode("again")} className="btn-action tap-feedback min-h-11 text-label">
                  같은 연결로 한 번 더
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <button type="button" onClick={() => switchMode("first")} className="btn tap-feedback min-h-11 text-label">
                  <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                  처음부터
                </button>
              )}
            </div>
          </div>
          <p className={`text-label tabular-nums ${MUTED}`}>
            여기까지 <span className="font-mono font-semibold text-foreground dark:text-foreground-dark">{doneMs}ms</span> / 첫 바이트까지(TTFB) {total}ms
            {playing && !reduce ? ", 50배 느리게 재생 중" : ""}
          </p>
        </div>

        {/* 오른쪽(휴대폰은 아래): 지금 박자의 설명과 방금 간 편지 한 통 */}
        <div className="flex min-w-0 flex-col gap-3 sm:w-5/12" aria-live="polite">
          <p className="flex items-start gap-2 text-body leading-relaxed font-semibold break-keep">
            <span className={`mt-1.5 inline-block h-3 w-3 shrink-0 rounded-sm ${beat.skip ? "bg-line dark:bg-line-dark" : STAGE_TONE[step.key].solid}`} aria-hidden="true" />
            <span>
              {beat.skip
                ? "준비 세 단계를 통째로 건너뛰어요. 아까 해 둔 것이 그대로 남아 있어서예요."
                : mode === "again" && step.key === "parse"
                  ? "주소 풀기는 매번 해요. 브라우저 안의 일이라 시간이 거의 안 들어요."
                  : mode === "again" && step.key === "http"
                    ? "준비 없이 바로 HTTP예요. 이어 둔 선 위로 같은 요청을 한 번 더 보내요(연결 재사용, connection reuse)."
                    : step.claim}
            </span>
          </p>

          {beat.skip ? (
            <>
              <ul className="flex flex-col gap-2 text-label leading-snug">
                {STEPS.filter((s) => s.skip).map((s) => (
                  <li key={s.key} className="flex items-baseline gap-2">
                    <span className={`w-11 shrink-0 rounded-sm py-0.5 text-center font-bold text-surface dark:text-background-dark ${STAGE_TONE[s.key].solid}`}>
                      {s.short}
                    </span>
                    <span className="min-w-0 break-keep">{s.skip}</span>
                  </li>
                ))}
              </ul>
              <Sheet title="curl이 찍은 줄 (첫 응답 뒤, 두 번째 요청 앞)" text={AGAIN_NOTE} />
            </>
          ) : flight ? (
            <>
              <Sheet
                stage={flight.stage}
                route={[LANE_NAME[flight.from], LANE_NAME[flight.to]]}
                back={flight.from !== "browser"}
                title={flight.title}
                kind={flight.kind}
                text={flight.text}
                terms={flight.terms}
              />
              {stepDone && mode === "first" && step.note ? <Sheet title="이 단계가 끝나고 curl이 찍은 줄" text={step.note} /> : null}
            </>
          ) : (
            <Sheet title="브라우저 안에서: 주소를 가른 조각" text={PARSED} terms={PARSED_TERMS} />
          )}
        </div>
      </div>
    </SimPanel>
  );
}

// 그림 위 이름표(선이 이어짐, 암호가 걸림 등)
function Tag({
  y,
  left,
  stage,
  lock = false,
  muted = false,
  children,
}: {
  y: number;
  left: number;
  stage?: Stage;
  lock?: boolean;
  muted?: boolean;
  children: string;
}) {
  return (
    <span
      className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-sm border bg-surface px-1.5 py-0.5 text-label leading-tight font-semibold whitespace-nowrap dark:bg-surface-dark ${
        muted || !stage ? `border-line dark:border-line-dark ${MUTED}` : `${STAGE_TONE[stage].border} ${STAGE_TONE[stage].text}`
      }`}
      style={{ top: Math.max(y, 11), left: `${left}%` }}
    >
      {lock ? <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

// 편지 한 통(또는 도구가 찍은 줄). 긴 줄은 이 칸 안에서만 가로로 밀린다.
function Sheet({
  title,
  text,
  stage,
  route,
  back = false,
  kind,
  terms,
}: {
  title: string;
  text: string;
  terms?: TermItem[];
  stage?: Stage;
  route?: [string, string];
  back?: boolean;
  kind?: Kind;
}) {
  const Arrow = back ? ArrowLeft : ArrowRight;
  return (
    <div
      className={`flex min-w-0 flex-col gap-1.5 border border-l-4 border-line bg-surface px-3 py-2.5 dark:border-line-dark dark:bg-surface-dark ${
        stage ? STAGE_TONE[stage].left : "border-l-line dark:border-l-line-dark"
      }`}
    >
      {route ? (
        <p className={`flex flex-wrap items-center gap-x-1.5 gap-y-1 text-label font-bold ${stage ? STAGE_TONE[stage].text : ""}`}>
          {/* 그림과 같은 방향으로 읽히게, 돌아오는 편지는 "브라우저 ← 서버"로 적는다. */}
          <span>{back ? route[1] : route[0]}</span>
          <Arrow className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{back ? route[0] : route[1]}</span>
          {kind ? (
            <span
              className={`ml-auto rounded-sm px-1.5 py-0.5 font-semibold ${
                kind === "raw" && stage
                  ? `text-surface dark:text-background-dark ${STAGE_TONE[stage].solid}`
                  : `bg-surface-2 dark:bg-surface-2-dark ${MUTED}`
              }`}
            >
              {KIND_NAME[kind]}
            </span>
          ) : null}
        </p>
      ) : null}
      <p className="text-label font-semibold">{title}</p>
      <div data-scroll-ok className="overflow-x-auto font-mono text-label leading-relaxed whitespace-pre">
        {text}
      </div>
      {terms ? <TermList items={terms} /> : null}
    </div>
  );
}
