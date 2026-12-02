// 2편 본문 그림(정적, 서버 컴포넌트).
// - RequestLetter: 실제 POST /signup 요청 원문을 첫 줄, 헤더, 빈 줄, 본문으로 가른다. 첫 줄은
//   메서드, 경로, 버전 세 칸으로 다시 가르고, Content-Length: 21과 본문 21글자를 같은 색으로 잇는다.
// - MethodVerbs: 메서드는 동사. 카페 API의 요청 첫 줄, FastAPI 표시, 돌아온 숫자를 한 줄로 짝짓는다.
// 원문은 2026-12-02 이 맥에서 curl -v 로 보낸 그대로다(l2-l3-curl.txt).

import { Figure } from "@/components/lesson-figures/figures";
import { FAMILY, MUTED, ON_SOLID, StatusChip } from "@/components/http/l2-wire";

const BODY = "userName=kim&pwd=1234";
const HEADERS = ["Host: 127.0.0.1:8000", "User-Agent: curl/8.7.1", "Accept: */*", "Content-Length: 21", "Content-Type: application/x-www-form-urlencoded"];

// 편지의 네 덩어리마다 색 하나: 첫 줄 주황, 헤더 파랑, 빈 줄 잉크, 본문 황토
const PART = {
  line: { text: "text-action dark:text-action-dark", left: "border-l-action dark:border-l-action-dark", bar: "border-action dark:border-action-dark" },
  head: { text: "text-accent dark:text-accent-dark", left: "border-l-accent dark:border-l-accent-dark" },
  blank: { text: "text-foreground dark:text-foreground-dark", left: "border-l-foreground dark:border-l-foreground-dark" },
  body: { text: "text-warn dark:text-warn-dark", left: "border-l-warn dark:border-l-warn-dark" },
};
const ROW = "flex min-w-0 gap-3 border-l-8 px-3 py-2.5";
const LABEL = "w-11 shrink-0 pt-0.5 text-label font-bold break-keep";
const NOTE = `text-label leading-snug break-keep ${MUTED}`;
const LENGTH_MARK = "bg-warn/15 dark:bg-warn-dark/20";

