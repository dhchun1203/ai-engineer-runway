"use client";

// 3편 시뮬레이터: 상황 10개를 골라 그때 보낸 curl 명령, 받은 응답 원문, 그 숫자를 만든 서버 코드를 본다.
// "먼저 맞혀 보기"를 켜면 응답을 가린 채 첫 자리(2, 3, 4, 5)부터 고른다. 이 편의 요점이
// "첫 자리만 봐도 누구 탓인지 안다"라서, 맞히는 것도 첫 자리다.
//
// 응답은 2026-12-02 이 맥에서 카페 API(server.py, FastAPI 0.165.0, uvicorn 0.55.0)에 curl 8.7.1의
// 아래 명령으로 받은 그대로다(date: 줄은 뺐다. 403은 5편에서 받는 member 토큰을 TOKEN에 넣고 보냈다).
// 서버 코드는 server.py의 해당 줄 그대로다.

import { useState } from "react";
import { Check, X } from "lucide-react";
import { Choice, SimPanel } from "@/components/http/http-kit";
import { Term, TermList, type TermItem } from "@/components/http/http-term";
import { CodeLines, FAMILY, MUTED, ON_SOLID, StatusChip, Wire, familyOf } from "@/components/http/l2-wire";

type Case = {
  status: number;
  text: string;
  title: string;
  story: string;
  curl: string;
  res: string;
  hot?: string[];
  code: string;
  read: string;
  // 이 응답에서 알아 둘 공식 명칭
  terms?: TermItem[];
};

const B = "http://127.0.0.1:8000";

