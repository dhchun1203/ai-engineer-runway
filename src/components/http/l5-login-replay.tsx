"use client";

// 5편 주인공: 로그인이 유지되는 원리를 직접 눌러 본다.
// 세션 탭: 브라우저의 쿠키 통과 서버의 세션 장부가 양쪽에 놓이고, 요청을 보낼 때마다 무엇이
//   저절로 붙고 서버가 무엇을 보고 답하는지 원문으로 보인다. 쿠키를 지우거나 장부를 비우면 401.
// 토큰 탭: 서버에는 장부가 없고 비밀 키만 있다. 토큰은 저절로 붙지 않아서 스위치를 켜야
//   Authorization 줄이 실린다. member 토큰으로 /admin/sales를 부르면 403.
//
// 요청, 응답, 로그 글자는 2026-12-02 이 맥에서 curl 8.7.1로 카페 API(FastAPI 0.165.0,
// uvicorn 0.55.0, PyJWT 2.15.1)에 보내 받은 원문이다(date: 줄만 뺐다).
// - 세션 번호 네 개는 로그인을 네 번 해서 실제로 받은 값이다(매번 새 무작위 번호가 나온다).
// - "장부에 없는 번호를 내밀면 401"도 직접 보내 확인했다(응답은 쿠키가 없을 때와 글자까지 같다).
// - 시뮬레이터가 조립하는 것은 요청의 Cookie, Authorization 줄을 붙이느냐 마느냐뿐이다.

import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { BookOpen, Cookie, KeyRound, Monitor, RotateCcw, Send, Server, Trash2 } from "lucide-react";
import { Choice, MUTED, SimPanel } from "@/components/http/http-kit";
import { Term, TermList, type TermItem } from "@/components/http/http-term";
import { C, Missions, Msg, ServerLog, TINT, logLine } from "@/components/http/l5-kit";

const HOST = "127.0.0.1:8000";
const CURL = `Host: ${HOST}\nUser-Agent: curl/8.7.1\nAccept: */*`;

// 로그인할 때마다 서버가 새로 뽑아 준 번호(실측 네 번).
const SIDS = ["1sgPCABZMtUCAgyyxXJknA", "CPaw4FAkHq9PYCU98g2RHA", "kp2RZenC6TbNn4AeNCWw9w", "uh_sbBITQwnJWikyi-p9Tg"];
const TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJraW0iLCJyb2xlIjoibWVtYmVyIiwiZXhwIjoxNzk2MjExMjAwfQ.5OnmYop_AAYoj8u72GXtwzFnLZDsp8aeLvpI9Gp7uBc";
const LOGIN_BODY = '{"name": "kim", "pwd": "1234"}';

const res = (first: string, length: number, body: string, extra = "") =>
  `HTTP/1.1 ${first}\nserver: uvicorn\ncontent-length: ${length}\ncontent-type: application/json${extra}\n\n${body}`;

const RES = {
  needLogin: res("401 Unauthorized", 38, '{"detail":"로그인이 필요해요"}'),
  loggedIn: (sid: string) =>
    res("200 OK", 32, '{"message":"로그인했어요"}', `\nset-cookie: session_id=${sid}; HttpOnly; Max-Age=3600; Path=/; SameSite=lax`),
  me: res("200 OK", 14, '{"name":"kim"}'),
  token: res("200 OK", 184, `{"access_token":"${TOKEN}","token_type":"bearer"}`),
  needToken: res("401 Unauthorized", 35, '{"detail":"토큰이 필요해요"}'),
  adminOnly: res("403 Forbidden", 43, '{"detail":"관리자만 볼 수 있어요"}'),
};

type Mode = "session" | "token";
type Last = {
  req: string;
  res: string;
  status: number;
  // 요청과 응답에서 짚을 줄
  markReq?: string[];
  markRes?: string[];
  say: ReactNode;
  // 서버가 이 요청을 받고 한 일(서버 칸에 한 줄로)
  server: string;
  // 이 편지 두 통에서 짚은 줄의 조각을 부르는 공식 명칭
  terms?: TermItem[];
} | null;

