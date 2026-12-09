"use client";

// 5편: JWT 세 조각을 풀어 읽고, 내용을 고쳐서 보내 본다. "누구나 읽지만 못 고친다"를 손으로 느끼는 칸.
// - 앞 두 조각은 이 화면에서 실제로 base64url을 풀고 다시 묶는다(브라우저의 atob, btoa).
//   그래서 role을 바꾸면 가운데 조각 글자가 실제로 달라진다.
// - 서버의 검사 결과는 2026-12-02 이 맥의 카페 API(PyJWT 2.15.1, HS256, 비밀 키 class-demo-secret)에
//   고친 토큰을 직접 보내 받은 응답이다. 내용 네 가지(role 둘 x exp 둘) x 도장 두 가지 x 주소 둘을
//   모두 보내 봤다.
// - "서버가 다시 계산한 도장"은 그 비밀 키로 HMAC-SHA256을 계산한 실제 값이다(아래 SIGNED 표).
//   "서버 비밀 키로 다시 찍기"를 고르면 그 도장을 붙인 토큰이 되고, 서버는 받아들인다(실측).

import { useState, type ReactNode } from "react";
import { Lock, LockOpen, RotateCcw, Stamp } from "lucide-react";
import { Choice, MUTED, SimPanel } from "@/components/http/http-kit";
import { Term, TermList } from "@/components/http/http-term";
import { C, Msg, TINT, type Tint } from "@/components/http/l5-kit";

const HEADER_B64 = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9";
const ORIGINAL_SIG = "5OnmYop_AAYoj8u72GXtwzFnLZDsp8aeLvpI9Gp7uBc";
const EXP_ORIGINAL = 1796211200; // 2026-12-02 20:33 (한국 시간)
const EXP_LATER = 1827747200; // 2027-12-02 20:33 (한국 시간)

type Role = "member" | "admin";
type Exp = "original" | "later";
type Seal = "kept" | "resigned";
type Path = "/me-token" | "/admin/sales";

// 내용(JSON 글자)마다 서버 비밀 키로 계산한 진짜 도장.
const SIGNED: Record<string, string> = {
  '{"sub":"kim","role":"member","exp":1796211200}': "5OnmYop_AAYoj8u72GXtwzFnLZDsp8aeLvpI9Gp7uBc",
  '{"sub":"kim","role":"member","exp":1827747200}': "KqvpoctMQ-m49jQbV_kuTPaX9ACkKukpzbTpcYAKbok",
  '{"sub":"kim","role":"admin","exp":1796211200}': "TqRReVfWXdAub475tcshFDGjaTn7g28seeFsWM5eUIQ",
  '{"sub":"kim","role":"admin","exp":1827747200}': "B8s4olR7ZJMi3sc63ZE35JBBMu9mJ5lsLUgt3gkyDao",
};

