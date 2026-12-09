"use client";

// 4편 그림: 객체 → JSON.stringify → 선 위의 글자 → JSON.parse(res.json()) → 객체.
// 객체는 칸이 나뉜 표로, 선 위의 글자는 한 글자 한 칸으로 그려서 "보내는 건 글자"를 눈으로 가른다.
// "손으로 작은따옴표"를 고르면 글자 단계에서 따옴표가 걸리고, 서버가 풀다 실패한다.
// 실패 답은 2026-12-02 이 맥에서 curl -H 'Content-Type: application/json' -d "{'menu_id': 2}" 로 받은
// 본문 그대로다(l4-curl.txt).

import { useState } from "react";
import { ArrowDown, X } from "lucide-react";
import { Choice, SimPanel } from "@/components/http/http-kit";
import { FAMILY, MUTED, StatusChip } from "@/components/http/l2-wire";

const GOOD = '{"menu_id":2,"qty":1}';
const BAD = "{'menu_id': 2}";
const BAD_RES =
  '{"detail":[{"type":"json_invalid","loc":["body",1],"msg":"JSON decode error","input":{},"ctx":{"error":"Expecting property name enclosed in double quotes"}}]}';

function ObjectCard({ title, rows, foot }: { title: string; rows: [string, string][]; foot?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <p className="text-label font-bold">{title}</p>
      <table className="w-fit border-collapse font-mono text-label">
        <thead>
          <tr className={`text-left font-sans ${MUTED}`}>
            <th scope="col" className="pr-3 pb-1 font-semibold">
              키 (key)
            </th>
            <th scope="col" className="pb-1 font-semibold">
              값 (value)
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}>
              <td className="border-2 border-foreground px-2 py-1 font-semibold dark:border-foreground-dark">{k}</td>
              <td className="border-2 border-foreground bg-accent/8 px-3 py-1 dark:border-foreground-dark dark:bg-accent-dark/12">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {foot ? <p className={`font-mono text-label ${MUTED}`}>{foot}</p> : null}
    </div>
  );
}

function Hop({ code, note }: { code: string; note: string }) {
  return (
    <div className="flex items-center gap-2 pl-2">
      <ArrowDown className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
        <span className={`text-label font-bold ${/[\uac00-\ud7a3]/.test(code) ? "break-keep" : "font-mono break-all"}`}>{code}</span>
        <span className={`text-label leading-tight break-keep ${MUTED}`}>{note}</span>
      </span>
    </div>
  );
}

export function JsonRoundTrip() {
  const [mode, setMode] = useState<"good" | "bad">("good");
  const text = mode === "good" ? GOOD : BAD;
  const bad = mode === "bad";

  return (
    <SimPanel label="객체는 글자가 되어 건너가고, 건너가서 다시 객체가 돼요">
      <Choice
        label="글자로 바꾸는 방법"
        value={mode}
        onChange={setMode}
        options={[
          { value: "good", text: "JSON.stringify로" },
          { value: "bad", text: "손으로, 작은따옴표로" },
        ]}
      />

      <div className="flex flex-col gap-3" aria-live="polite">
        <ObjectCard title="객체 (내 메모리 안)" rows={bad ? [["menu_id", "2"]] : [["menu_id", "2"], ["qty", "1"]]} foot={bad ? undefined : "order"} />

        <Hop code={bad ? "직접 타이핑" : "JSON.stringify(order)"} note="객체를 글자로: 직렬화 (serialization)" />

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="text-label font-bold break-keep">선 위의 글자: JSON 문자열 (JSON text), {text.length}글자</p>
          <div className="flex flex-wrap gap-y-1" aria-label={text}>
            {[...text].map((c, i) => (
              <span
                key={i}
                className={`flex h-7 w-3.5 items-center justify-center border-y border-r border-line font-mono text-label font-semibold first:border-l dark:border-line-dark ${
                  c === "'" ? `${FAMILY[5].soft} ${FAMILY[5].text}` : c === '"' ? `${FAMILY[2].soft} ${FAMILY[2].text}` : "bg-surface dark:bg-surface-dark"
                }`}
              >
                {c === " " ? " " : c}
              </span>
            ))}
          </div>
          <p className={`text-label leading-snug break-keep ${MUTED}`}>
            {bad
              ? "키(key)를 작은따옴표로 감쌌어요. JavaScript 객체라면 괜찮지만 JSON 약속에는 어긋나요."
              : "키(key)마다 큰따옴표. 이 모양이 JSON 약속이에요. JSON 명세에서는 키를 name이라고 불러요. 요청 본문에 실리는 건 이 글자예요."}
          </p>
        </div>

        <Hop code={bad ? "서버가 JSON으로 풀기" : "JSON.parse(text)"} note={bad ? "글자를 객체로: 파싱 (parsing)" : "글자를 객체로: 파싱 (parsing, deserialization). res.json()도 이 일을 해요"} />

        {bad ? (
          <div className={`flex min-w-0 flex-col gap-1.5 border-2 p-2.5 ${FAMILY[4].border} ${FAMILY[4].soft}`}>
            <p className="flex flex-wrap items-center gap-1.5 text-label font-bold">
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
              못 풀었어요
              <StatusChip status={422} />
            </p>
            <p className="font-mono text-label leading-snug font-semibold break-words">json_invalid</p>
            <p className="font-mono text-label leading-snug break-words">Expecting property name enclosed in double quotes</p>
          </div>
        ) : (
          <ObjectCard title="다시 객체" rows={[["menu_id", "2"], ["qty", "1"]]} foot="back.qty → 1" />
        )}
      </div>

      {bad ? (
        <div className="flex min-w-0 flex-col gap-1">
          <p className={`text-label font-semibold ${MUTED}`}>서버가 돌려준 본문</p>
          <div data-scroll-ok className="overflow-x-auto rounded-md bg-surface-2 px-3 py-2 dark:bg-surface-2-dark">
            <p className="w-max font-mono text-label whitespace-pre">{BAD_RES}</p>
          </div>
        </div>
      ) : null}
    </SimPanel>
  );
}
