"use client";

// 28, 29회차(JavaScript): 코드를 고치고 실행하면 console.log 결과를 아래에 보여 주는 칸.
// 코드는 페이지와 떨어진 Web Worker에서 돈다. 화면(document)이 없고, 2초가 넘으면 멈춘다
// (무한 반복을 써도 탭이 굳지 않게). 출력 모양은 Node.js의 console.log와 비슷하게 맞췄다
// (배열은 [ 1, 2, 3 ], 문자열은 따옴표 없이). 예시의 출력은 Node.js 26으로 직접 실행해 확인했다.
// 30회차부터는 비동기도 돈다. 코드가 다 끝난 뒤에도 남은 타이머, 서버 요청이 있으면 그 출력을 기다린다
// (최대 5초). Promise를 찍으면 Node.js처럼 찍는 순간의 상태(<pending>, 값, <rejected>)를 보여 준다.

import { useEffect, useId, useRef, useState } from "react";
import { rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const TIME_LIMIT_MS = 2000;
const ASYNC_LIMIT_MS = 5000;

const PRESETS = {
  types: `console.log(typeof 20);
console.log(typeof "hello");
console.log(typeof true);
console.log(typeof undefined);
console.log(typeof null);
console.log(typeof 10n);
console.log(typeof [1, 2, 3]);
console.log(typeof { a: 1 });`,
  strings: `let course = "수영기초";
const week = 3;

console.log("강좌: " + course);
console.log(\`강좌: \${course}, \${week}주\`);

course = "Tennis Basic";
console.log(course.length);
console.log(course.toUpperCase());
console.log(course.includes("Basic"));

console.log("3" + 4);
console.log("3" * 4);
console.log(Number("abc"));`,
  operators: `console.log(1 == "1");
console.log(1 === "1");
console.log(0 == false);
console.log(10 % 3);
console.log(2 ** 10);
console.log(10 / 0);
console.log(0.1 + 0.2);`,
  branch: `const score = 87;
let grade;

if (score >= 90) {
  grade = "A";
} else if (score >= 80) {
  grade = "B";
} else {
  grade = "C";
}
console.log(\`\${score}점은 \${grade}등급\`);

const age = 18;
console.log(age >= 19 ? "성인" : "미성년");

const day = "화";
switch (day) {
  case "토":
  case "일":
    console.log("주말");
    break;
  default:
    console.log("평일");
}`,
  loops: `const scores = [72, 95, 88, 64, 91];
let sum = 0;
let max = scores[0];

for (const s of scores) {
  sum += s;
  if (s > max) max = s;
}
console.log(\`평균 \${sum / scores.length}, 최고 \${max}\`);

for (let i = 0; i < 10; i++) {
  if (i % 2 === 0) continue;
  if (i > 7) break;
  console.log(i);
}`,
  whileLoop: `let amount = 1000;
let months = 0;

while (amount < 10000) {
  amount *= 1.1;
  months++;
}
console.log(\`\${months}개월 뒤 \${Math.round(amount)}원\`);

let a = 1;
console.log(a++);
console.log(a);
console.log(++a);`,
  // 29회차(함수, 배열, 객체, JSON)
  hoisting: `console.log(a);
var a = "전역변수";

getData();
function getData() {
  console.log("Data...");
}

console.log(bb);
let bb = 20;`,
  functions: `function add(a, b) {
  return a + b;
}
const sub = function (a, b) {
  return a - b;
};
const mul = (a, b) => a * b;

console.log(add(10, 20));
console.log(sub(10, 5));
console.log(mul(5, 5));

function loginWithId(userId = "방문자") {
  console.log(userId, "로그인 성공");
}
loginWithId("zack");
loginWithId();

function divide(a, b) {
  if (b === 0) return null;
  return a / b;
}
console.log(divide(10, 0) ?? "0으로 나눌 수 없어요");`,
  callback: `function repeat(time, action) {
  for (let i = 0; i < time; i++) {
    action(i);
  }
}

repeat(3, (n) => console.log(\`\${n}번째 실행\`));

function shout(n) {
  console.log(\`\${n}번째 외침!\`);
}
repeat(2, shout);`,
  arrays: `const fruits = ["사과", "바나나"];
fruits.push("포도");
fruits.unshift("딸기");
console.log(fruits);

console.log(fruits.length, fruits[2], fruits.at(-1));
console.log(fruits.indexOf("사과"));
console.log(fruits.indexOf("망고"));
console.log(fruits.includes("망고"));

const copy = fruits.slice(1, 3);
console.log(copy);
console.log(fruits);`,
  json: `const user = {
  name: "김하늘",
  age: 30,
  skills: ["HTML", "Javascript", "DB"],
};
user.age = 28;
user.skills.push("TS");

const jsonStr = JSON.stringify(user);
console.log(jsonStr);
console.log(typeof jsonStr);

const backObj = JSON.parse(jsonStr);
console.log(backObj.name, backObj.skills[3]);
console.log(typeof backObj);`,
  // 30회차(예외 처리, 스프레드, 옵셔널 체이닝, 비동기)
  tryCatch: `function parseUser(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    console.log("읽기 실패", error.name);
    return null;
  } finally {
    console.log("JSON 파싱 작업 종료");
  }
}
console.log(parseUser('{"name": "김하늘"}'));
console.log(parseUser('{ name : "홍길동"}'));`,
  throwError: `function withdraw(balance, amount) {
  if (amount > balance) {
    throw new Error(\`잔액이 부족합니다. (잔액: \${balance}원)\`);
  }
  return balance - amount;
}
try {
  console.log(withdraw(10000, 3000));
  withdraw(10000, 20000);
  console.log("이 줄은 안 찍혀요");
} catch (error) {
  console.log("실패:", error.message);
}`,
  spread: `const nums = [1, 2, 3];
const total = [...nums, 4, 5];
console.log(total);

const settings = { theme: "dark", fontSize: 16 };
const globalSettings = { ...settings, fontFamily: "nanum gothic" };
console.log(globalSettings);

const user = { name: "김하늘", age: 23, level: 10 };
console.log(user.profile?.image);
console.log(user.getLevel?.());
console.log(user.level ?? 50);
console.log(user.nickname ?? "익명사용자");`,
  asyncOrder: `console.log("1. 시작");
setTimeout(() => console.log("3. 타이머 (1000ms)"), 1000);
console.log("2. 종료");

async function getScore() {
  return 100;
}
getScore().then((score) => console.log("점수:", score));`,
} as const;

type Line = { kind: "log" | "error" | "info"; text: string };

// Worker 안에서 도는 부분. console.log, console.table, console.clear를 바꿔 끼워 결과를 보낸다.
// 타이머, fetch, 응답 본문 읽기를 세어 두었다가, 코드가 끝나고 남은 일이 0이 되면 "done"을 보낸다.
const WORKER_SOURCE = String.raw`
const nativeSetTimeout = self.setTimeout.bind(self);
const nativeSetInterval = self.setInterval.bind(self);
const nativeClear = self.clearTimeout.bind(self);
const post = (m) => postMessage(m);
const SENTINEL = {};
let pending = 0;
let emitting = 0;
let evaluated = false;
let finished = false;
let chain = Promise.resolve();

const fmt = (v, depth, found) => {
  if (typeof v === "string") return depth === 0 ? v : "'" + v + "'";
  if (typeof v === "bigint") return v + "n";
  if (typeof v === "function") return "[Function]";
  if (v instanceof Promise) {
    found.push(v);
    return "\u0000" + (found.length - 1) + "\u0000";
  }
  if (v instanceof Error) return v.name + ": " + v.message;
  if (Array.isArray(v)) return v.length === 0 ? "[]" : "[ " + v.map((x) => fmt(x, depth + 1, found)).join(", ") + " ]";
  if (v && typeof v === "object") {
    const keys = Object.keys(v);
    return keys.length === 0 ? "{}" : "{ " + keys.map((k) => k + ": " + fmt(v[k], depth + 1, found)).join(", ") + " }";
  }
  return String(v);
};
// 찍는 순간의 상태를 본다. 이미 끝난 Promise면 그 값이, 아니면 SENTINEL이 먼저 온다.
const promiseText = (p) =>
  Promise.race([p, SENTINEL]).then(
    (v) => (v === SENTINEL ? "Promise { <pending> }" : "Promise { " + fmt(v, 1, []) + " }"),
    (e) => "Promise { <rejected> " + fmt(e, 1, []) + " }",
  );
const check = () =>
  nativeSetTimeout(() => {
    if (finished || !evaluated || pending > 0 || emitting > 0) return;
    finished = true;
    post({ kind: "done" });
  }, 0);
const emit = (kind, text, found) => {
  if (emitting === 0 && found.length === 0) {
    post({ kind, text });
    return;
  }
  emitting += 1;
  const ready = Promise.all(found.map(promiseText));
  chain = chain
    .then(() => ready)
    .then((texts) => {
      post({ kind, text: text.replace(/\u0000(\d+)\u0000/g, (_, i) => texts[Number(i)]) });
      emitting -= 1;
      check();
    });
};
const emitError = (err) => emit("error", err && err.name ? err.name + ": " + err.message : String(err), []);
const track = (promise) => {
  pending += 1;
  const settle = () => {
    pending -= 1;
    check();
  };
  promise.then(settle, settle);
  return promise;
};

console.log = (...args) => {
  const found = [];
  emit("log", args.map((a) => fmt(a, 0, found)).join(" "), found);
};
console.info = console.log;
console.warn = console.log;
console.debug = console.log;
console.error = (...args) => {
  const found = [];
  emit("error", args.map((a) => fmt(a, 0, found)).join(" "), found);
};
console.table = (rows) => emit("log", JSON.stringify(rows, null, 1).replace(/\n\s*/g, " "), []);
console.clear = () => post({ kind: "clear" });

const live = new Set();
self.setTimeout = (fn, ms, ...args) => {
  pending += 1;
  const id = nativeSetTimeout(() => {
    live.delete(id);
    try {
      if (typeof fn === "function") fn(...args);
    } catch (err) {
      emitError(err);
    }
    pending -= 1;
    check();
  }, ms);
  live.add(id);
  return id;
};
self.setInterval = (fn, ms, ...args) => {
  pending += 1;
  const id = nativeSetInterval(() => {
    try {
      if (typeof fn === "function") fn(...args);
    } catch (err) {
      emitError(err);
    }
  }, ms);
  live.add(id);
  return id;
};
self.clearTimeout = (id) => {
  if (!live.delete(id)) return;
  nativeClear(id);
  pending -= 1;
  check();
};
self.clearInterval = self.clearTimeout;

if (typeof self.fetch === "function") {
  const nativeFetch = self.fetch.bind(self);
  self.fetch = (...args) => track(nativeFetch(...args));
  for (const name of ["json", "text", "arrayBuffer", "blob", "formData"]) {
    const original = Response.prototype[name];
    Response.prototype[name] = function (...args) {
      return track(original.apply(this, args));
    };
  }
}
self.addEventListener("unhandledrejection", (e) => {
  e.preventDefault();
  emitError(e.reason);
});

self.onmessage = (e) => {
  try {
    (0, eval)(e.data);
  } catch (err) {
    emitError(err);
  }
  evaluated = true;
  post({ kind: "evaluated" });
  check();
};
`;

export function JsConsole({ preset = "types", tryThis }: { preset?: keyof typeof PRESETS; tryThis?: string }) {
  const id = useId();
  const [code, setCode] = useState<string>(PRESETS[preset]);
  const [lines, setLines] = useState<Line[] | null>(null);
  const [running, setRunning] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const changed = code !== PRESETS[preset];

  const stop = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
    if (timerRef.current) clearTimeout(timerRef.current);
    setRunning(false);
  };

  useEffect(() => stop, []);

  const run = () => {
    stop();
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    workerRef.current = worker;
    const out: Line[] = [];
    setLines([]);
    setRunning(true);
    worker.onmessage = (e: MessageEvent<{ kind: string; text?: string }>) => {
      const { kind, text = "" } = e.data;
      if (kind === "evaluated") {
        // 코드가 끝까지 달렸다. 여기서부터는 맡겨 둔 일(타이머, 서버 요청)의 출력을 기다린다.
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          stop();
          out.push({ kind: "info", text: "5초가 지나도 끝나지 않은 일이 있어서 여기서 멈췄어요." });
          setLines([...out]);
        }, ASYNC_LIMIT_MS);
        return;
      }
      if (kind === "done") {
        stop();
        if (out.length === 0) setLines([{ kind: "info", text: "출력이 없어요. console.log로 찍어 보세요." }]);
        return;
      }
      if (kind === "clear") {
        out.length = 0;
        out.push({ kind: "info", text: "console.clear()로 앞의 출력을 지웠어요." });
      } else {
        out.push({ kind: kind === "error" ? "error" : "log", text });
      }
      setLines([...out]);
    };
    timerRef.current = setTimeout(() => {
      stop();
      out.push({ kind: "error", text: "2초가 넘어서 멈췄어요. 끝나지 않는 반복이 있는지 보세요." });
      setLines([...out]);
    }, TIME_LIMIT_MS);
    worker.postMessage(code);
  };

  return (
    <div data-figure className="not-prose panel my-6 p-4 sm:p-5">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-label font-bold">
          실행해 보는 JavaScript
        </label>
        <div className="flex gap-1.5">
          {changed ? (
            <button
              type="button"
              onClick={() => {
                setCode(PRESETS[preset]);
                setLines(null);
              }}
              className="btn tap-feedback min-h-11 px-3 text-label font-semibold"
            >
              처음으로
            </button>
          ) : null}
          <button type="button" onClick={run} disabled={running} className="btn-action tap-feedback min-h-11 px-4 text-label font-semibold">
            {running ? "실행 중" : "실행"}
          </button>
        </div>
      </div>
      <textarea
        id={id}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        wrap="off"
        rows={Math.min(18, code.split("\n").length + 1)}
        className="mt-2 w-full resize-y overflow-auto rounded-md border border-line bg-surface-2 p-3 font-mono! text-body leading-relaxed dark:border-line-dark dark:bg-surface-2-dark dark:[color-scheme:dark]"
      />
      <div
        className="mt-2 min-h-14 overflow-x-auto rounded-md bg-foreground px-3 py-2 font-mono text-label leading-relaxed text-surface dark:bg-background-dark dark:text-foreground-dark"
        aria-live="polite"
        aria-label="실행 결과"
      >
        {lines === null ? (
          <span className="opacity-70">실행을 누르면 console.log 결과가 여기에 나와요.</span>
        ) : (
          lines.map((l, i) => (
            <div
              key={i}
              className={`whitespace-pre ${l.kind === "error" ? "text-destructive-dark" : l.kind === "info" ? "opacity-70" : ""}`}
            >
              {l.text}
            </div>
          ))
        )}
      </div>
      {tryThis ? <p className={`mt-2 text-label leading-relaxed ${MUTED}`}>{rich(tryThis)}</p> : null}
    </div>
  );
}