const CASES: Case[] = [
  {
    status: 200,
    text: "OK",
    title: "메뉴 목록 읽기",
    story: "메뉴 목록을 달라고 했어요.",
    curl: `curl -i ${B}/menus`,
    res: 'HTTP/1.1 200 OK\nserver: uvicorn\ncontent-length: 102\ncontent-type: application/json\netag: "8521ffd82cdc"\ncache-control: max-age=60\n\n[{"menu_id":1,"name":"아메리카노","price":4500},{"menu_id":2,"name":"카페라테","price":5000}]',
    code: '@app.get("/menus")\ndef list_menus(...):\n    ...\n    return MENUS',
    read: "달라는 것을 본문에 담아 줬어요. 코드에 숫자를 안 적으면 FastAPI는 200을 돌려줘요.",
    terms: [
      { code: "200", ko: "상태 코드", en: "status code" },
      { code: "OK", ko: "사유 구절", en: "reason phrase", note: "숫자를 사람 말로 풀어 쓴 것" },
    ],
  },
  {
    status: 201,
    text: "Created",
    title: "주문 만들기",
    story: "카페라테 한 잔을 주문했어요.",
    curl: `curl -i -H 'Content-Type: application/json' \\\n  -d '{"menu_id": 2, "qty": 1}' ${B}/orders`,
    res: 'HTTP/1.1 201 Created\nserver: uvicorn\ncontent-length: 34\ncontent-type: application/json\nlocation: /orders/7\n\n{"order_id":7,"menu_id":2,"qty":1}',
    hot: ["location:"],
    code: '@app.post("/orders", status_code=201)\ndef create_order(order: Order, response: Response):\n    response.headers["Location"] = "/orders/7"\n    return {"order_id": 7, "menu_id": order.menu_id, "qty": order.qty}',
    read: "새로 만들었어요. location 줄이 새 주문의 주소예요. 201은 status_code=201이라고 직접 적어서 나와요.",
    terms: [{ code: "location", ko: "Location 헤더", note: "새로 만든 것(또는 옮겨 간 곳)의 주소를 알리는 응답 헤더" }],
  },
  {
    status: 204,
    text: "No Content",
    title: "주문 지우기",
    story: "7번 주문을 지워 달라고 했어요.",
    curl: `curl -i -X DELETE ${B}/orders/7`,
    res: "HTTP/1.1 204 No Content\nserver: uvicorn\n\n",
    code: '@app.delete("/orders/{order_id}", status_code=204)\ndef delete_order(order_id: int):\n    return Response(status_code=204)',
    read: "지웠어요. 돌려줄 본문이 없어서 content-type도 content-length도 없어요.",
  },
  {
    status: 301,
    text: "Moved Permanently",
    title: "옛 주소로 가기",
    story: "예전 주소 /old-menus로 갔어요.",
    curl: `curl -i ${B}/old-menus`,
    res: "HTTP/1.1 301 Moved Permanently\nserver: uvicorn\ncontent-length: 0\nlocation: /menus\n\n",
    hot: ["location:"],
    code: '@app.get("/old-menus")\ndef old_menus():\n    return RedirectResponse("/menus", status_code=301)',
    read: "주소가 영영 바뀌었으니 location의 /menus로 가라는 뜻이에요. 브라우저는 알아서 다시 요청하고, curl은 -L을 붙여야 따라가요.",
    terms: [
      { ko: "리다이렉트", en: "redirect", note: "다른 주소로 다시 가라는 응답" },
      { code: "location", ko: "Location 헤더", note: "옮겨 간 주소" },
    ],
  },
  {
    status: 304,
    text: "Not Modified",
    title: "가진 목록이 그대로인지 묻기",
    story: '아까 받은 목록의 이름표(etag)를 내밀며 "바뀌었나요?" 하고 물었어요.',
    curl: `curl -i -H 'If-None-Match: "8521ffd82cdc"' ${B}/menus`,
    res: 'HTTP/1.1 304 Not Modified\nserver: uvicorn\netag: "8521ffd82cdc"\ncache-control: max-age=60\n\n',
    hot: ["etag:"],
    code: 'if if_none_match == etag:\n    return Response(status_code=304, headers={"ETag": etag, "Cache-Control": "max-age=60"})',
    read: "안 바뀌었으니 가진 것을 그대로 쓰라는 뜻이에요. 본문 102바이트를 다시 안 보내도 돼요. 6편에서 자세히 봐요.",
    terms: [
      { ko: "조건부 요청", en: "conditional request", note: "\"바뀌었으면 줘\"라고 조건을 단 요청" },
      { code: "If-None-Match", note: "조건을 적는 요청 헤더" },
      { code: "etag", en: "ETag (entity tag)", note: "내용에 붙인 표식" },
    ],
  },
  {
    status: 401,
    text: "Unauthorized",
    title: "토큰 없이 내 정보 보기",
    story: "로그인 표시(토큰) 없이 내 정보를 달라고 했어요.",
    curl: `curl -i ${B}/me-token`,
    res: 'HTTP/1.1 401 Unauthorized\nserver: uvicorn\ncontent-length: 35\ncontent-type: application/json\n\n{"detail":"토큰이 필요해요"}',
    code: 'if not authorization or not authorization.startswith("Bearer "):\n    raise HTTPException(status_code=401, detail="토큰이 필요해요")',
    read: "\"누군지 모르겠다\"예요. 로그인해서 토큰을 받아 붙이면 풀려요.",
    terms: [{ ko: "인증", en: "authentication", note: "누구인지 확인하는 일. 401은 여기서 막힌 것" }],
  },
  {
    status: 403,
    text: "Forbidden",
    title: "회원이 매출 보기",
    story: "member 토큰을 붙이고 관리자용 매출을 달라고 했어요.",
    curl: `curl -i -H "Authorization: Bearer $TOKEN" ${B}/admin/sales`,
    res: 'HTTP/1.1 403 Forbidden\nserver: uvicorn\ncontent-length: 43\ncontent-type: application/json\n\n{"detail":"관리자만 볼 수 있어요"}',
    code: 'user = user_from(authorization)\nif user.get("role") != "admin":\n    raise HTTPException(status_code=403, detail="관리자만 볼 수 있어요")',
    read: "\"누군지는 아는데 너는 안 된다\"예요. 다시 로그인해도 안 풀려요.",
    terms: [{ ko: "인가", en: "authorization", note: "해도 되는지 확인하는 일. 403은 여기서 막힌 것" }],
  },
  {
    status: 404,
    text: "Not Found",
    title: "없는 메뉴 달라기",
    story: "999번 메뉴를 달라고 했어요. 메뉴는 1번, 2번뿐이에요.",
    curl: `curl -i ${B}/menus/999`,
    res: 'HTTP/1.1 404 Not Found\nserver: uvicorn\ncontent-length: 32\ncontent-type: application/json\n\n{"detail":"메뉴가 없어요"}',
    code: 'for m in MENUS:\n    if m["menu_id"] == menu_id:\n        return m\nraise HTTPException(status_code=404, detail="메뉴가 없어요")',
    read: "그런 주소나 데이터가 없어요. 주소와 번호를 다시 봐요.",
  },
  {
    status: 422,
    text: "Unprocessable Content",
    title: "수량에 글자 넣기",
    story: '수량 qty에 숫자 대신 "두 잔"을 넣어 주문했어요.',
    curl: `curl -i -H 'Content-Type: application/json' \\\n  -d '{"menu_id": 2, "qty": "두 잔"}' ${B}/orders`,
    res: 'HTTP/1.1 422 Unprocessable Content\nserver: uvicorn\ncontent-length: 152\ncontent-type: application/json\n\n{"detail":[{"type":"int_parsing","loc":["body","qty"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"두 잔"}]}',
    code: "class Order(BaseModel):\n    menu_id: int\n    qty: int\n\ndef create_order(order: Order, response: Response):",
    read: "모양은 맞는데 값이 약속(qty: int)과 달라요. 422를 만드는 줄은 따로 없어요. 약속만 적어 두면 FastAPI가 검사해서 돌려보내요. loc와 msg부터 읽어요.",
    terms: [
      { ko: "유효성 검사", en: "validation", note: "받은 값이 약속과 맞는지 보는 일" },
      { code: "type", note: "오류 종류" },
      { code: "loc", en: "location", note: "틀린 자리. 본문(body)의 qty" },
      { code: "msg", en: "message", note: "사람이 읽는 설명" },
      { code: "input", note: "서버가 받은 값" },
    ],
  },
  {
    status: 500,
    text: "Internal Server Error",
    title: "서버가 0으로 나누기",
    story: "/boom을 불렀어요. 요청에는 잘못이 없어요.",
    curl: `curl -i ${B}/boom`,
    res: "HTTP/1.1 500 Internal Server Error\nserver: uvicorn\ncontent-length: 21\ncontent-type: text/plain; charset=utf-8\n\nInternal Server Error",
    hot: ["content-type:"],
    code: '@app.get("/boom")\ndef boom():\n    return 1 / 0',
    read: "서버 코드가 예외(exception, ZeroDivisionError)로 터졌어요. 보낸 쪽이 고칠 게 없어요. 본문이 JSON이 아니라 text/plain인 것도 봐 두세요.",
  },
];


