"use client";

// 2편 시뮬레이터: 26회차 회원가입 폼(이름, 비밀번호)을 채우고 method를 바꾸면, 실제로 나가는
// 편지와 서버의 답이 바뀐다. GET이면 값이 첫 줄 주소 ? 뒤로 가고, POST면 본문으로 가면서
// Content-Length와 Content-Type이 생긴다.
//
// 편지 모양은 2026-12-02 이 맥에서 카페 API(server.py, FastAPI 0.165.0)에 curl 8.7.1로 보낸 것과 같다.
// - POST: curl -v --data-urlencode 'userName=kim' --data-urlencode 'pwd=1234' http://127.0.0.1:8000/signup
//   → 헤더 순서 Host, User-Agent, Accept, Content-Length, Content-Type. 답 200 {"userName":"kim","pwd_length":4}
// - GET: 같은 명령에 -G → GET /signup?userName=kim&pwd=1234, 답 405 allow: POST {"detail":"Method Not Allowed"}
//   (/signup은 @app.post로만 열려 있다)
// - 값 바꾸기는 curl --data-urlencode 규칙 그대로다: 영문, 숫자, - . _ ~ 는 그대로, 빈칸은 +,
//   나머지는 %와 소문자 16진수('김 하늘' → %ea%b9%80+%ed%95%98%eb%8a%98, & → %26 으로 확인).
// - 200 답의 본문은 서버 코드 한 줄({"userName": userName, "pwd_length": len(pwd)})과 같은 규칙으로 만든다.
//   content-length는 그 본문의 UTF-8 바이트 수다('김 하늘' + 11글자 비밀번호 → 41바이트로 확인).

import { useId, useState, type ReactNode } from "react";
import { Globe } from "lucide-react";
import { Choice, SimPanel } from "@/components/http/http-kit";
import { Term, TermList } from "@/components/http/http-term";
import { CodeLines, MUTED, StatusChip } from "@/components/http/l2-wire";

type Method = "GET" | "POST";

const NAME_TONE = "text-action dark:text-action-dark";
const PWD_TONE = "text-accent dark:text-accent-dark";
const NEW_LINE = "bg-warn/15 dark:bg-warn-dark/20";

// 원문 줄 묶음 위에 적는 공식 명칭. 원문 칸의 너비를 넓히지 않게 너비 0에서 시작해 칸 너비만큼만 차지한다.
function PartName({ ko, en, gap = false }: { ko: string; en: string; gap?: boolean }) {
  return <Term ko={ko} en={en} className={`w-0 min-w-full font-sans font-semibold whitespace-normal ${gap ? "mt-1.5" : ""} ${MUTED}`} />;
}

// curl --data-urlencode 와 같은 규칙
function enc(value: string): string {
  let out = "";
  for (const byte of new TextEncoder().encode(value)) {
    const ch = String.fromCharCode(byte);
    if (/[A-Za-z0-9\-._~]/.test(ch)) out += ch;
    else if (byte === 0x20) out += "+";
    else out += "%" + byte.toString(16).padStart(2, "0");
  }
  return out;
}

const bytes = (s: string) => new TextEncoder().encode(s).length;
const shellQuote = (s: string) => `'${s.replaceAll("'", "'\\''")}'`;

