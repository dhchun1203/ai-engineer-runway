"use client";

// 4편 시뮬레이터 1: 같은 본문 {"menu_id": 2, "qty": 1}에 라벨만 바꿔 보낸다.
// 상자(본문)는 그대로인데 붙은 라벨(Content-Type)에 따라 서버가 읽는 법이 달라져 422나 201이 된다.
//
// 원문은 2026-12-02 이 맥에서 카페 API(server.py)에 보낸 그대로다(date: 줄은 뺐다).
// - curl 세 가지: curl 8.7.1 -v 의 요청 줄과 응답(l4-curl.txt, text/plain 요청 줄은 같은 날 다시 받음).
// - fetch: Node.js v26.14.0 의 fetch가 실제로 보낸 요청(l4-node-fetch-raw-request.txt. 요청 원문을 받아 적는
//   서버가 8002번이라 host가 8002다)과, 카페 API가 돌려준 답(상태, 헤더 값, 본문).

import { useState } from "react";
import { Package, Tag } from "lucide-react";
import { SimPanel } from "@/components/http/http-kit";
import { Term } from "@/components/http/http-term";
import { CodeLines, FAMILY, MUTED, ON_SOLID, StatusChip, Wire } from "@/components/http/l2-wire";

const RES_422_SPACED =
  'HTTP/1.1 422 Unprocessable Content\nserver: uvicorn\ncontent-length: 175\ncontent-type: application/json\n\n{"detail":[{"type":"model_attributes_type","loc":["body"],"msg":"Input should be a valid dictionary or object to extract fields from","input":"{\\"menu_id\\": 2, \\"qty\\": 1}"}]}';

type Option = {
  key: string;
  tab: string;
  label: string;
  by: string;
  command: { label: string; text: string };
  req: string;
  body: string;
  res: string;
  status: number;
  statusText: string;
  reads: string;
  ok: boolean;
};

