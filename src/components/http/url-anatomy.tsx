"use client";

// 1편: 주소 한 줄이 어디로 갈라져 쓰이는지 본다. 가르는 일은 브라우저의 URL 파서(new URL)가
// 그대로 한다. 그래서 한글이 퍼센트 인코딩으로 바뀌는 것, 기본 포트가 빠지는 것, # 뒤가 서버로
// 안 가는 것이 실제 브라우저와 같다.
//
// 조각 색은 그 조각을 쓰는 단계 색이다(재생기와 같은 색): 호스트 = DNS, 포트 = TCP,
// 스킴 = TLS, 경로와 쿼리 = HTTP. 아래 "요청 편지"는 HTTP/1.1 요청의 첫 줄과 Host 헤더 모양이다.

import { useId, useState, type ReactNode } from "react";
import { ArrowDown, Lock, LockOpen, Mail, Plug, Trash2 } from "lucide-react";
import { Choice, MUTED, SimPanel } from "@/components/http/http-kit";
import { Term } from "@/components/http/http-term";
import { STAGE_TONE, type Stage } from "@/components/http/http-tones";

const PRESETS = [
  "https://example.com/",
  "https://www.google.com/search?q=http&hl=ko#top",
  "http://127.0.0.1:8000/menus?category=디저트",
] as const;
const PRESET_NAMES = ["간단한 주소", "검색 주소", "수업 API 주소"];

const DEFAULT_PORT: Record<string, string> = { "http:": "80", "https:": "443" };

type PieceKey = "scheme" | "host" | "port" | "path" | "query" | "hash";

// 조각마다 맡는 단계 색. 프래그먼트(#)는 어느 단계에도 안 쓰여서 잉크 색이다.
const PIECE_STAGE: Record<PieceKey, Stage | null> = {
  scheme: "tls",
  host: "dns",
  port: "tcp",
  path: "http",
  query: "http",
  hash: null,
};
const PIECE_NAME: Record<PieceKey, string> = {
  scheme: "스킴",
  host: "호스트",
  port: "포트",
  path: "경로",
  query: "쿼리",
  hash: "프래그먼트",
};
// 공식 명칭(WHATWG URL 표준과 RFC 3986의 이름). 조각 아래와 설명 줄에 우리말 이름과 같이 적는다.
const PIECE_EN: Record<PieceKey, string> = {
  scheme: "scheme",
  host: "host",
  port: "port",
  path: "path",
  query: "query",
  hash: "fragment",
};

function parse(input: string): { url: URL } | { error: string } {
  const trimmed = input.trim();
  if (!trimmed) return { error: "주소를 넣어 보세요." };
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return { error: `${url.protocol}로 시작하는 주소는 HTTP 주소가 아니에요. http:// 나 https:// 로 시작해요.` };
    }
    return { url };
  } catch {
    return { error: "주소로 읽을 수 없어요. 브라우저 주소창은 https:// 를 알아서 붙여 주지만, 여기서는 맨 앞에 직접 써요." };
  }
}

