"use client";

// 26회차(HTML 폼): 가입 폼을 채우고 GET, POST를 바꿔 보며 무엇이 어디에 실려 가는지 본다.
// 보내는 글자는 브라우저 폼 전송과 같은 규칙(URLSearchParams)으로 만든다. 수업 index.html을
// 크롬에서 실제로 전송해 얻은 글자(userName=kim&pwd=1234&gender=F&techStack=...)와 같다.

import { useId, useState } from "react";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const INPUT =
  "min-h-11 w-full rounded-md border border-line bg-surface px-3 text-body dark:border-line-dark dark:bg-surface-dark";
const TECHS = ["database", "python", "Next.js"];

export function FormSubmitSimulator() {
  const id = useId();
  const [method, setMethod] = useState<"GET" | "POST">("POST");
  const [userName, setUserName] = useState("kim");
  const [gender, setGender] = useState<"" | "M" | "F">("F");
  const [techs, setTechs] = useState<string[]>(["database", "Next.js"]);
  const [hasName, setHasName] = useState(true);

  const params = new URLSearchParams();
  if (hasName) params.append("userName", userName);
  params.append("pwd", "1234");
  if (gender) params.append("gender", gender);
  TECHS.filter((t) => techs.includes(t)).forEach((t) => params.append("techStack", t));
  const data = params.toString();

  return (
    <div data-figure className="not-prose panel my-6 p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="전송 방식 고르기">
        <span className={`mr-1 text-label ${MUTED}`}>method</span>
        {(["GET", "POST"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMethod(m)}
            aria-pressed={method === m}
            className={`tap-feedback min-h-11 px-4 text-label font-semibold ${method === m ? "btn-action" : "btn"}`}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className="block text-label font-semibold">
            이름
          </label>
          <input
            id={`${id}-name`}
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            maxLength={20}
            autoComplete="off"
            className={INPUT}
          />
        </div>
        <fieldset>
          <legend className="text-label font-semibold">성별 (radio)</legend>
          <div className="flex flex-wrap gap-x-4">
            {(["M", "F"] as const).map((g) => (
              <label key={g} className="flex min-h-11 items-center gap-2 text-body">
                <input type="radio" name={`${id}-gender`} checked={gender === g} onChange={() => setGender(g)} className="h-5 w-5" />
                {g === "M" ? "남성" : "여성"}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-label font-semibold">관심 기술 (checkbox)</legend>
          <div className="flex flex-wrap gap-x-4">
            {TECHS.map((t) => (
              <label key={t} className="flex min-h-11 items-center gap-2 text-body">
                <input
                  type="checkbox"
                  checked={techs.includes(t)}
                  onChange={() => setTechs((v) => (v.includes(t) ? v.filter((x) => x !== t) : [...v, t]))}
                  className="h-5 w-5"
                />
                {t}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-label font-semibold">실험</legend>
          <label className="flex min-h-11 items-center gap-2 text-body">
            <input type="checkbox" checked={!hasName} onChange={() => setHasName((v) => !v)} className="h-5 w-5" />
            이름 칸의 name 속성 지우기
          </label>
        </fieldset>
      </div>

      <div className="mt-3 flex flex-col gap-2 rounded-md bg-surface-2 px-3 py-3 dark:bg-surface-2-dark" aria-live="polite">
        <div>
          <p className="text-label font-semibold">주소창</p>
          <p className="font-mono text-label leading-relaxed break-all">
            index.html
            {method === "GET" ? <span className="font-semibold text-action dark:text-action-dark">?{data}</span> : null}#
          </p>
        </div>
        <div>
          <p className="text-label font-semibold">요청 본문 (body)</p>
          <p className="font-mono text-label leading-relaxed break-all">
            {method === "POST" ? (
              <span className="font-semibold text-accent dark:text-accent-dark">{data}</span>
            ) : (
              <span className={`font-sans ${MUTED}`}>비어 있음</span>
            )}
          </p>
        </div>
      </div>

      <p className="mt-2 text-label leading-relaxed">
        {!hasName
          ? "name이 없는 칸은 값을 적어도 전송되지 않아요. userName이 통째로 빠졌어요."
          : method === "GET"
            ? "GET은 주소 뒤에 붙어 가요. 비밀번호 1234까지 주소창과 방문 기록에 남아요."
            : "POST는 본문에 실려 가서 주소창에 보이지 않아요. 다만 암호가 되는 것은 아니라서, 감추려면 HTTPS가 필요해요."}
      </p>
    </div>
  );
}