const OPTIONS: Option[] = [
  {
    key: "none",
    tab: "라벨 안 줌 (curl)",
    label: "application/x-www-form-urlencoded",
    by: "내가 안 붙였더니 curl -d 가 폼 라벨을 붙였어요",
    command: { label: "보낸 명령", text: `curl -v -d '{"menu_id": 2, "qty": 1}' http://127.0.0.1:8000/orders` },
    req: 'POST /orders HTTP/1.1\nHost: 127.0.0.1:8000\nUser-Agent: curl/8.7.1\nAccept: */*\nContent-Length: 24\nContent-Type: application/x-www-form-urlencoded\n\n{"menu_id": 2, "qty": 1}',
    body: '{"menu_id": 2, "qty": 1}',
    res: RES_422_SPACED,
    status: 422,
    statusText: "Unprocessable Content",
    reads: "라벨이 폼이라 JSON으로 풀지 않았어요. 서버 눈에는 글자 한 덩어리라서 주문 정보를 못 꺼냈어요.",
    ok: false,
  },
  {
    key: "text",
    tab: "text/plain",
    label: "text/plain",
    by: "내가 \"그냥 글자\"라고 붙였어요",
    command: { label: "보낸 명령", text: `curl -v -H 'Content-Type: text/plain' \\\n  -d '{"menu_id": 2, "qty": 1}' http://127.0.0.1:8000/orders` },
    req: 'POST /orders HTTP/1.1\nHost: 127.0.0.1:8000\nUser-Agent: curl/8.7.1\nAccept: */*\nContent-Type: text/plain\nContent-Length: 24\n\n{"menu_id": 2, "qty": 1}',
    body: '{"menu_id": 2, "qty": 1}',
    res: RES_422_SPACED,
    status: 422,
    statusText: "Unprocessable Content",
    reads: "라벨이 \"그냥 글자\"라 JSON으로 풀지 않았어요. 답이 위 경우와 글자까지 같아요.",
    ok: false,
  },
  {
    key: "json",
    tab: "application/json",
    label: "application/json",
    by: "내가 \"JSON\"이라고 붙였어요",
    command: { label: "보낸 명령", text: `curl -v -H 'Content-Type: application/json' \\\n  -d '{"menu_id": 2, "qty": 1}' http://127.0.0.1:8000/orders` },
    req: 'POST /orders HTTP/1.1\nHost: 127.0.0.1:8000\nUser-Agent: curl/8.7.1\nAccept: */*\nContent-Type: application/json\nContent-Length: 24\n\n{"menu_id": 2, "qty": 1}',
    body: '{"menu_id": 2, "qty": 1}',
    res: 'HTTP/1.1 201 Created\nserver: uvicorn\ncontent-length: 34\ncontent-type: application/json\nlocation: /orders/7\n\n{"order_id":7,"menu_id":2,"qty":1}',
    status: 201,
    statusText: "Created",
    reads: "라벨이 JSON이라 본문을 JSON으로 풀었어요(파싱, parsing). 키(key) menu_id와 qty의 값(value)을 꺼내 주문을 만들었어요.",
    ok: true,
  },
  {
    key: "fetch",
    tab: "라벨 안 줌 (fetch)",
    label: "text/plain;charset=UTF-8",
    by: "headers를 안 적었더니 fetch가 글자 본문에 이 라벨을 붙였어요",
    command: {
      label: "돌린 코드 (Node.js)",
      text: 'const noLabel = await fetch(`${BASE}/orders`, {\n  method: "POST",\n  body: JSON.stringify({ menu_id: 2, qty: 1 }),\n});',
    },
    req: 'POST /orders HTTP/1.1\nhost: 127.0.0.1:8002\nconnection: keep-alive\ncontent-type: text/plain;charset=UTF-8\naccept: */*\naccept-language: *\nsec-fetch-mode: cors\nuser-agent: node\naccept-encoding: gzip, deflate\ncontent-length: 21\n\n{"menu_id":2,"qty":1}',
    body: '{"menu_id":2,"qty":1}',
    res: 'HTTP/1.1 422 Unprocessable Content\nserver: uvicorn\ncontent-length: 172\ncontent-type: application/json\n\n{"detail":[{"type":"model_attributes_type","loc":["body"],"msg":"Input should be a valid dictionary or object to extract fields from","input":"{\\"menu_id\\":2,\\"qty\\":1}"}]}',
    status: 422,
    statusText: "Unprocessable Content",
    reads: "curl 때와 같은 까닭이에요. JSON.stringify로 잘 바꿨어도 라벨이 text/plain이면 서버는 글자 한 덩어리로 봐요.",
    ok: false,
  },
];

// 라벨(미디어 타입)을 타입/서브타입과 매개변수로 가른다(RFC 9110의 media-type = type "/" subtype parameters).
function mediaParts(label: string) {
  const [essence, ...params] = label.split(";");
  const [type, subtype] = essence.split("/");
  return { type, subtype, parameter: params.length > 0 ? params.join(";") : null };
}

function MediaPart({ text, ko, en }: { text: string; ko: string; en: string }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="w-fit max-w-full border-b-4 border-foreground pb-0.5 font-mono text-label font-bold break-all dark:border-foreground-dark">{text}</span>
      <span className="pt-1 text-label leading-tight font-semibold">{ko}</span>
      <span lang="en" className={`font-mono text-label leading-tight ${MUTED}`}>
        {en}
      </span>
    </span>
  );
}

