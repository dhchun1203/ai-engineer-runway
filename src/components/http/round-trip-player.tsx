"use client";

// 1편: https://example.com/ 을 열 때 오가는 것을 한 단계씩 넘겨 본다.
// 시간과 글자는 2026-12-02 이 맥에서 직접 잰 값이다.
// - 시간: curl 8.7.1 --http1.1 -w 의 time_namelookup, time_connect, time_appconnect,
//   time_starttransfer 차이(DNS 3ms, TCP 40ms, TLS 52ms, 첫 바이트 45ms). 같은 연결로 한 번 더
//   보낸 두 번째 요청은 첫 바이트까지 47ms.
// - 글자: dig +noall +answer, curl -sv --http1.1 출력 그대로(TLS 단계 이름도 curl이 찍은 이름).

import { useState } from "react";
import { Choice, MessageText, MUTED, SimPanel, StepNav } from "@/components/http/http-kit";

type Msg = { title: string; dir?: "out" | "in"; text: string };
type Step = {
  key: string;
  name: string;
  claim: string;
  ms: number;
  bar: string;
  msgs: Msg[];
  reused?: string;
};

const STEPS: Step[] = [
  {
    key: "parse",
    name: "주소 풀기",
    claim: "아직 아무것도 안 나갔어요. 브라우저가 주소를 조각으로 가르기만 해요.",
    ms: 0,
    bar: "",
    msgs: [
      {
        title: "브라우저 안에서",
        text: "스킴    https  (암호 걸기, 기본 포트 443)\n호스트  example.com\n경로    /",
      },
    ],
  },
  {
    key: "dns",
    name: "DNS",
    claim: "이름으로는 찾아갈 수 없어서, DNS 서버에 숫자 주소(IP)를 물어봐요.",
    ms: 3,
    bar: "bg-warn dark:bg-warn-dark",
    msgs: [
      { title: "DNS 서버에 묻기", dir: "out", text: "example.com 의 A 레코드(IPv4 주소)는?" },
      {
        title: "답 (dig로 본 모양)",
        dir: "in",
        text: "example.com.\t159\tIN\tA\t104.20.23.154\nexample.com.\t159\tIN\tA\t172.66.147.243",
      },
    ],
    reused: "건너뛰어요. 방금 받은 답을 159초 동안 기억해 둬요(답의 159가 그 시간이에요).",
  },
  {
    key: "tcp",
    name: "TCP 연결",
    claim: "주소를 알았으니 그 컴퓨터의 443번 창구와 선을 이어요. 세 번 주고받는 악수예요.",
    ms: 40,
    bar: "bg-accent dark:bg-accent-dark",
    msgs: [
      { title: "SYN", dir: "out", text: "172.66.147.243:443, 연결해도 될까요?" },
      { title: "SYN-ACK", dir: "in", text: "좋아요. 그쪽도 받을 준비 됐죠?" },
      { title: "ACK", dir: "out", text: "네, 시작해요." },
      { title: "curl이 찍은 줄", text: "* Connected to example.com (172.66.147.243) port 443" },
    ],
    reused: "건너뛰어요. 앞 응답의 Connection: keep-alive 덕에 선이 아직 이어져 있어요.",
  },
  {
    key: "tls",
    name: "TLS 악수",
    claim: "https라서 엿듣지 못하게 암호를 맞춰요. 서버는 인증서로 \"내가 진짜 example.com\"이라고 보여 줘요.",
    ms: 52,
    bar: "bg-ok dark:bg-ok-dark",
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
    reused: "건너뛰어요. 이어진 선에 맞춰 둔 암호를 그대로 써요.",
  },
  {
    key: "http",
    name: "요청과 응답",
    claim: "드디어 HTTP예요. 글자로 된 요청 한 통을 보내고 글자로 된 응답 한 통을 받아요.",
    ms: 45,
    bar: "bg-action dark:bg-action-dark",
    msgs: [
      {
        title: "요청",
        dir: "out",
        text: "GET / HTTP/1.1\nHost: example.com\nUser-Agent: curl/8.7.1\nAccept: */*\n",
      },
      {
        title: "응답",
        dir: "in",
        text:
          "HTTP/1.1 200 OK\nDate: Wed, 02 Dec 2026 08:13:31 GMT\nContent-Type: text/html; charset=utf-8\nTransfer-Encoding: chunked\nConnection: keep-alive\nServer: cloudflare\nlast-modified: Tue, 01 Dec 2026 18:03:11 GMT\nallow: GET, HEAD\nAccept-Ranges: bytes\nAge: 7\ncf-cache-status: HIT\nCF-RAY: a638df6dff3ce37e-NRT\nalt-svc: h3=\":443\"; ma=86400\n\n<!doctype html><html lang=en><head><meta charset=utf-8>...(본문 577바이트)",
      },
    ],
  },
];