// 사람이 읽는 모양(주소창에 보이는 모양). 퍼센트 인코딩을 풀되, 풀 수 없으면 그대로 둔다.
function readable(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

const isLoopbackOrIp = (host: string) => host === "localhost" || /^[\d.]+$/.test(host) || host.startsWith("[");

export function UrlAnatomy() {
  const id = useId();
  const [input, setInput] = useState<string>(PRESETS[1]);
  const [focus, setFocus] = useState<PieceKey | null>(null);
  const result = parse(input);
  const preset = (PRESETS as readonly string[]).includes(input) ? input : "";

  const pick = (k: PieceKey) => setFocus((f) => (f === k ? null : k));
  // 고른 조각이 있으면 나머지를 흐리게. 아무것도 안 골랐으면 모두 또렷하게.
  const dim = (k: PieceKey | PieceKey[]) => {
    if (!focus) return "";
    const keys = Array.isArray(k) ? k : [k];
    return keys.includes(focus) ? "" : "opacity-30";
  };

  return (
    <SimPanel label="주소 분해기: 주소를 고르거나 직접 고쳐 보세요">
      <Choice
        label="예시 주소 고르기"
        value={preset}
        onChange={(v) => {
          setInput(v);
          setFocus(null);
        }}
        options={PRESETS.map((p, i) => ({ value: p, text: PRESET_NAMES[i] }))}
      />
      <div>
        <label htmlFor={`${id}-url`} className="block text-label font-semibold">
          주소
        </label>
        <input
          id={`${id}-url`}
          data-scroll-ok
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          inputMode="url"
          className="min-h-11 w-full rounded-md border border-line bg-surface px-3 font-mono text-body dark:border-line-dark dark:bg-surface-dark"
        />
      </div>

      {"error" in result ? (
        <p className="text-body text-destructive dark:text-destructive-dark" aria-live="polite">
          {result.error}
        </p>
      ) : (
        <Anatomy url={result.url} focus={focus} pick={pick} dim={dim} />
      )}
    </SimPanel>
  );
}

function Anatomy({
  url: u,
  focus,
  pick,
  dim,
}: {
  url: URL;
  focus: PieceKey | null;
  pick: (k: PieceKey) => void;
  dim: (k: PieceKey | PieceKey[]) => string;
}) {
  const scheme = u.protocol.slice(0, -1);
  const port = u.port || DEFAULT_PORT[u.protocol];
  const ipHost = isLoopbackOrIp(u.hostname);
  const pairs = [...u.searchParams.entries()];
  const encoded = (u.pathname + u.search).includes("%");

  // 주소창에 보이는 모양으로 자른 조각. 포트는 생략돼도 자리를 보여 준다(점선).
  const pieces: { key: PieceKey; text: string; ghost?: boolean }[] = [
    { key: "scheme", text: u.protocol + "//" },
    { key: "host", text: u.hostname },
    { key: "port", text: ":" + port, ghost: !u.port },
    { key: "path", text: readable(u.pathname) },
  ];
  if (u.search) pieces.push({ key: "query", text: readable(u.search) });
  if (u.hash) pieces.push({ key: "hash", text: readable(u.hash) });

  const notes: Record<PieceKey, string> = {
    scheme:
      scheme === "https"
        ? "https는 \"암호를 걸어 주고받자\"는 뜻이에요. 그래서 TLS 악수를 하고, 기본 창구는 443번이에요."
        : "http는 암호 없이 주고받아요. TLS 악수가 없고, 기본 창구는 80번이에요. 내 컴퓨터 안 연습 서버에서 흔해요.",
    host: ipHost
      ? `${u.hostname}은 이미 숫자 주소(또는 내 컴퓨터 자신)라 DNS에 물어볼 게 없어요. 요청의 Host 헤더에는 그대로 실려요.`
      : `DNS에 "${u.hostname}의 IP 주소가 뭐예요?" 하고 물어볼 이름이에요. 요청의 Host 헤더에도 실려요.`,
    port: u.port
      ? `컴퓨터 한 대 안의 창구 번호예요. ${port}번 창구에 선을 이어요. 기본값이 아니라서 Host 헤더에도 붙어요.`
      : `주소에는 없지만 ${scheme}의 기본 포트(default port) ${port}번 창구에 선을 이어요. 생략된 자리를 점선으로 보여 줬어요.`,
    path: "서버 안에서 무엇을 달라는지예요. 요청줄(request line)에 그대로 실려요.",
    query: "? 뒤 전체가 쿼리 문자열(query string)이고, 이름=값 한 쌍이 쿼리 매개변수(query parameter)예요. 여럿이면 &로 잇고, 경로와 함께 요청줄에 실려요.",
    hash: "# 뒤는 서버로 가지 않아요. 받은 페이지 안에서 위치를 찾을 때 브라우저만 써요.",
  };

  const toneText = (k: PieceKey) => (PIECE_STAGE[k] ? STAGE_TONE[PIECE_STAGE[k]!].text : MUTED);
  const toneBar = (k: PieceKey) => (PIECE_STAGE[k] ? STAGE_TONE[PIECE_STAGE[k]!].solid : "bg-line dark:bg-line-dark");

  return (
    <>
      {/* 주소 조각. 하나를 누르면 그 조각이 가는 곳만 또렷해진다. */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-end gap-x-0.5 gap-y-2 rounded-md bg-surface-2 px-2 py-2.5 dark:bg-surface-2-dark" role="group" aria-label="주소 조각">
          {pieces.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => pick(p.key)}
              aria-pressed={focus === p.key}
              className={`tap-feedback flex min-h-11 max-w-full min-w-0 flex-col items-stretch rounded-sm px-0.5 pt-1 text-left transition-opacity ${dim(p.key)} ${
                focus === p.key ? "bg-surface ring-2 ring-foreground dark:bg-surface-dark dark:ring-foreground-dark" : ""
              }`}
            >
              <span
                className={`font-mono text-body font-semibold break-all ${p.ghost ? `border border-dashed border-line px-0.5 dark:border-line-dark ${MUTED}` : toneText(p.key)} ${
                  p.key === "hash" ? "line-through decoration-2" : ""
                }`}
              >
                {p.text}
              </span>
              <span className={`mt-1 h-1 w-full rounded-sm ${p.ghost ? "bg-line dark:bg-line-dark" : toneBar(p.key)}`} aria-hidden="true" />
              <span className="flex flex-col pt-0.5 pb-1 text-label leading-tight whitespace-nowrap">
                <span className="font-semibold">
                  {PIECE_NAME[p.key]}
                  {p.ghost ? "(생략)" : ""}
                </span>
                <span lang="en" className={`font-mono ${MUTED}`}>
                  {PIECE_EN[p.key]}
                </span>
              </span>
            </button>
          ))}
        </div>
        <p className="text-label leading-relaxed break-keep" aria-live="polite">
          {focus ? (
            <>
              <Term ko={PIECE_NAME[focus]} en={PIECE_EN[focus]} className={`font-bold ${toneText(focus)}`} /> {notes[focus]}
            </>
          ) : (
            <span className={MUTED}>조각을 누르면 그 조각이 하는 일과 가는 곳만 또렷하게 보여요.</span>
          )}
        </p>
      </div>

      <p className={`flex items-center justify-center gap-1.5 text-label font-semibold ${MUTED}`}>
        <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
        주소는 세 갈래로 나뉘어 쓰여요
        <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* 갈래 1: 연결 준비 */}
        <div className="flex min-w-0 flex-col gap-2 border-2 border-foreground p-3 dark:border-foreground-dark">
          <p className="flex items-center gap-1.5 text-label font-bold">
            <Plug className="h-4 w-4 shrink-0" aria-hidden="true" />
            연결 준비에 쓰여요
          </p>
          <ul className="flex flex-col gap-2 text-label leading-snug">
            <Route stage="dns" name="DNS" className={dim("host")}>
              {ipHost ? (
                <>
                  <span className="font-mono">{u.hostname}</span>은 숫자 주소라 <strong>건너뜀</strong>
                </>
              ) : (
                <>
                  <span className={`font-mono font-semibold ${STAGE_TONE.dns.text}`}>{u.hostname}</span>의 IP 묻기
                </>
              )}
            </Route>
            <Route stage="tcp" name="TCP" className={dim("port")}>
              <span className={`font-mono font-semibold ${STAGE_TONE.tcp.text}`}>{port}</span>번 창구에 선 잇기
            </Route>
            <Route stage="tls" name="TLS" className={dim("scheme")}>
              {scheme === "https" ? (
                <span className="inline-flex items-center gap-1">
                  <Lock className={`h-3.5 w-3.5 shrink-0 ${STAGE_TONE.tls.text}`} aria-hidden="true" />
                  <span className={`font-mono font-semibold ${STAGE_TONE.tls.text}`}>https</span>라 암호 맞추기
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <LockOpen className={`h-3.5 w-3.5 shrink-0 ${MUTED}`} aria-hidden="true" />
                  <span className="font-mono">http</span>라 <strong>없음</strong>
                </span>
              )}
            </Route>
          </ul>
        </div>

        {/* 갈래 2: 요청 편지 */}
        <div className="flex min-w-0 flex-col gap-2 border-2 border-foreground p-3 dark:border-foreground-dark">
          <p className="flex items-center gap-1.5 text-label font-bold">
            <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
            요청 편지에 실려요
          </p>
          <div data-scroll-ok className="overflow-x-auto font-mono text-label leading-relaxed whitespace-pre" aria-label="이 주소로 나가는 요청의 첫 부분">
            <PartName className={dim(["path", "query"])}>
              <Term ko="요청줄" en="request line" />
            </PartName>
            <span className={dim([])}>GET </span>
            <span className={`font-semibold ${STAGE_TONE.http.text} ${dim("path")}`}>{u.pathname}</span>
            {u.search ? (
              <span className={`font-semibold underline decoration-dashed underline-offset-4 ${STAGE_TONE.http.text} ${dim("query")}`}>{u.search}</span>
            ) : null}
            <span className={dim([])}> HTTP/1.1</span>
            {"\n"}
            <PartName className={dim(["host", "port"])}>
              <Term ko="헤더 필드" en="header field" />
            </PartName>
            <span className={dim(["host", "port"])}>Host: </span>
            <span className={`font-semibold ${STAGE_TONE.dns.text} ${dim("host")}`}>{u.hostname}</span>
            {u.port ? <span className={`font-semibold ${STAGE_TONE.tcp.text} ${dim("port")}`}>:{u.port}</span> : null}
          </div>
          {pairs.length > 0 ? (
            <ul className={`flex flex-col gap-0.5 font-mono text-label ${dim("query")}`} aria-label="쿼리 매개변수의 이름과 값">
              <li className={`font-sans font-semibold break-keep ${MUTED}`}>
                <Term ko="쿼리 매개변수" en="query parameter" /> {pairs.length}개
              </li>
              {pairs.map(([k, v], i) => (
                <li key={i} className="break-all">
                  <span className={MUTED}>{k} =</span> {v}
                </li>
              ))}
            </ul>
          ) : null}
          <p className={`mt-auto text-label leading-relaxed break-keep ${MUTED}`}>
            {encoded
              ? "한글이나 빈칸은 퍼센트 인코딩(percent-encoding)으로 바뀌어 나가요(디는 %EB%94%94, 빈칸은 %20). 서버가 받아서 다시 글자로 풀어요."
              : "요청줄은 메서드(method), 요청 대상(request-target), HTTP 버전(HTTP-version) 세 칸이에요. 스킴은 편지에 없고, 호스트 이름은 Host 헤더에 따로 실려요."}
          </p>
        </div>
      </div>

      {/* 갈래 3: 서버로 안 감 */}
      <div
        className={`flex min-w-0 items-start gap-2 border-2 border-dashed border-line px-3 py-2.5 text-label leading-snug dark:border-line-dark ${dim("hash")}`}
      >
        <Trash2 className={`mt-0.5 h-4 w-4 shrink-0 ${MUTED}`} aria-hidden="true" />
        <p className="min-w-0 break-keep">
          <span className="font-bold">서버로 안 가요: </span>
          {u.hash ? (
            <>
              <span className="font-mono break-all line-through decoration-2">{readable(u.hash)}</span>
              <span className={MUTED}> 프래그먼트(fragment)는 브라우저가 받은 페이지 안에서 위치를 찾을 때만 써요.</span>
            </>
          ) : (
            <span className={MUTED}>이 주소에는 # 뒤 프래그먼트(fragment)가 없어요. 검색 주소를 골라 보세요.</span>
          )}
        </p>
      </div>
    </>
  );
}

// 원문 줄 위에 적는 그 줄의 이름. 원문 글자와 섞이지 않게 본문 글꼴로, 한 줄을 통째로 차지한다.
function PartName({ className = "", children }: { className?: string; children: ReactNode }) {
  return <span className={`block font-sans font-semibold transition-opacity ${MUTED} ${className}`}>{children}</span>;
}

function Route({
  stage,
  name,
  className = "",
  children,
}: {
  stage: Stage;
  name: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <li className={`flex min-w-0 items-baseline gap-2 transition-opacity ${className}`}>
      <span className={`w-11 shrink-0 rounded-sm px-1 py-0.5 text-center text-label font-bold text-surface dark:text-background-dark ${STAGE_TONE[stage].solid}`}>
        {name}
      </span>
      <span className="min-w-0 break-keep wrap-anywhere">{children}</span>
    </li>
  );
}