const COOKIE_TERMS: TermItem[] = [
  { code: "Cookie", note: "브라우저가 저절로 붙이는 요청 헤더" },
  { code: "session_id", ko: "쿠키 이름", en: "cookie-name" },
  { where: "= 뒤", ko: "쿠키 값", en: "cookie-value", note: "여기서는 세션 ID(session ID)" },
];
const BEARER_TERMS: TermItem[] = [
  { code: "Authorization", note: "내가 누구인지 증명을 싣는 요청 헤더" },
  { code: "Bearer", ko: "인증 스킴", en: "authentication scheme" },
  { code: "eyJ...", ko: "베어러 토큰", en: "bearer token", note: "가진 사람이 곧 주인인 토큰" },
];
const STATELESS: TermItem = { ko: "무상태", en: "stateless", note: "HTTP는 앞 요청을 기억하지 않아요. 매 요청이 스스로 누구인지 밝혀야 해요" };

type SessionState = { jar: string | null; ledger: string[]; logins: number; log: string[]; last: Last; done: string[]; note: ReactNode };
type TokenState = { token: string | null; attach: boolean; log: string[]; last: Last; done: string[]; note: ReactNode };

const SESSION0: SessionState = { jar: null, ledger: [], logins: 0, log: [], last: null, done: [], note: null };
const TOKEN0: TokenState = { token: null, attach: false, log: [], last: null, done: [], note: null };

// 로그의 포트 번호는 실측 때 찍힌 첫 번호에서 요청마다 하나씩 올린다(실제로도 연결마다 새 번호다).
const PORT0 = 54795;

const SESSION_MISSIONS = [
  { key: "no-cookie", text: <>띠 없이 <C>/me</C> 부르기 (401)</> },
  { key: "login", text: <>로그인해서 띠 받기 (<C>set-cookie</C>)</> },
  { key: "auto", text: <>띠가 저절로 붙어 <C>/me</C>가 200</> },
  { key: "cleared", text: <>띠를 지운 뒤 <C>/me</C> (다시 401)</> },
  { key: "no-ledger", text: <>띠는 있는데 장부가 비었을 때 <C>/me</C> (401)</> },
];
const TOKEN_MISSIONS = [
  { key: "issue", text: <>토큰 받기 (<C>/token</C>)</> },
  { key: "forgot", text: <>토큰이 있는데도 헤더 없이 <C>/me-token</C> (401)</> },
  { key: "bearer", text: <>헤더를 붙여 <C>/me-token</C>이 200</> },
  { key: "forbidden", text: <>member 토큰으로 <C>/admin/sales</C> (403)</> },
];

const short = (s: string) => s.slice(0, 6) + "...";
const add = (list: string[], key: string) => (list.includes(key) ? list : [...list, key]);

