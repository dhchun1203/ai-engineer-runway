"use client";

// 6편: HTTPS 엿보기. 같은 요청(GET /, example.com)을 http와 https로 보냈을 때, 길목(와이파이 공유기,
// 통신사 장비)에서 보이는 것과 양 끝(브라우저, 서버)에서 보이는 것을 견준다.
//
// 글자와 바이트는 모두 2026-12-02 이 맥에서 받은 실제 값이다.
// - http: curl 8.7.1 -sv --http1.1 http://example.com/ 의 요청, 응답 원문(104.20.23.154:80).
// - https: openssl 4.1.0 s_client -connect example.com:443 -servername example.com -debug 로, curl과
//   글자까지 같은 요청 네 줄(74바이트)을 보내며 선 위를 오간 바이트를 그대로 받아 적었다.
//   -debug는 소켓에 쓰고 읽은 바이트를 16진수로 찍는다. 그래서 아래 16진수 줄은 흉내가 아니라
//   길목을 실제로 지나간 바이트다(TLSv1.3, TLS_AES_256_GCM_SHA384).
//   * 첫 편지(Client hello) 1574바이트의 끝 두 줄에 사이트 이름 example.com이 글자 그대로 있다.
//   * 요청 74바이트는 96바이트짜리 기록(머리 5바이트 17 03 03 00 5b + 잠긴 91바이트)으로 나갔다.
//   * 응답은 950바이트짜리 기록(머리 5바이트 + 잠긴 945바이트)으로 왔고, 앞 다섯 줄만 싣는다.
//   "양 끝에서 본 것"의 응답은 그 연결에서 openssl이 풀어 보여 준 글자다.

import { useState, type ReactNode } from "react";
import { Eye, Lock, LockOpen, Monitor, RadioTower, Server, Wifi, type LucideIcon } from "lucide-react";
import { Choice, MUTED, SimPanel } from "@/components/http/http-kit";
import { Term } from "@/components/http/http-term";
import { C, Msg, ON_SOLID, TINT } from "@/components/http/l5-kit";

type Scheme = "http" | "https";
type Seat = "path" | "ends";

const REQUEST = "GET / HTTP/1.1\nHost: example.com\nUser-Agent: curl/8.7.1\nAccept: */*\n";
const BODY_HEAD = "<!doctype html><html lang=en><head><meta charset=utf-8>...(본문 577바이트, 줄임)";
const RESPONSE_HTTP = `HTTP/1.1 200 OK\nDate: Wed, 02 Dec 2026 10:14:35 GMT\nContent-Type: text/html; charset=utf-8\nTransfer-Encoding: chunked\nConnection: keep-alive\nServer: cloudflare\nLast-Modified: Tue, 01 Dec 2026 17:44:20 GMT\nAllow: GET, HEAD\nAccept-Ranges: bytes\nAge: 7\ncf-cache-status: HIT\nCF-RAY: a63990c5ddcfe37d-NRT\nalt-svc: h3=":443"; ma=86400\n\n${BODY_HEAD}`;
const RESPONSE_HTTPS = `HTTP/1.1 200 OK\nDate: Wed, 02 Dec 2026 10:14:59 GMT\nContent-Type: text/html; charset=utf-8\nTransfer-Encoding: chunked\nConnection: keep-alive\nServer: cloudflare\nlast-modified: Tue, 01 Dec 2026 18:03:11 GMT\nallow: GET, HEAD\nAccept-Ranges: bytes\nAge: 0\ncf-cache-status: HIT\nCF-RAY: a639915f7aed97de-NRT\nalt-svc: h3=":443"; ma=86400\n\n${BODY_HEAD}`;