const REUSED_HTTP_MS = 47;

export function RoundTripPlayer() {
  const [i, setI] = useState(0);
  const [mode, setMode] = useState<"first" | "again">("first");
  const step = STEPS[i];
  const again = mode === "again";

  const msOf = (s: Step) => (again ? (s.key === "http" ? REUSED_HTTP_MS : 0) : s.ms);
  const total = STEPS.reduce((sum, s) => sum + msOf(s), 0);
  const soFar = STEPS.slice(0, i + 1).reduce((sum, s) => sum + msOf(s), 0);
  const scale = STEPS.reduce((sum, s) => sum + s.ms, 0);
  const skipped = again && step.reused;

  return (
    <SimPanel label="한 바퀴 재생기: https://example.com/ 을 열 때">
      <Choice
        label="첫 접속과 두 번째 요청 고르기"
        value={mode}
        onChange={setMode}
        options={[
          { value: "first", text: "처음 열 때" },
          { value: "again", text: "같은 연결로 한 번 더" },
        ]}
      />

      <ol className="grid grid-cols-5 gap-1" aria-label="단계">
        {STEPS.map((s, idx) => (
          <li key={s.key}>
            <button
              type="button"
              onClick={() => setI(idx)}
              aria-current={idx === i ? "step" : undefined}
              className={`tap-feedback flex min-h-11 w-full flex-col items-center justify-center rounded-md border px-0.5 py-1 text-center text-[0.72rem] leading-tight font-semibold break-keep sm:text-label ${
                idx === i
                  ? "border-foreground bg-foreground text-surface dark:border-foreground-dark dark:bg-foreground-dark dark:text-background-dark"
                  : idx < i
                    ? "border-line bg-surface-2 dark:border-line-dark dark:bg-surface-2-dark"
                    : `border-line dark:border-line-dark ${MUTED}`
              }`}
            >
              {s.name}
            </button>
          </li>
        ))}
      </ol>

      <div aria-live="polite" className="flex flex-col gap-3">
        <p className="text-body leading-relaxed font-semibold break-keep">
          {skipped ? step.reused : step.claim}
        </p>
        {skipped ? null : step.msgs.map((m, idx) => <MessageText key={idx} title={m.title} dir={m.dir}>{m.text}</MessageText>)}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex h-4 w-full overflow-hidden rounded-sm bg-surface-2 dark:bg-surface-2-dark" aria-hidden="true">
          {STEPS.filter((s) => s.ms > 0).map((s) => {
            const idx = STEPS.indexOf(s);
            const ms = msOf(s);
            if (ms === 0) return null;
            return (
              <span
                key={s.key}
                className={`h-full min-w-1 transition-opacity ${s.bar} ${idx <= i ? "opacity-100" : "opacity-20"}`}
                style={{ width: `${(ms / scale) * 100}%` }}
              />
            );
          })}
        </div>
        <ul className={`flex flex-wrap gap-x-3 gap-y-0.5 text-label tabular-nums ${MUTED}`}>
          {STEPS.filter((s) => s.ms > 0).map((s) => (
            <li key={s.key} className="flex items-center gap-1">
              <span className={`inline-block h-2.5 w-2.5 rounded-sm ${s.bar}`} aria-hidden="true" />
              {s.name} {msOf(s)}ms
            </li>
          ))}
        </ul>
        <p className="text-label font-semibold tabular-nums">
          {i === STEPS.length - 1 ? `첫 바이트까지 모두 약 ${total}ms` : `여기까지 ${soFar}ms, 첫 바이트까지 모두 약 ${total}ms`}
        </p>
      </div>

      <StepNav i={i} count={STEPS.length} onChange={setI} />
    </SimPanel>
  );
}