export function RequestLetter() {
  const chars = [...BODY];
  return (
    <Figure label="요청 편지 한 통 뜯어보기 (위 원문 그대로)">
      <div className="flex flex-col border-2 border-foreground dark:border-foreground-dark">
        {/* 첫 줄 */}
        <div className={`${ROW} ${PART.line.left}`}>
          <span className={`${LABEL} ${PART.line.text}`}>첫 줄</span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
              {[
                { text: "POST", name: "메서드", note: "무엇을 할지" },
                { text: "/signup", name: "경로", note: "어디에" },
                { text: "HTTP/1.1", name: "버전", note: "어떤 약속으로" },
              ].map((p) => (
                <span key={p.name} className="flex flex-col">
                  <span className={`border-b-4 pb-0.5 font-mono text-body font-bold ${PART.line.bar} ${PART.line.text}`}>{p.text}</span>
                  <span className="pt-1 text-label leading-tight font-semibold">{p.name}</span>
                  <span className={`text-label leading-tight ${MUTED}`}>{p.note}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 헤더 */}
        <div className={`${ROW} border-t border-t-line dark:border-t-line-dark ${PART.head.left}`}>
          <span className={`${LABEL} ${PART.head.text}`}>헤더</span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="overflow-x-auto">
              <div className="flex w-max min-w-full flex-col font-mono text-label leading-relaxed whitespace-pre">
                {HEADERS.map((h) =>
                  h.startsWith("Content-Length") ? (
                    <span key={h} className={`font-bold ${LENGTH_MARK}`}>
                      Content-Length: <span className={PART.body.text}>21</span>
                    </span>
                  ) : (
                    <span key={h}>{h}</span>
                  ),
                )}
              </div>
            </div>
            <span className={NOTE}>봉투에 적는 메모. <span className="font-mono">이름: 값</span> 한 줄씩이에요.</span>
          </div>
        </div>

        {/* 빈 줄 */}
        <div className={`${ROW} border-t border-t-line bg-surface-2 dark:border-t-line-dark dark:bg-surface-2-dark ${PART.blank.left}`}>
          <span className={`${LABEL} ${PART.blank.text}`}>빈 줄</span>
          <span className={`pt-0.5 ${NOTE}`}>아무 글자 없는 줄 하나. &quot;메모 끝, 여기부터 본문&quot;이라는 표시예요.</span>
        </div>

        {/* 본문: 한 글자가 한 칸. 21칸을 세어 Content-Length와 잇는다. */}
        <div className={`${ROW} border-t border-t-line dark:border-t-line-dark ${PART.body.left}`}>
          <span className={`${LABEL} ${PART.body.text}`}>본문</span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className={`flex w-full max-w-md ${LENGTH_MARK}`} aria-label={`본문 ${BODY}, 21바이트`}>
              {chars.map((c, i) => (
                <span key={i} className="flex min-w-0 flex-1 flex-col items-center border-r border-surface last:border-r-0 dark:border-surface-dark">
                  <span className="font-mono text-label leading-relaxed font-semibold">{c}</span>
                  <span className={`font-mono text-label leading-tight tabular-nums ${(i + 1) % 5 === 0 || i === chars.length - 1 ? `font-bold ${PART.body.text}` : "opacity-0"}`} aria-hidden="true">
                    {i + 1 === chars.length ? chars.length : (i + 1) % 5 === 0 ? i + 1 : 0}
                  </span>
                </span>
              ))}
            </div>
            <span className={NOTE}>
              세어 보면 <span className={`font-bold ${PART.body.text}`}>21글자(21바이트)</span>. 헤더의 <span className={`font-bold ${PART.body.text}`}>Content-Length: 21</span>이 바로 이 숫자예요. 서버는
              이만큼 읽고 &quot;편지 다 받았다&quot;고 판단해요.
            </span>
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ---- MethodVerbs -----------------------------------------------------------------------------

type Verb = {
  method: string;
  verb: string;
  tone: 2 | 3 | 4 | 5;
  line: string;
  mark: string;
  status?: { code: number; text: string };
  note: string;
};

// 요청 첫 줄과 돌아온 숫자는 카페 API에서 실제로 받은 것(GET, POST, DELETE). PUT과 PATCH는 이 API에
// 없어서 숫자를 적지 않는다.
const VERBS: Verb[] = [
  { method: "GET", verb: "읽기", tone: 3, line: "GET /menus", mark: '@app.get("/menus")', status: { code: 200, text: "OK" }, note: "달라는 것을 본문에 담아 줘요" },
  { method: "POST", verb: "만들기", tone: 2, line: "POST /orders", mark: '@app.post("/orders", status_code=201)', status: { code: 201, text: "Created" }, note: "새 주문이 생겨요" },
  { method: "PUT", verb: "통째로 바꾸기", tone: 4, line: "PUT /orders/7", mark: '@app.put("/orders/{order_id}")', note: "7번 주문을 새 내용으로 갈아 끼워요" },
  { method: "PATCH", verb: "일부만 고치기", tone: 4, line: "PATCH /orders/7", mark: '@app.patch("/orders/{order_id}")', note: "7번 주문에서 수량만 고쳐요" },
  { method: "DELETE", verb: "지우기", tone: 5, line: "DELETE /orders/7", mark: '@app.delete("/orders/{order_id}", status_code=204)', status: { code: 204, text: "No Content" }, note: "7번 주문을 지워요. 돌려줄 본문이 없어요" },
];

export function MethodVerbs() {
  return (
    <Figure label="메서드는 동사: 같은 주소 /orders/7 이라도 동사가 다르면 다른 일">
      <ul className="flex flex-col gap-2">
        {VERBS.map((v) => {
          const f = FAMILY[v.tone];
          return (
            <li key={v.method} className={`flex min-w-0 flex-col gap-2 border border-l-8 border-line bg-surface px-3 py-2.5 sm:flex-row sm:items-center sm:gap-4 dark:border-line-dark dark:bg-surface-dark ${f.left}`}>
              <div className="flex shrink-0 items-center gap-2 sm:w-44">
                <span className={`w-16 shrink-0 rounded-sm py-0.5 text-center font-mono text-label font-bold ${ON_SOLID} ${f.solid}`}>{v.method}</span>
                <span className="text-body font-bold break-keep">{v.verb}</span>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className={`font-mono text-body font-bold ${f.text}`}>{v.line}</span>
                <span className={`font-mono text-label break-all ${MUTED}`}>{v.mark}</span>
                <span className={`text-label leading-snug break-keep ${MUTED}`}>{v.note}</span>
              </div>
              <div className="shrink-0 sm:w-36 sm:text-right">
                {v.status ? <StatusChip status={v.status.code} text={v.status.text} /> : <span className={`text-label ${MUTED}`}>카페 API에는 없어요</span>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className={`text-label leading-snug break-keep ${MUTED}`}>
        왼쪽 굵은 글자가 편지 첫 줄, 그 옆 흐린 글자가 그 편지를 받는 FastAPI 함수 위의 표시예요. 동사 이름이 그대로 맞물려요.
      </p>
    </Figure>
  );
}