function b64urlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(b64: string): string {
  const padded = b64.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

const reply = (first: string, length: number, body: string) =>
  `HTTP/1.1 ${first}\nserver: uvicorn\ncontent-length: ${length}\ncontent-type: application/json\n\n${body}`;

// 조각 색: 머리 = 파랑, 내용 = 주황, 도장 = 초록.
// 공식 명칭(RFC 7519, RFC 7515): 머리 = 헤더(header), 내용 = 페이로드(payload), 도장 = 서명(signature).
// 페이로드의 항목 하나하나는 클레임(claim)이다.
const PART: Record<"head" | "body" | "seal", Tint> = { head: "blue", body: "rust", seal: "ok" };

export function JwtInspector() {
  const [role, setRole] = useState<Role>("member");
  const [exp, setExp] = useState<Exp>("original");
  const [seal, setSeal] = useState<Seal>("kept");
  const [path, setPath] = useState<Path>("/admin/sales");

  const header = b64urlDecode(HEADER_B64);
  const payload = JSON.stringify({ sub: "kim", role, exp: exp === "original" ? EXP_ORIGINAL : EXP_LATER });
  const payloadB64 = b64urlEncode(payload);
  const trueSig = SIGNED[payload];
  const sig = seal === "kept" ? ORIGINAL_SIG : trueSig;
  const edited = role !== "member" || exp !== "original";
  const valid = sig === trueSig;

  // 원래 내용 조각과 달라진 글자 자리부터 끝까지를 짚는다.
  const originalB64 = b64urlEncode(JSON.stringify({ sub: "kim", role: "member", exp: EXP_ORIGINAL }));
  let same = 0;
  while (same < payloadB64.length && payloadB64[same] === originalB64[same]) same += 1;

  const status = !valid ? 401 : path === "/me-token" ? 200 : role === "admin" ? 200 : 403;
  const response = !valid
    ? reply("401 Unauthorized", 45, '{"detail":"토큰이 올바르지 않아요"}')
    : path === "/me-token"
      ? reply("200 OK", 14, '{"name":"kim"}')
      : role === "admin"
        ? reply("200 OK", 11, '{"total":0}')
        : reply("403 Forbidden", 43, '{"detail":"관리자만 볼 수 있어요"}');

  let verdict: ReactNode;
  if (!valid) {
    verdict = (
      <>
        내용을 고치자 서버가 다시 계산한 도장이 달라졌어요. 토큰에 붙은 옛 도장과 맞지 않으니 서버는 내용을 읽어 보지도 않고 401로 거절해요.
        고친 내용에 맞는 도장은 비밀 키가 있어야만 만들 수 있어요.
      </>
    );
  } else if (seal === "resigned" && edited) {
    verdict = (
      <>
        비밀 키로 도장을 다시 찍으니 고친 내용이 그대로 통해요. 그래서 비밀 키는 서버 밖으로 나가면 안 돼요. 키를 아는 사람은 누구의 토큰이든 만들 수 있어요.
      </>
    );
  } else if (status === 403) {
    verdict = (
      <>
        도장이 맞아서 서버는 토큰을 믿고 읽었어요. kim인 건 알지만 <C>role</C>이 <C>member</C>라 관리자 주소는 403이에요. 위에서 <C>role</C>을 <C>admin</C>으로 고쳐 보세요.
      </>
    );
  } else {
    verdict = <>도장이 맞아서 서버는 토큰에 적힌 대로 믿어요. 장부를 찾아보지 않고 <C>sub</C>만 읽어 kim이라고 답해요.</>;
  }

  const reset = () => {
    setRole("member");
    setExp("original");
    setSeal("kept");
  };

  return (
    <SimPanel label="JWT 검사기: 풀어 읽고, 고쳐서 보내 보세요">
      {/* 1. 토큰 한 줄 */}
      <div className="flex flex-col gap-1.5">
        <p className="text-label font-bold break-keep">1. JWT(JSON Web Token)는 점으로 나뉜 세 조각이에요</p>
        <p className="rounded-md bg-surface-2 px-3 py-2.5 font-mono text-label leading-relaxed font-semibold break-all dark:bg-surface-2-dark" aria-label="토큰">
          <span className={TINT[PART.head].text}>{HEADER_B64}</span>
          <span className={MUTED}>.</span>
          <span className={TINT[PART.body].text}>{payloadB64.slice(0, same)}</span>
          {same < payloadB64.length ? (
            <span className={`${TINT[PART.body].text} ${TINT[PART.body].soft} underline decoration-2 underline-offset-4`}>{payloadB64.slice(same)}</span>
          ) : null}
          <span className={MUTED}>.</span>
          <span className={`${TINT[PART.seal].text} ${seal === "resigned" && edited ? `${TINT[PART.seal].soft} underline decoration-2 underline-offset-4` : ""}`}>{sig}</span>
        </p>
        <p className={`flex flex-wrap gap-x-4 gap-y-1 text-label ${MUTED}`}>
          <Legend tint={PART.head} ko="머리: 헤더" en="header" />
          <Legend tint={PART.body} ko="내용: 페이로드" en="payload" />
          <Legend tint={PART.seal} ko="도장: 서명" en="signature" />
          {edited ? <span>밑줄 친 곳이 원래 토큰과 달라진 글자예요.</span> : null}
        </p>
      </div>

      {/* 2. 풀어 읽기 */}
      <div className="flex flex-col gap-2">
        <p className="text-label font-bold break-keep">2. 앞 두 조각은 누구나 풀어 읽어요 (base64url 디코딩, 암호가 아니에요)</p>
        <div className="grid grid-cols-1 gap-3">
          <PartCard tint={PART.head} title="머리" ko="헤더" en="header" open>
            <Json>{header}</Json>
            <TermList
              items={[
                { code: "alg", en: "algorithm", note: "서명하는 방식. HS256은 HMAC SHA-256" },
                { code: "typ", en: "type", note: "이게 JWT라는 표시" },
              ]}
            />
          </PartCard>

          <PartCard tint={PART.body} title="내용" ko="페이로드" en="payload" open>
            <Json>{payload}</Json>
            <TermList
              title="항목 하나하나의 이름은 클레임 (claim)"
              items={[
                { code: "sub", en: "subject", note: "누구의 토큰인지" },
                { code: "role", note: "권한. 이 서버가 정해 넣은 클레임" },
                { code: "exp", en: "expiration time", note: `만료 시각(${exp === "original" ? "2026-12-02 20:33" : "2027-12-02 20:33"}, 한국 시간)` },
              ]}
            />
            <div className="flex flex-col gap-1.5 border-t border-line pt-2 dark:border-line-dark">
              <p className="text-label font-semibold">내 마음대로 고쳐 보기</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="w-9 font-mono text-label">role</span>
                <Choice
                  label="role 고치기"
                  value={role}
                  onChange={setRole}
                  options={[
                    { value: "member", text: "member" },
                    { value: "admin", text: "admin" },
                  ]}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="w-9 font-mono text-label">exp</span>
                <Choice
                  label="exp 고치기"
                  value={exp}
                  onChange={setExp}
                  options={[
                    { value: "original", text: "원래대로" },
                    { value: "later", text: "1년 늘리기" },
                  ]}
                />
              </div>
            </div>
          </PartCard>
        </div>

        <PartCard tint={PART.seal} title="도장" ko="서명" en="signature">
          <p className="text-label leading-snug break-keep">
            이 조각은 풀어도 글자가 아니에요. 서버가 <strong>머리.내용</strong> 글자와 <strong>비밀 키(secret key)</strong>를 섞어 HMAC SHA-256으로 계산한 32바이트 숫자예요. 내용이 한 글자만 달라도 전혀 다른 값이 나와요.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <Choice
              label="도장 고르기"
              value={seal}
              onChange={setSeal}
              options={[
                { value: "kept", text: "받은 도장 그대로" },
                { value: "resigned", text: "서버 비밀 키로 다시 찍기" },
              ]}
            />
            {seal === "resigned" ? <span className={`text-label break-keep ${MUTED}`}>비밀 키를 아는 서버만 할 수 있는 일이에요.</span> : null}
          </div>
        </PartCard>
      </div>

      {/* 3. 서버의 검사 */}
      <div className="flex flex-col gap-2" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-label font-bold">3. 이 토큰을 서버로 보내면</p>
          <Choice
            label="보낼 주소"
            value={path}
            onChange={setPath}
            options={[
              { value: "/me-token", text: "/me-token" },
              { value: "/admin/sales", text: "/admin/sales" },
            ]}
          />
        </div>

        <div className={`flex min-w-0 flex-col gap-2 border-2 p-3 ${valid ? TINT.ok.border : TINT.red.border}`}>
          <p className="flex items-center gap-1.5 text-label font-bold">
            <Stamp className="h-4 w-4 shrink-0" aria-hidden="true" />
            서버의 도장 검사
          </p>
          <dl className="grid grid-cols-1 gap-x-3 gap-y-1 font-mono text-label sm:grid-cols-[auto_1fr]">
            <dt className={`font-sans ${MUTED}`}>토큰에 붙어 온 도장(서명)</dt>
            <dd className={`break-all font-semibold ${valid ? TINT.ok.text : TINT.red.text}`}>{sig}</dd>
            <dt className={`font-sans ${MUTED}`}>서버가 다시 계산한 도장(서명)</dt>
            <dd className={`break-all font-semibold ${TINT.ok.text}`}>{trueSig}</dd>
          </dl>
          <p className={`flex items-center gap-1.5 text-label font-bold ${valid ? TINT.ok.text : TINT.red.text}`}>
            {valid ? <Lock className="h-4 w-4 shrink-0" aria-hidden="true" /> : <LockOpen className="h-4 w-4 shrink-0" aria-hidden="true" />}
            {valid ? "두 도장이 같아요. 내용을 믿어요." : "두 도장이 달라요. 누가 내용을 고쳤어요."}
          </p>
        </div>

        <p className="text-body leading-relaxed font-semibold break-keep">{verdict}</p>
        <Msg title="응답" dir="in" text={response} status={status} aside={`GET ${path} 에 위 토큰을 Authorization: Bearer 로 붙여 보냄`} />
      </div>

      <div className="flex justify-end">
        <button type="button" onClick={reset} disabled={!edited && seal === "kept"} className="btn tap-feedback min-h-11 text-label disabled:cursor-not-allowed disabled:opacity-50">
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          받은 토큰으로 되돌리기
        </button>
      </div>
    </SimPanel>
  );
}

function Legend({ tint, ko, en }: { tint: Tint; ko: string; en: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${TINT[tint].solid}`} aria-hidden="true" />
      <Term ko={ko} en={en} className="font-semibold" />
    </span>
  );
}

function PartCard({ tint, title, ko, en, open = false, children }: { tint: Tint; title: string; ko: string; en: string; open?: boolean; children: ReactNode }) {
  return (
    <div className={`flex min-w-0 flex-col gap-2 border border-l-4 border-line bg-surface p-3 dark:border-line-dark dark:bg-surface-dark ${TINT[tint].left}`}>
      <p className={`flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-label font-bold ${TINT[tint].text}`}>
        {open ? <LockOpen className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />}
        <span>
          {title}: <Term ko={ko} en={en} />
        </span>
        <span className={`font-semibold ${MUTED}`}>{open ? "누구나 읽어요" : "서버만 만들어요"}</span>
      </p>
      {children}
    </div>
  );
}

function Json({ children }: { children: string }) {
  return <pre className="m-0 overflow-x-auto bg-surface-2 px-2 py-1.5 font-mono text-label leading-relaxed whitespace-pre dark:bg-surface-2-dark">{children}</pre>;
}