export function LoginReplay() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("session");
  const [s, setS] = useState<SessionState>(SESSION0);
  const [t, setT] = useState<TokenState>(TOKEN0);

  // ---- 세션 탭의 동작 ----
  const getMe = () =>
    setS((p) => {
      const known = p.jar !== null && p.ledger.includes(p.jar);
      const req = `GET /me HTTP/1.1\n${CURL}${p.jar ? `\nCookie: session_id=${p.jar}` : ""}\n`;
      const log = [...p.log, logLine(PORT0 + p.log.length, "GET /me", known ? "200 OK" : "401 Unauthorized")];
      if (known) {
        return {
          ...p,
          log,
          done: add(p.done, "auto"),
          note: null,
          last: {
            req,
            res: RES.me,
            status: 200,
            markReq: ["cookie:"],
            say: <>아무것도 안 했는데 요청에 <C>Cookie</C> 줄이 붙었어요. 서버는 그 번호를 장부에서 찾아 kim이라고 답했어요.</>,
            server: `장부에서 ${short(p.jar!)} 을 찾음: kim`,
            terms: COOKIE_TERMS,
          },
        };
      }
      if (p.jar) {
        return {
          ...p,
          log,
          done: add(p.done, "no-ledger"),
          note: null,
          last: {
            req,
            res: RES.needLogin,
            status: 401,
            markReq: ["cookie:"],
            say: <>띠는 내밀었지만 서버 장부에 그 번호가 없어요. 번호 자체에는 아무 정보가 없어서, 장부에 없으면 모르는 사람이에요.</>,
            server: `장부에 ${short(p.jar)} 이 없음`,
            terms: COOKIE_TERMS,
          },
        };
      }
      return {
        ...p,
        log,
        done: add(p.done, p.logins > 0 ? "cleared" : "no-cookie"),
        note: null,
        last: {
          req,
          res: RES.needLogin,
          status: 401,
          say:
            p.logins > 0 ? (
              <>띠가 없으니 요청에 <C>Cookie</C> 줄도 없어요. 방금까지 로그인해 있었어도 서버는 처음 보는 사람으로 대해요.</>
            ) : (
              <>요청에 누구인지 알려 주는 줄이 하나도 없어요. 서버는 누군지 알 방법이 없어서 401로 답해요.</>
            ),
          server: "요청에 Cookie 줄이 없음",
          terms: [STATELESS],
        },
      };
    });

  const login = () =>
    setS((p) => {
      const sid = SIDS[p.logins % SIDS.length];
      const req = `POST /login HTTP/1.1\n${CURL}\nContent-Type: application/json\nContent-Length: 30${p.jar ? `\nCookie: session_id=${p.jar}` : ""}\n\n${LOGIN_BODY}`;
      return {
        jar: sid,
        ledger: add(p.ledger, sid),
        logins: p.logins + 1,
        log: [...p.log, logLine(PORT0 + p.log.length, "POST /login", "200 OK")],
        done: add(p.done, "login"),
        note: null,
        last: {
          req,
          res: RES.loggedIn(sid),
          status: 200,
          markRes: ["set-cookie:"],
          say: <>서버가 새 번호를 뽑아 장부에 적고, 응답의 <C>set-cookie</C> 줄로 그 번호를 줬어요. 브라우저는 이 줄을 보고 번호를 쿠키 통에 넣어요.</>,
          server: `새 번호 ${short(sid)} 을 뽑아 장부에 kim으로 적음`,
          terms: [
            { code: "set-cookie", note: "브라우저에게 쿠키를 저장하라고 시키는 응답 헤더" },
            { code: "session_id=...", ko: "쿠키 이름=쿠키 값", en: "cookie-name=cookie-value", note: "값이 세션 ID(session ID)" },
            { code: "HttpOnly; Max-Age; Path; SameSite", ko: "쿠키 속성", en: "cookie attribute" },
          ],
        },
      };
    });

  const clearJar = () =>
    setS((p) => ({
      ...p,
      jar: null,
      last: null,
      note: <>브라우저에서 띠를 지웠어요. 요청은 나가지 않았고, 서버 장부에는 번호가 그대로 남아 있어요. 이제 <C>/me</C>를 불러 보세요.</>,
    }));

  const clearLedger = () =>
    setS((p) => ({
      ...p,
      ledger: [],
      last: null,
      note: <>서버가 장부를 비웠어요(이 서버는 장부를 메모리에 두어서, 껐다 켜도 이렇게 돼요). 브라우저의 띠는 그대로예요. 이제 <C>/me</C>를 불러 보세요.</>,
    }));

  // ---- 토큰 탭의 동작 ----
  const issue = () =>
    setT((p) => ({
      ...p,
      token: TOKEN,
      log: [...p.log, logLine(PORT0 + p.log.length, "POST /token", "200 OK")],
      done: add(p.done, "issue"),
      note: null,
      last: {
        req: `POST /token HTTP/1.1\n${CURL}\nContent-Type: application/json\nContent-Length: 30\n\n${LOGIN_BODY}`,
        res: RES.token,
        status: 200,
        markRes: ['{"access_token"'],
        say: <>토큰은 헤더가 아니라 응답 본문에 담겨 와요. <C>set-cookie</C>가 없으니 브라우저는 아무것도 저장하지 않아요. JavaScript가 직접 받아 변수에 넣어 둬야 해요.</>,
        server: "비밀 키로 도장을 찍어 토큰을 만듦 (장부에는 아무것도 안 적음)",
        terms: [
          { code: "access_token", ko: "액세스 토큰", en: "access token", note: "여기서는 JWT(JSON Web Token)" },
          { code: "token_type", note: "토큰을 내미는 방식. bearer는 Authorization: Bearer 로 붙이라는 뜻" },
        ],
      },
    }));

  const callWithToken = (path: "/me-token" | "/admin/sales") =>
    setT((p) => {
      const sent = p.attach && p.token !== null;
      const req = `GET ${path} HTTP/1.1\n${CURL}${sent ? `\nAuthorization: Bearer ${p.token}` : ""}\n`;
      if (!sent) {
        return {
          ...p,
          log: [...p.log, logLine(PORT0 + p.log.length, `GET ${path}`, "401 Unauthorized")],
          done: p.token ? add(p.done, "forgot") : p.done,
          note: null,
          last: {
            req,
            res: RES.needToken,
            status: 401,
            say: p.token ? (
              <>토큰을 변수에 들고 있어도, 헤더에 직접 붙이지 않으면 요청에는 아무것도 실리지 않아요. 쿠키와 달리 브라우저가 알아서 해 주지 않아요.</>
            ) : (
              <>아직 토큰이 없어요. <C>Authorization</C> 줄이 없는 요청이라 서버는 401로 답해요.</>
            ),
            server: "요청에 Authorization 줄이 없음",
            terms: [STATELESS],
          },
        };
      }
      if (path === "/me-token") {
        return {
          ...p,
          log: [...p.log, logLine(PORT0 + p.log.length, "GET /me-token", "200 OK")],
          done: add(p.done, "bearer"),
          note: null,
          last: {
            req,
            res: RES.me,
            status: 200,
            markReq: ["authorization:"],
            say: <>서버는 장부를 찾아보지 않았어요. 토큰의 도장이 맞는지만 확인하고, 토큰에 적힌 <C>sub</C>를 읽어 kim이라고 답했어요.</>,
            server: "도장 확인: 맞음. 토큰에 적힌 sub는 kim",
            terms: BEARER_TERMS,
          },
        };
      }
      return {
        ...p,
        log: [...p.log, logLine(PORT0 + p.log.length, "GET /admin/sales", "403 Forbidden")],
        done: add(p.done, "forbidden"),
        note: null,
        last: {
          req,
          res: RES.adminOnly,
          status: 403,
          markReq: ["authorization:"],
          say: <>도장은 맞아서 kim인 건 알았어요(그래서 401이 아니에요). 하지만 토큰에 적힌 <C>role</C>이 <C>member</C>라서 403이에요.</>,
          server: "도장 확인: 맞음. role이 member라서 거절",
          terms: [...BEARER_TERMS, { code: "403", ko: "인가", en: "authorization", note: "누구인지는 알지만 권한이 없다는 뜻" }],
        },
      };
    });

  const dropToken = () =>
    setT((p) => ({
      ...p,
      token: null,
      last: null,
      note: <>변수에서 토큰을 지웠어요. 서버는 아무것도 몰라요. 이 토큰은 누가 복사해 뒀다면 만료 시각까지 계속 쓸 수 있어요.</>,
    }));

  const cur = mode === "session" ? s : t;
  const last = cur.last;
  const pop = reduce ? false : { scale: 0.9, opacity: 0 };

  return (
    <SimPanel label="로그인 재생기: 단추를 눌러 요청을 보내 보세요">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Choice
          label="방식 고르기"
          value={mode}
          onChange={setMode}
          options={[
            { value: "session", text: "세션 (쿠키)" },
            { value: "token", text: "토큰 (JWT)" },
          ]}
        />
        <button
          type="button"
          onClick={() => (mode === "session" ? setS(SESSION0) : setT(TOKEN0))}
          className="btn tap-feedback min-h-11 text-label"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          처음부터
        </button>
      </div>

      {/* 양쪽이 지금 들고 있는 것 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Holder Icon={Monitor} name="브라우저" tint="blue">
          {mode === "session" ? (
            <>
              <HolderTitle Icon={Cookie}>
                쿠키 통: <Term ko="쿠키 저장소" en="cookie store" />
              </HolderTitle>
              {s.jar ? (
                <motion.p key={s.jar} initial={pop} animate={{ scale: 1, opacity: 1 }} className={`origin-left border-l-4 px-2 py-1 font-mono text-label font-semibold break-all ${TINT.blue.left} ${TINT.blue.soft}`}>
                  session_id={s.jar}
                </motion.p>
              ) : (
                <Empty>비어 있어요</Empty>
              )}
              <button type="button" onClick={clearJar} disabled={!s.jar} className="btn tap-feedback mt-auto min-h-11 self-start text-label disabled:cursor-not-allowed disabled:opacity-50">
                <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                쿠키 지우기
              </button>
            </>
          ) : (
            <>
              <HolderTitle Icon={KeyRound}>
                JavaScript 변수 token: <Term ko="액세스 토큰" en="access token" />
              </HolderTitle>
              {t.token ? (
                <motion.p key="tok" initial={pop} animate={{ scale: 1, opacity: 1 }} className={`origin-left border-l-4 px-2 py-1 font-mono text-label font-semibold break-all ${TINT.blue.left} ${TINT.blue.soft}`}>
                  {t.token.slice(0, 24)}...{t.token.slice(-6)}
                </motion.p>
              ) : (
                <Empty>비어 있어요</Empty>
              )}
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-label font-semibold">
                <input
                  type="checkbox"
                  checked={t.attach}
                  onChange={(e) => setT((p) => ({ ...p, attach: e.target.checked }))}
                  className="h-5 w-5 shrink-0 accent-action dark:accent-action-dark"
                />
                <span className="min-w-0 break-keep">
                  요청에 <C>Authorization</C> 헤더 직접 붙이기
                </span>
              </label>
              <button type="button" onClick={dropToken} disabled={!t.token} className="btn tap-feedback mt-auto min-h-11 self-start text-label disabled:cursor-not-allowed disabled:opacity-50">
                <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                토큰 버리기
              </button>
            </>
          )}
        </Holder>

        <Holder Icon={Server} name="서버 (카페 API)" tint="rust">
          {mode === "session" ? (
            <>
              <HolderTitle Icon={BookOpen}>
                세션 장부: <Term ko="세션 저장소" en="session store" />
              </HolderTitle>
              {s.ledger.length > 0 ? (
                <ul className="flex flex-col gap-1">
                  {s.ledger.map((sid) => (
                    <motion.li
                      key={sid}
                      initial={pop}
                      animate={{ scale: 1, opacity: 1 }}
                      className={`flex origin-left flex-wrap items-baseline gap-x-2 border-l-4 px-2 py-1 font-mono text-label ${
                        sid === s.jar ? `font-semibold ${TINT.rust.left} ${TINT.rust.soft}` : `border-l-line dark:border-l-line-dark ${MUTED}`
                      }`}
                    >
                      <span className="break-all">{sid}</span>
                      <span className="font-sans whitespace-nowrap">는 kim</span>
                    </motion.li>
                  ))}
                </ul>
              ) : (
                <Empty>비어 있어요</Empty>
              )}
              <button type="button" onClick={clearLedger} disabled={s.ledger.length === 0} className="btn tap-feedback mt-auto min-h-11 self-start text-label disabled:cursor-not-allowed disabled:opacity-50">
                <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                장부 비우기
              </button>
            </>
          ) : (
            <>
              <HolderTitle Icon={BookOpen}>
                세션 장부: <Term ko="세션 저장소" en="session store" />
              </HolderTitle>
              <Empty>없어요. 토큰 방식은 장부를 두지 않아요</Empty>
              <HolderTitle Icon={KeyRound}>
                <Term ko="비밀 키" en="secret key" />, 서버만 알아요
              </HolderTitle>
              <p className={`border-l-4 px-2 py-1 font-mono text-label font-semibold ${TINT.rust.left} ${TINT.rust.soft}`}>class-demo-secret</p>
            </>
          )}
          {last ? (
            <p className="text-label leading-snug break-keep" aria-live="polite">
              <span className={`font-bold ${TINT.rust.text}`}>방금 한 일 </span>
              {last.server}
            </p>
          ) : null}
        </Holder>
      </div>

      {/* 보내기 단추 */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="요청 보내기">
        {mode === "session" ? (
          <>
            <SendButton onClick={getMe}>GET /me</SendButton>
            <SendButton onClick={login}>POST /login</SendButton>
          </>
        ) : (
          <>
            <SendButton onClick={issue}>POST /token</SendButton>
            <SendButton onClick={() => callWithToken("/me-token")}>GET /me-token</SendButton>
            <SendButton onClick={() => callWithToken("/admin/sales")}>GET /admin/sales</SendButton>
          </>
        )}
      </div>

      {/* 방금 오간 편지 두 통 */}
      <div aria-live="polite" className="flex min-w-0 flex-col gap-3">
        {last ? (
          <>
            <p className="text-body leading-relaxed font-semibold break-keep">{last.say}</p>
            <div className="grid min-w-0 grid-cols-1 gap-3">
              <Msg title="요청" dir="out" text={last.req} mark={last.markReq} />
              <Msg title="응답" dir="in" text={last.res} mark={last.markRes} status={last.status} />
            </div>
            {last.terms ? <TermList items={last.terms} wide={last.terms.length > 2} /> : null}
          </>
        ) : (
          <p className={`text-body leading-relaxed break-keep ${cur.note ? "font-semibold" : MUTED}`}>
            {cur.note ??
              (mode === "session" ? (
                <>먼저 <C>GET /me</C>를 눌러 보세요. 로그인(<C>POST /login</C>)은 이름 kim, 비밀번호 1234로 보내요.</>
              ) : (
                <>먼저 <C>POST /token</C>으로 토큰을 받아 보세요. 그다음 헤더 스위치를 끈 채로, 켠 채로 한 번씩 보내 보세요.</>
              ))}
          </p>
        )}
      </div>

      <ServerLog lines={cur.log} fresh={last ? cur.log.length - 1 : undefined} empty="아직 서버에 도착한 요청이 없어요." />
      <Missions items={mode === "session" ? SESSION_MISSIONS : TOKEN_MISSIONS} done={new Set(cur.done)} />
    </SimPanel>
  );
}

function Holder({ Icon, name, tint, children }: { Icon: typeof Monitor; name: string; tint: "blue" | "rust"; children: ReactNode }) {
  return (
    <div className={`flex min-w-0 flex-col gap-2 border-2 p-3 ${TINT[tint].border}`}>
      <p className={`flex items-center gap-1.5 text-label font-bold ${TINT[tint].text}`}>
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {name}
      </p>
      {children}
    </div>
  );
}

function HolderTitle({ Icon, children }: { Icon: typeof Monitor; children: ReactNode }) {
  return (
    <p className="flex items-start gap-1.5 text-label leading-snug font-semibold">
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${MUTED}`} aria-hidden="true" />
      <span className="min-w-0 break-keep">{children}</span>
    </p>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className={`border border-dashed border-line px-2 py-1 text-label break-keep dark:border-line-dark ${MUTED}`}>{children}</p>;
}

function SendButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button type="button" onClick={onClick} className="btn-action tap-feedback min-h-11 font-mono text-label">
      <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
      {children}
    </button>
  );
}