export function RequestBuilder() {
  const id = useId();
  const [name, setName] = useState("kim");
  const [pwd, setPwd] = useState("1234");
  const [method, setMethod] = useState<Method>("POST");

  const filled = name.length > 0 && pwd.length > 0;
  const pairs: ReactNode = (
    <>
      userName=<span className={`font-bold ${NAME_TONE}`}>{enc(name)}</span>&amp;pwd=<span className={`font-bold ${PWD_TONE}`}>{enc(pwd)}</span>
    </>
  );
  const payload = `userName=${enc(name)}&pwd=${enc(pwd)}`;
  const changed = enc(name) !== name || enc(pwd) !== pwd;
  const resBody = method === "POST" ? `{"userName":${JSON.stringify(name)},"pwd_length":${[...pwd].length}}` : '{"detail":"Method Not Allowed"}';
  const command = `curl -v ${method === "GET" ? "-G " : ""}--data-urlencode ${shellQuote(`userName=${name}`)} --data-urlencode ${shellQuote(`pwd=${pwd}`)} http://127.0.0.1:8000/signup`;

  return (
    <SimPanel label="요청 만들기: 폼을 채우고 method를 바꿔 보세요">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* 왼쪽: 26회차 폼 */}
        <div className="flex min-w-0 flex-col gap-3 sm:w-5/12">
          <div className="flex flex-col gap-3 border-2 border-foreground p-3 dark:border-foreground-dark">
            <p className="font-mono text-label break-all">
              {'<form action="/signup" method="'}
              <strong>{method.toLowerCase()}</strong>
              {'">'}
            </p>
            <div>
              <label htmlFor={`${id}-name`} className={`block text-label font-semibold ${NAME_TONE}`}>
                이름 (userName)
              </label>
              <input
                id={`${id}-name`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={20}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                className="min-h-11 w-full rounded-md border border-line bg-surface px-3 font-mono text-body dark:border-line-dark dark:bg-surface-dark"
              />
            </div>
            <div>
              <label htmlFor={`${id}-pwd`} className={`block text-label font-semibold ${PWD_TONE}`}>
                비밀번호 (pwd)
              </label>
              <input
                id={`${id}-pwd`}
                type="password"
                value={pwd}
                onChange={(e) => setPwd(e.target.value)}
                maxLength={20}
                autoComplete="off"
                className="min-h-11 w-full rounded-md border border-line bg-surface px-3 font-mono text-body dark:border-line-dark dark:bg-surface-dark"
              />
              <p className={`mt-1 text-label leading-snug break-keep ${MUTED}`}>화면에서는 점으로 가려져요. 편지에서는 어떨까요?</p>
            </div>
            <Choice
              label="method 고르기"
              value={method}
              onChange={setMethod}
              options={[
                { value: "GET", text: "method=get" },
                { value: "POST", text: "method=post" },
              ]}
            />
          </div>

          {/* 주소창 */}
          <div className="flex flex-col gap-1">
            <p className={`text-label font-semibold ${MUTED}`}>보낸 뒤 주소창</p>
            <div className="flex min-w-0 items-center gap-2 rounded-full border border-line bg-surface-2 px-3 py-2 dark:border-line-dark dark:bg-surface-2-dark">
              <Globe className={`h-4 w-4 shrink-0 ${MUTED}`} aria-hidden="true" />
              <span className="min-w-0 font-mono text-label break-all">
                127.0.0.1:8000/signup
                {method === "GET" && filled ? <>?{pairs}</> : null}
              </span>
            </div>
            <p className={`text-label leading-snug break-keep ${MUTED}`}>
              {method === "GET" ? "값이 주소에 그대로 보이고 방문 기록에도 남아요." : "값이 주소에 안 보여요. 편지 본문에 실렸어요."}
            </p>
          </div>
        </div>

        {/* 오른쪽: 나가는 편지와 서버의 답 */}
        <div className="flex min-w-0 flex-col gap-3 sm:w-7/12" aria-live="polite">
          {filled ? (
            <>
              <div className="flex min-w-0 flex-col border border-l-4 border-line border-l-foreground bg-surface dark:border-line-dark dark:border-l-foreground-dark dark:bg-surface-dark">
                <p className="px-3 pt-2 text-label font-bold">나가는 편지</p>
                <div data-scroll-ok className="overflow-x-auto px-3 py-2">
                  <div className="flex w-max min-w-full flex-col font-mono text-label leading-relaxed whitespace-pre">
                    <PartName ko="요청줄" en="request line" />
                    <span className="font-bold">
                      {method} /signup{method === "GET" ? <>?{pairs}</> : null} HTTP/1.1
                    </span>
                    <PartName ko="헤더 필드" en="header fields" gap />
                    <span>Host: 127.0.0.1:8000</span>
                    <span>User-Agent: curl/8.7.1</span>
                    <span>Accept: */*</span>
                    {method === "POST" ? (
                      <>
                        <span className={`font-semibold ${NEW_LINE}`}>Content-Length: {bytes(payload)}</span>
                        <span className={`font-semibold ${NEW_LINE}`}>Content-Type: application/x-www-form-urlencoded</span>
                      </>
                    ) : null}
                    <span className="my-1.5 border-t border-dashed border-line dark:border-line-dark" aria-hidden="true" />
                    <PartName ko="메시지 본문" en="message body" />
                    <span>{method === "POST" ? pairs : <span className={`font-sans ${MUTED}`}>(본문 없음)</span>}</span>
                  </div>
                </div>
                <p className="border-t border-line px-3 py-2 text-label leading-snug break-keep dark:border-line-dark">
                  {method === "GET" ? (
                    <>
                      본문이 없어서 값이 <strong>요청줄의 요청 대상(request-target) ? 뒤</strong>에 쿼리 문자열(query string)로 붙었어요. 본문이 없으니 <span className="font-mono">Content-Length</span>도{" "}
                      <span className="font-mono">Content-Type</span>도 없어요.
                    </>
                  ) : (
                    <>
                      값이 <strong>메시지 본문(message body)</strong>으로 갔어요. 본문이 생기니 칠한 두 줄이 따라 생겼어요: 길이 {bytes(payload)}바이트와 &quot;폼 모양&quot;이라는 라벨(미디어 타입, media type).
                    </>
                  )}
                  {changed ? " 한글, 빈칸, 기호는 %와 +로 바뀌어 실려요(퍼센트 인코딩, percent-encoding)." : ""} 비밀번호는 어느 쪽이든 편지에 글자 그대로 있어요.
                </p>
              </div>

              <div className="flex min-w-0 flex-col border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
                <p className="flex flex-wrap items-center gap-2 px-3 pt-2 text-label font-bold">
                  서버의 답
                  {method === "POST" ? <StatusChip status={200} text="OK" /> : <StatusChip status={405} text="Method Not Allowed" />}
                </p>
                <div data-scroll-ok className="overflow-x-auto px-3 py-2">
                  <div className="flex w-max min-w-full flex-col font-mono text-label leading-relaxed whitespace-pre">
                    <PartName ko="상태줄" en="status line" />
                    <span className="font-bold">{method === "POST" ? "HTTP/1.1 200 OK" : "HTTP/1.1 405 Method Not Allowed"}</span>
                    <PartName ko="헤더 필드" en="header fields" gap />
                    <span>server: uvicorn</span>
                    {method === "GET" ? <span className={`font-semibold ${NEW_LINE}`}>allow: POST</span> : null}
                    <span>content-length: {bytes(resBody)}</span>
                    <span>content-type: application/json</span>
                    <span className="my-1.5 border-t border-dashed border-line dark:border-line-dark" aria-hidden="true" />
                    <PartName ko="메시지 본문" en="message body" />
                    <span>{resBody}</span>
                  </div>
                </div>
                <p className="border-t border-line px-3 py-2 text-label leading-snug break-keep dark:border-line-dark">
                  {method === "POST"
                    ? "서버가 본문에서 이름과 비밀번호를 꺼냈어요. 비밀번호는 그대로 돌려주지 않고 길이만 돌려줘요."
                    : "편지는 잘 도착했지만, 이 서버의 /signup은 @app.post로만 열려 있어요. 그래서 \"GET은 안 받아요\"(405)라고 답하고, allow 줄에 받는 메서드를 적어 줘요."}
                </p>
              </div>

              <TermList
                wide
                items={
                  method === "GET"
                    ? [
                        { code: "GET", ko: "메서드", en: "method" },
                        { code: "?userName=...&pwd=...", ko: "쿼리 문자열", en: "query string" },
                        { code: "405", ko: "상태 코드", en: "status code" },
                        { code: "Method Not Allowed", ko: "사유 구절", en: "reason phrase" },
                      ]
                    : [
                        { code: "POST", ko: "메서드", en: "method" },
                        { code: "/signup", ko: "요청 대상", en: "request-target" },
                        { code: "application/x-www-form-urlencoded", ko: "미디어 타입", en: "media type", note: "폼 모양이라는 뜻" },
                        { code: "200", ko: "상태 코드", en: "status code" },
                        { code: "OK", ko: "사유 구절", en: "reason phrase" },
                      ]
                }
              />
              <CodeLines label="터미널에서 똑같이 보내려면" text={command} />
            </>
          ) : (
            <p className={`text-body leading-relaxed break-keep ${MUTED}`}>이름과 비밀번호를 한 글자 이상 넣으면 편지가 만들어져요.</p>
          )}
        </div>
      </div>
    </SimPanel>
  );
}