// 16진수 줄. [글자, 짚을지] 조각으로 적는다.
type Seg = [string, boolean?];
const HELLO_TAIL: Seg[][] = [
  [["05f0 - 00 20 4a 63 cf 92 21 83-4b dd 10 d3 ba 61 57 ed   . Jc..!.K....aW."]],
  [["0600 - 51 30 4a 15 80 da e6 70-b7 83 3c 1d b1 3b fa 43   Q0J....p..<..;.C"]],
  [["0610 - 5c 08 00 00 00 10 00 0e-00 00 0b "], ["65 78 61 6d 70", true], ["   \\.........."], ["examp", true]],
  [["0620 - "], ["6c 65 2e 63 6f 6d", true], ["                                 "], ["le.com", true]],
];
const REQUEST_BYTES: Seg[][] = [
  [["0000 - 17 03 03 00 5b e7 0d 7f-40 aa cb c0 fd cf 57 13   ....[...@.....W."]],
  [["0010 - 07 6d c8 24 c8 6b e4 f4-2f 16 3e 58 74 a7 b2 11   .m.$.k../.>Xt..."]],
  [["0020 - a7 f4 2b 73 69 b7 f9 f4-61 a5 bb af b3 29 95 4c   ..+si...a....).L"]],
  [["0030 - 4a 6d bf d4 38 41 7d d8-8e 2c b4 fd 50 d9 10 08   Jm..8A}..,..P..."]],
  [["0040 - 22 17 83 fe 5b ad f4 55-e3 ef ed 7c 33 82 a6 08   \"...[..U...|3..."]],
  [["0050 - 83 e7 e8 c1 dd 4f 6d 40-17 0e fb cd 11 e4 76 5b   .....Om@......v["]],
];
const RESPONSE_BYTES: Seg[][] = [
  [["0000 - 00 72 cb 43 df d2 95 25-08 f0 5a e1 cb cc 4a 96   .r.C...%..Z...J."]],
  [["0010 - 88 94 c2 90 f6 91 ab b7-54 25 1b 59 3a 6f ea 34   ........T%.Y:o.4"]],
  [["0020 - 5f 9c c5 de 65 5b 72 84-77 71 e2 5a 1a 02 af 90   _...e[r.wq.Z...."]],
  [["0030 - a7 be 71 7e 08 fe 5d ec-5e 5c c2 5e f8 9a 5d 4a   ..q~..].^\\.^..]J"]],
  [["0040 - 88 28 28 02 44 b3 90 dc-19 5e b4 ec 1e 80 84 b5   .((.D....^......"]],
  [["... (뒤로 865바이트 더)"]],
];

const IP = "104.20.23.154";