export function StatusPlayground() {
  const [i, setI] = useState(0);
  const [quiz, setQuiz] = useState<"off" | "on">("off");
  // 맞히기에서 상황마다 고른 첫 자리
  const [guess, setGuess] = useState<Record<number, number>>({});
  const c = CASES[i];
  const fam = familyOf(c.status);
  const picked = guess[i];
  const open = quiz === "off" || picked !== undefined;
  const right = Object.entries(guess).filter(([k, v]) => familyOf(CASES[Number(k)].status) === v).length;

  return (
    <SimPanel label="상태 코드 받아 보기: 상황을 골라 보세요">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Choice
          label="보는 방법"
          value={quiz}
          onChange={(v) => {
            setQuiz(v);
            setGuess({});
          }}
          options={[
            { value: "off", text: "바로 보기" },
            { value: "on", text: "먼저 맞혀 보기" },
          ]}
        />
        {quiz === "on" ? (
          <span className={`text-label tabular-nums ${MUTED}`} aria-live="polite">
            맞힌 것 {right} / {CASES.length}
          </span>
        ) : null}
      </div>

      <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-5" aria-label="상황">
        {CASES.map((x, idx) => {
          const on = idx === i;
          const shown = quiz === "off" || guess[idx] !== undefined;
          const f = FAMILY[familyOf(x.status)];
          return (
            <li key={x.status}>
              <button
                type="button"
                onClick={() => setI(idx)}
                aria-current={on ? "true" : undefined}
                className={`tap-feedback flex h-full min-h-11 w-full flex-col items-start justify-center gap-0.5 rounded-md border-2 px-2 py-1.5 text-left ${
                  on ? "border-foreground bg-surface-2 dark:border-foreground-dark dark:bg-surface-2-dark" : "border-line dark:border-line-dark"
                }`}
              >
                <span className={`font-mono text-label font-bold ${shown ? f.text : MUTED}`}>{shown ? x.status : "???"}</span>
                <span className="text-label leading-tight font-semibold break-keep">{x.title}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-col gap-3" aria-live="polite">
        <p className="text-body leading-relaxed font-semibold break-keep">{c.story}</p>
        <CodeLines label="보낸 명령" text={c.curl} />

        {quiz === "on" ? (
          <div className="flex flex-col gap-2 border-2 border-dashed border-line p-3 dark:border-line-dark">
            <p className="text-label font-bold">서버가 뭐라고 답할까요? 첫 자리를 골라 보세요.</p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="group" aria-label="첫 자리 고르기">
              {[2, 3, 4, 5].map((n) => {
                const mine = picked === n;
                const answer = picked !== undefined && n === fam;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setGuess((g) => (g[i] === undefined ? { ...g, [i]: n } : g))}
                    disabled={picked !== undefined}
                    aria-pressed={mine}
                    className={`tap-feedback flex min-h-11 items-center justify-center gap-1.5 rounded-md border-2 px-2 py-1 text-left text-label leading-tight font-semibold ${
                      answer
                        ? `${FAMILY[n as 2 | 3 | 4 | 5].border} ${FAMILY[n as 2 | 3 | 4 | 5].soft}`
                        : mine
                          ? "border-foreground dark:border-foreground-dark"
                          : "border-line dark:border-line-dark"
                    } ${picked !== undefined && !answer && !mine ? "opacity-40" : ""}`}
                  >
                    {answer ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : mine ? <X className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
                    <span className="font-mono font-bold">{n}xx</span>
                    <span className="flex min-w-0 flex-col">
                      <span lang="en">{FAMILY[n as 2 | 3 | 4 | 5].en}</span>
                      <span className={`break-keep ${MUTED}`}>{FAMILY[n as 2 | 3 | 4 | 5].name}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {picked !== undefined ? (
              <p className="text-label font-semibold break-keep">
                {picked === fam ? "맞았어요." : `${picked}xx가 아니라 ${fam}xx예요.`} {fam}xx {FAMILY[fam].en}({FAMILY[fam].name}): 아래 답을 봐요.
              </p>
            ) : null}
          </div>
        ) : null}

        {open ? (
          <>
            <Wire
              title={
                <span className="flex flex-wrap items-center gap-2">
                  받은 응답
                  <StatusChip status={c.status} text={c.text} />
                  <Term ko={FAMILY[fam].name} en={`${fam}xx ${FAMILY[fam].en}`} className={`rounded-sm px-1.5 py-0.5 font-semibold ${ON_SOLID} ${FAMILY[fam].solid}`} />
                </span>
              }
              text={c.res}
              hot={c.hot}
              after={c.read}
              names
            />
            {c.terms ? <TermList items={c.terms} wide={c.terms.length > 2} /> : null}
            <CodeLines label="이 숫자를 만든 서버 코드 (server.py)" text={c.code} />
          </>
        ) : null}
      </div>
    </SimPanel>
  );
}
