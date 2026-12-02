"use client";

// 1편: 주소 한 줄을 조각으로 가른다. 가르는 일은 브라우저의 URL 파서(new URL)가 그대로 한다.
// 그래서 한글이 퍼센트 인코딩으로 바뀌는 것, 기본 포트가 빠지는 것, # 뒤가 서버로 안 가는
// 것이 실제 브라우저와 같다. 아래 "나가는 요청"은 HTTP/1.1 요청의 첫 줄과 Host 헤더 모양이다.

import { useId, useState } from "react";
import { Choice, MessageText, MUTED, SimPanel } from "@/components/http/http-kit";

const PRESETS = [
  "https://example.com/",
  "https://www.google.com/search?q=http&hl=ko#top",
  "http://127.0.0.1:8000/menus?category=디저트",
] as const;

const DEFAULT_PORT: Record<string, string> = { "http:": "80", "https:": "443" };

type Part = { key: string; name: string; text: string; tone: string; note: string };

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

export function UrlAnatomy() {
  const id = useId();
  const [input, setInput] = useState<string>(PRESETS[1]);
  const result = parse(input);
  const preset = (PRESETS as readonly string[]).includes(input) ? input : "";

  let parts: Part[] = [];
  let request = "";
  if ("url" in result) {
    const u = result.url;
    const scheme = u.protocol.slice(0, -1);
    const port = u.port || DEFAULT_PORT[u.protocol];
    parts = [
      {
        key: "scheme",
        name: "스킴",
        text: u.protocol + "//",
        tone: "text-accent dark:text-accent-dark",
        note: scheme === "https" ? "암호를 걸어 주고받는 HTTP예요." : "암호 없는 HTTP예요. 내 컴퓨터 안 연습 서버에서 흔해요.",
      },
      {
        key: "host",
        name: "호스트",
        text: u.hostname,
        tone: "text-action dark:text-action-dark",
        note: /^[\d.]+$/.test(u.hostname)
          ? "이미 숫자 주소(IP)라서 DNS에 물어볼 게 없어요. 127.0.0.1은 내 컴퓨터 자신이에요."
          : "DNS에 \"이 이름의 IP 주소가 뭐예요?\" 하고 물어볼 이름이에요.",
      },
      {
        key: "port",
        name: "포트",
        text: u.port ? ":" + u.port : "",
        tone: "text-warn dark:text-warn-dark",
        note: u.port
          ? `컴퓨터 한 대 안의 창구 번호예요. ${port}번 창구로 가요.`
          : `주소에는 없지만 ${scheme}의 기본값 ${port}번으로 가요.`,
      },
      {
        key: "path",
        name: "경로",
        text: u.pathname,
        tone: "text-ok dark:text-ok-dark",
        note: "서버 안에서 무엇을 달라는지예요. 요청 첫 줄에 그대로 실려요.",
      },
      {
        key: "query",
        name: "쿼리",
        text: u.search,
        tone: "text-destructive dark:text-destructive-dark",
        note: u.search
          ? "? 뒤의 이름=값 묶음이에요. 여럿이면 &로 잇고, 경로와 함께 요청 첫 줄에 실려요."
          : "이 주소에는 없어요.",
      },
      {
        key: "hash",
        name: "조각",
        text: u.hash,
        tone: MUTED,
        note: u.hash
          ? "# 뒤는 서버로 가지 않아요. 받은 페이지 안에서 위치를 찾을 때 브라우저만 써요."
          : "이 주소에는 없어요.",
      },
    ];
    request = `GET ${u.pathname}${u.search} HTTP/1.1\nHost: ${u.host}`;
  }

  const queryPairs = "url" in result ? [...result.url.searchParams.entries()] : [];
  const encoded =
    "url" in result && (result.url.pathname + result.url.search).includes("%");

  return (
    <SimPanel label="주소 분해기: 주소를 고르거나 직접 고쳐 보세요">
      <Choice
        label="예시 주소 고르기"
        value={preset}
        onChange={(v) => setInput(v)}
        options={PRESETS.map((p, i) => ({ value: p, text: ["간단한 주소", "검색 주소", "수업 API 주소"][i] }))}
      />
      <div>
        <label htmlFor={`${id}-url`} className="block text-label font-semibold">
          주소
        </label>
        <input
          id={`${id}-url`}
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
        <>
          <p className="rounded-md bg-surface-2 px-3 py-3 font-mono text-body font-semibold break-all dark:bg-surface-2-dark" aria-label="조각별로 색을 입힌 주소">
            {parts.map((p) => (p.text ? <span key={p.key} className={p.tone}>{p.text}</span> : null))}
          </p>

          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {parts.map((p) => (
              <li key={p.key} className="min-w-0 border border-line px-3 py-2.5 dark:border-line-dark">
                <p className="flex min-w-0 items-baseline gap-2">
                  <span className={`shrink-0 text-label font-bold ${p.tone}`}>{p.name}</span>
                  <span className="min-w-0 truncate font-mono text-label">
                    {p.key === "port" && !p.text ? (
                      <span className={MUTED}>(생략)</span>
                    ) : p.text ? (
                      p.text
                    ) : (
                      <span className={MUTED}>없음</span>
                    )}
                  </span>
                </p>
                <p className={`mt-1 text-label leading-relaxed ${MUTED}`}>{p.note}</p>
                {p.key === "query" && queryPairs.length > 0 ? (
                  <ul className="mt-1.5 flex flex-col gap-0.5 font-mono text-label">
                    {queryPairs.map(([k, v], i) => (
                      <li key={i} className="break-all">
                        {k} = {v}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>

          <MessageText title="이 주소로 나가는 요청의 첫 부분" dir="out">
            {request}
          </MessageText>
          <p className={`-mt-2 text-label leading-relaxed ${MUTED}`} aria-live="polite">
            {encoded
              ? "한글이나 빈칸은 퍼센트 인코딩으로 바뀌어 나가요(디는 %EB%94%94, 빈칸은 %20). 서버가 받아서 다시 글자로 풀어요."
              : "스킴과 호스트는 첫 줄에 없어요. 연결은 이미 그 서버로 맺었고, 호스트 이름은 Host 헤더에 따로 실려요."}
          </p>
        </>
      )}
    </SimPanel>
  );
}