export function HttpsPeek() {
  const [scheme, setScheme] = useState<Scheme>("http");
  const [seat, setSeat] = useState<Seat>("path");
  const https = scheme === "https";
  const locked = https && seat === "path";
  const port = https ? 443 : 80;

  const rows: { name: ReactNode; seen: ReactNode; open: boolean }[] = [
    { name: "어느 컴퓨터의 몇 번 창구로 가는지 (IP 주소와 포트)", seen: <span className="font-mono">{IP}:{port}</span>, open: true },
    {
      name: https ? <>사이트 이름: <Term en="SNI (Server Name Indication)" /></> : <>사이트 이름: <Term ko="Host 헤더" /></>,
      seen: (
        <>
          <span className="font-mono">example.com</span>
          <span className={MUTED}>{https ? " (TLS 첫 편지 ClientHello에 적혀 있어요)" : " (Host 줄에 적혀 있어요)"}</span>
        </>
      ),
      open: true,
    },
    { name: <>메서드와 경로: <Term ko="요청줄" en="request line" /></>, seen: <span className="font-mono">GET /</span>, open: !locked },
    { name: <><Term ko="헤더 필드" en="header fields" />, 쿠키와 토큰도 여기</>, seen: <span className="font-mono">User-Agent: curl/8.7.1 등 전부</span>, open: !locked },
    { name: <Term ko="메시지 본문" en="message body" />, seen: <span className="font-mono">HTML 577바이트 전부</span>, open: !locked },
  ];

  return (
    <SimPanel label="HTTPS 엿보기: 같은 요청을 길목에서 보면">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="w-16 text-label font-semibold">주소</span>
          <Choice
            label="주소 고르기"
            value={scheme}
            onChange={setScheme}
            options={[
              { value: "http", text: "http://example.com/" },
              { value: "https", text: "https://example.com/" },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="w-16 text-label font-semibold">보는 자리</span>
          <Choice
            label="보는 자리 고르기"
            value={seat}
            onChange={setSeat}
            options={[
              { value: "path", text: "길목에서" },
              { value: "ends", text: "양 끝에서" },
            ]}
          />
        </div>
      </div>

      {/* 가는 길 */}
      <div className="flex min-w-0 items-stretch gap-1" aria-hidden="true">
        <Stop Icon={Monitor} name="브라우저" on={seat === "ends"} />
        <Wire https={https} />
        <Stop Icon={Wifi} name="공유기" on={seat === "path"} mid />
        <Wire https={https} />
        <Stop Icon={RadioTower} name="통신사" on={seat === "path"} mid />
        <Wire https={https} />
        <Stop Icon={Server} name="서버" on={seat === "ends"} />
      </div>
      <p className="text-body leading-relaxed font-semibold break-keep" aria-live="polite">
        {!https
          ? seat === "path"
            ? "http는 편지를 봉투 없이 보내요. 길목의 공유기와 통신사 장비가 글자를 전부 그대로 읽을 수 있어요. 이렇게 읽히는 글자가 평문(plaintext)이에요."
            : "양 끝에서 봐도 길목에서 본 것과 똑같아요. http에는 잠근 게 없으니까요."
          : seat === "path"
            ? "https는 같은 편지를 잠근 상자에 넣어 보내요. 길목에서는 어디로 가는지와 사이트 이름까지만 보이고, 나머지는 뜻 없는 바이트(암호문, ciphertext)예요."
            : "열쇠는 TLS 악수를 한 브라우저와 서버만 가지고 있어요. 양 끝에서는 상자를 열어 http와 똑같은 글자를 읽어요."}
      </p>

      {/* 보이는 것, 안 보이는 것 */}
      <ul className="flex flex-col border border-line dark:border-line-dark" aria-live="polite">
        {rows.map((r, i) => (
          <li
            key={i}
            className={`flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 px-3 py-2 text-label ${i > 0 ? "border-t border-line dark:border-line-dark" : ""} ${
              r.open ? "" : "bg-surface-2 dark:bg-surface-2-dark"
            }`}
          >
            <span className={`flex w-16 shrink-0 items-center gap-1 font-bold ${r.open ? TINT.rust.text : TINT.ok.text}`}>
              {r.open ? <Eye className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />}
              {r.open ? "보임" : "잠김"}
            </span>
            <span className="font-semibold break-keep">{r.name}</span>
            {r.open ? <span className="min-w-0 break-all sm:ml-auto">{r.seen}</span> : null}
          </li>
        ))}
      </ul>

      {/* 선 위를 지나간 것 */}
      <div className="flex min-w-0 flex-col gap-3">
        <p className="text-label font-bold">
          {seat === "path" ? "길목에서 본, 선 위를 지나간 것" : "양 끝에서 본 것"}
          <span className={`font-normal ${MUTED}`}> ({IP}의 {port}번 창구와 주고받음)</span>
        </p>

        {https && seat === "path" ? (
          <>
            <Bytes
              title="TLS 첫 편지 (ClientHello) 1574바이트의 끝부분"
              note={
                <>
                  암호를 맞추기 전에 보내는 편지라 잠겨 있지 않아요(평문, plaintext). 맨 끝에 사이트 이름이 글자 그대로 적혀 있어요. 이 칸의 이름이 SNI(Server Name Indication)예요.
                </>
              }
              lines={HELLO_TAIL}
              open
            />
            <Bytes
              title="요청이 든 96바이트"
              note={
                <>
                  <C>GET / HTTP/1.1</C>로 시작하는 74글자가 이렇게 나갔어요. 앞 5바이트(<C>17 03 03 00 5b</C>)는 &quot;잠긴 자료 91바이트&quot;라는 꼬리표(TLS 레코드 헤더, record header)이고, 나머지는 열쇠 없이는 읽을 수 없는 암호문(ciphertext)이에요.
                </>
              }
              lines={REQUEST_BYTES}
            />
            <Bytes title="응답이 든 945바이트의 앞부분" note={<>상태줄(status line)도, 헤더 필드도, HTML 본문도 이 안에 암호문으로 잠겨 있어요.</>} lines={RESPONSE_BYTES} />
            <p className={`text-label leading-relaxed break-keep ${MUTED}`}>
              16진수 줄은 <C>openssl s_client -debug</C>로 이 맥에서 받아 적은 실제 바이트예요. 왼쪽은 바이트 값, 오른쪽은 그걸 글자로 읽어 본 모양이에요.
            </p>
          </>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-3">
            <Msg title="요청" dir="out" text={REQUEST} aside={https ? "열쇠로 연 글자 (복호화한 평문)" : "74바이트 그대로 (평문, plaintext)"} />
            <Msg title="응답" dir="in" text={https ? RESPONSE_HTTPS : RESPONSE_HTTP} status={200} aside={https ? "열쇠로 연 글자" : undefined} />
          </div>
        )}
      </div>
    </SimPanel>
  );
}

function Stop({ Icon, name, on, mid = false }: { Icon: LucideIcon; name: string; on: boolean; mid?: boolean }) {
  return (
    <div className="flex w-14 shrink-0 flex-col items-center gap-1 text-center sm:w-16">
      <span
        data-scroll-ok
        className={`relative flex h-11 w-11 items-center justify-center border-2 ${
          on ? `border-foreground bg-foreground dark:border-foreground-dark dark:bg-foreground-dark ${ON_SOLID}` : "border-line bg-surface dark:border-line-dark dark:bg-surface-dark"
        }`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
        {on ? (
          <span className={`absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full ${TINT.rust.solid} ${ON_SOLID}`}>
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        ) : null}
      </span>
      <span className={`text-label leading-tight font-bold break-keep ${on ? "" : MUTED}`}>{name}</span>
      {mid ? <span className={`text-label leading-none ${MUTED}`}>길목</span> : null}
    </div>
  );
}

function Wire({ https }: { https: boolean }) {
  return (
    <div className="flex h-11 min-w-3 flex-1 items-center">
      {https ? (
        <span className={`flex h-4 w-full items-center justify-center border-y-2 ${TINT.ok.border} ${TINT.ok.soft}`}>
          <Lock className={`h-3 w-3 shrink-0 ${TINT.ok.text}`} aria-hidden="true" />
        </span>
      ) : (
        <span className="flex w-full items-center justify-center border-t-2 border-dashed border-foreground dark:border-foreground-dark">
          <span className="-mt-px flex bg-surface px-0.5 dark:bg-surface-dark">
            <LockOpen className={`h-3 w-3 shrink-0 ${MUTED}`} aria-hidden="true" />
          </span>
        </span>
      )}
    </div>
  );
}

function Bytes({ title, note, lines, open = false }: { title: string; note: ReactNode; lines: Seg[][]; open?: boolean }) {
  const tint = open ? TINT.rust : TINT.ok;
  return (
    <div className={`flex min-w-0 flex-col border border-l-4 border-line bg-surface dark:border-line-dark dark:bg-surface-dark ${tint.left}`}>
      <p className={`flex flex-wrap items-center gap-x-1.5 gap-y-1 px-3 pt-2 text-label font-semibold ${tint.text}`}>
        {open ? <Eye className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />}
        {title}
      </p>
      <pre className={`m-0 overflow-x-auto bg-transparent px-3 pt-1 pb-1.5 font-mono text-label leading-relaxed whitespace-pre ${open ? "" : MUTED}`}>
        {lines.map((segs, i) => (
          <span key={i}>
            {i > 0 ? "\n" : null}
            {segs.map(([text, hi], k) =>
              hi ? (
                <strong key={k} className={`${TINT.rust.text} ${TINT.rust.soft}`}>
                  {text}
                </strong>
              ) : (
                <span key={k}>{text}</span>
              ),
            )}
          </span>
        ))}
      </pre>
      <p className="px-3 pb-2.5 text-label leading-snug break-keep">{note}</p>
    </div>
  );
}