export function LabelSwitch() {
  const [k, setK] = useState("none");
  const o = OPTIONS.find((x) => x.key === k)!;
  const f = FAMILY[o.ok ? 2 : 4];
  const media = mediaParts(o.label);

  return (
    <SimPanel label="라벨 바꿔 보내기: 본문은 그대로, 라벨만 달라요">
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="group" aria-label="라벨 고르기">
        {OPTIONS.map((x) => (
          <button
            key={x.key}
            type="button"
            onClick={() => setK(x.key)}
            aria-pressed={k === x.key}
            className={`tap-feedback min-h-11 px-2 text-label font-semibold break-keep ${k === x.key ? "btn-action" : "btn"}`}
          >
            {x.tab}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start" aria-live="polite">
        <div className="flex min-w-0 flex-col gap-3 sm:w-1/2">
          {/* 상자와 라벨 */}
          <div className="mt-3 flex flex-col gap-2 border-2 border-foreground bg-surface-2 px-3 pb-3 dark:border-foreground-dark dark:bg-surface-2-dark">
            <span className={`-mt-3 flex w-fit max-w-full items-center gap-1 border-2 px-2 py-0.5 font-mono text-label font-bold ${f.border} bg-surface dark:bg-surface-dark ${f.text}`}>
              <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-all">{o.label}</span>
            </span>
            <p className={`flex items-center gap-1.5 text-label font-semibold ${MUTED}`}>
              <Package className="h-4 w-4 shrink-0" aria-hidden="true" />
              상자 = 메시지 본문(message body) {new TextEncoder().encode(o.body).length}바이트
            </p>
            <div data-scroll-ok className="overflow-x-auto">
              <p className="w-max font-mono text-body font-semibold whitespace-pre">{o.body}</p>
            </div>
          </div>
          <p className="text-label leading-snug break-keep">
            <strong>라벨:</strong> {o.by}
          </p>
          <div className="flex min-w-0 flex-col gap-2 border-l-4 border-line pl-2.5 dark:border-line-dark">
            <p className={`text-label leading-snug font-bold break-keep ${MUTED}`}>
              라벨 값의 이름은 <Term ko="미디어 타입" en="media type, MIME type" />
            </p>
            <div className="flex min-w-0 flex-wrap items-start gap-x-1.5 gap-y-2">
              <MediaPart text={media.type} ko="타입" en="type" />
              <span className="font-mono text-label font-bold">/</span>
              <MediaPart text={media.subtype} ko="서브타입" en="subtype" />
              {media.parameter ? (
                <>
                  <span className="font-mono text-label font-bold">;</span>
                  <MediaPart text={media.parameter} ko="매개변수" en="parameter" />
                </>
              ) : null}
            </div>
          </div>
          <CodeLines label={o.command.label} text={o.command.text} />
          <Wire title="나간 요청" dir="out" text={o.req} hot={["Content-Type:", "content-type:"]} names />
        </div>

        <div className="flex min-w-0 flex-col gap-3 sm:w-1/2">
          {/* 서버가 읽은 결과 */}
          <div className={`flex flex-col gap-2 border-2 p-3 ${f.border} ${f.soft}`}>
            <p className="flex flex-wrap items-center gap-2 text-label font-bold">
              서버가 상자를 연 결과
              <StatusChip status={o.status} text={o.statusText} />
            </p>
            {o.ok ? (
              <table className="w-fit border-collapse font-mono text-label">
                <tbody>
                  {[
                    ["menu_id", "2"],
                    ["qty", "1"],
                  ].map(([key, v]) => (
                    <tr key={key}>
                      <td className="border border-foreground px-2 py-1 font-semibold dark:border-foreground-dark">{key}</td>
                      <td className="border border-foreground bg-surface px-3 py-1 dark:border-foreground-dark dark:bg-surface-dark">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div data-scroll-ok className="overflow-x-auto">
                <p className="w-max border border-dashed border-foreground bg-surface px-2 py-1 font-mono text-label dark:border-foreground-dark dark:bg-surface-dark">
                  <span className={`mr-2 rounded-sm px-1 font-sans font-semibold ${ON_SOLID} ${f.solid}`}>글자</span>
                  &quot;{o.body}&quot;
                </p>
              </div>
            )}
            <p className="text-label leading-snug break-keep">{o.reads}</p>
          </div>
          <Wire title="서버의 답" dir="in" text={o.res} names />
        </div>
      </div>
    </SimPanel>
  );
}
