"use client";

// 30회차(JavaScript DOM과 이벤트): HTML과 JavaScript를 고치고 실행하면 그 자리에서 화면이 그려지고
// 스크립트가 도는 칸. 화면은 sandbox iframe(allow-scripts, allow-forms만) 안에서 그려진다.
// 바깥 페이지와 출처가 달라 쿠키나 저장소에는 닿지 못한다.
// console.log와 실행 오류는 postMessage로 받아 JsConsole과 같은 모양으로 쌓는다.
// 폼이 preventDefault 없이 전송되면 진짜로 이동시키지 않고(그러면 이 사이트가 칸 안에 열린다),
// 칸을 처음부터 다시 그려서 "페이지가 새로 읽혔다"를 그대로 보여 준다.
// 프리셋의 출력과 화면은 크롬에서 직접 실행해 확인했다.

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const EDITOR =
  "h-64 w-full resize-y overflow-auto rounded-md border border-line bg-surface-2 p-3 font-mono! text-body leading-relaxed md:h-80 dark:border-line-dark dark:bg-surface-2-dark dark:[color-scheme:dark]";
const MIN_HEIGHT = 120;
const MAX_HEIGHT = 480;
const MAX_LINES = 200;

const PRESETS = {
  dom: {
    html: `<style>
  .active {
    color: blueviolet;
    font-weight: 700;
  }
</style>
<h1 id="title">DOM 연습</h1>
<ul class="menu">
  <li class="item">홈</li>
  <li class="item">소개</li>
  <li class="item">연락처</li>
</ul>
<div id="box"></div>`,
    js: `const title = document.querySelector("#title");
const items = document.querySelectorAll(".item");

console.log(title.textContent);
console.log(items.length);
items.forEach((item) => console.log(item.textContent));

title.textContent = "제목 변경";
items[0].classList.add("active");
items[1].classList.toggle("active");
console.log(items[1].classList.contains("active"));

const box = document.querySelector("#box");
box.innerHTML = "<b><u>굵게</u></b>";

const menu = document.querySelector(".menu");
const li = document.createElement("li");
li.className = "item";
li.textContent = "블로그";
menu.append(li);
items[2].remove();`,
  },
  event: {
    html: `<button id="like" type="button">좋아요</button> <span id="count">0</span>
<p>
  <textarea id="memo" maxlength="50" rows="3"></textarea>
  <span id="len">0/50</span>
</p>
<form id="signup">
  <input name="nickname" required placeholder="닉네임" />
  <button type="submit">가입</button>
</form>
<p id="msg"></p>`,
    js: `const like = document.querySelector("#like");
const count = document.querySelector("#count");
let likes = 0;

like.addEventListener("click", (event) => {
  likes += 1;
  count.textContent = likes;
  console.log(event.type, event.target.id);
});

const memo = document.querySelector("#memo");
const len = document.querySelector("#len");
memo.addEventListener("input", (e) => {
  len.textContent = \`\${e.target.value.length}/50\`;
});

const signup = document.querySelector("#signup");
const msg = document.querySelector("#msg");
signup.addEventListener("submit", (event) => {
  // 새로고침 막기
  event.preventDefault();
  const data = Object.fromEntries(new FormData(signup));
  msg.textContent = \`\${data.nickname}님 환영합니다!\`;
  signup.reset();
});`,
  },
  // 진짜 서버 요청이다. sandbox iframe에서도 이 주소는 어느 출처에서든 읽게 열려 있어 응답이 온다.
  fetch: {
    html: `<button id="load" type="button">사용자 불러오기</button>
<p id="output"></p>`,
    js: `const load = document.querySelector("#load");
const output = document.querySelector("#output");

async function loadUser() {
  output.textContent = "불러오는 중...";
  try {
    const response = await fetch("https://jsonplaceholder.typicode.com/users/1");
    console.log(response.status);
    const user = await response.json();
    output.textContent = user.name;
  } catch (error) {
    console.log(error.name);
    output.textContent = "불러오기 실패";
  }
}

load.addEventListener("click", loadUser);`,
  },
} as const;

type Line = { kind: "log" | "error" | "info"; text: string };
type Message = { domPlayground?: boolean; kind?: string; text?: string };

// iframe 안에서 사용자 코드보다 먼저 도는 부분. console을 바꿔 끼우고, 오류, 폼 전송, 링크 이동,
// 내용 높이를 바깥에 알린다. 출력 모양은 JsConsole(Node.js 방식)과 같다.
const PRELUDE = String.raw`
(() => {
  const send = (kind, text) => parent.postMessage({ domPlayground: true, kind, text }, "*");
  const elName = (el) => {
    const cls = typeof el.className === "string" ? el.className.trim() : "";
    return el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (cls ? "." + cls.split(/\s+/).join(".") : "");
  };
  const fmt = (v, depth = 0) => {
    if (typeof v === "string") return depth === 0 ? v : "'" + v + "'";
    if (typeof v === "bigint") return v + "n";
    if (typeof v === "function") return "[Function]";
    if (v instanceof Error) return v.name + ": " + v.message;
    if (v instanceof Element) return depth === 0 ? v.outerHTML : elName(v);
    if (v instanceof NodeList || v instanceof HTMLCollection) {
      const name = v instanceof NodeList ? "NodeList" : "HTMLCollection";
      const inner = Array.from(v, (x) => fmt(x, depth + 1)).join(", ");
      return name + "(" + v.length + ") " + (v.length === 0 ? "[]" : "[ " + inner + " ]");
    }
    if (Array.isArray(v)) return v.length === 0 ? "[]" : "[ " + v.map((x) => fmt(x, depth + 1)).join(", ") + " ]";
    if (v && typeof v === "object") {
      const proto = Object.getPrototypeOf(v);
      if (proto !== Object.prototype && proto !== null) return Object.prototype.toString.call(v);
      const keys = Object.keys(v);
      return keys.length === 0 ? "{}" : "{ " + keys.map((k) => k + ": " + fmt(v[k], depth + 1)).join(", ") + " }";
    }
    return String(v);
  };
  const print = (kind) => (...args) => send(kind, args.map((a) => fmt(a)).join(" "));
  console.log = print("log");
  console.info = print("log");
  console.warn = print("log");
  console.debug = print("log");
  console.error = print("error");
  console.table = (rows) => send("log", JSON.stringify(rows, null, 1).replace(/\n\s*/g, " "));
  console.clear = () => send("clear", "");

  addEventListener("error", (e) => {
    const err = e.error;
    send("error", err && err.name ? err.name + ": " + err.message : String(e.message).replace(/^Uncaught /, ""));
  });
  addEventListener("unhandledrejection", (e) => {
    const err = e.reason;
    send("error", err && err.name ? err.name + ": " + err.message : String(err));
  });

  // 사용자 코드의 리스너가 다 돈 뒤(window까지 올라온 뒤)에 본다.
  addEventListener("submit", (e) => {
    if (e.defaultPrevented) return;
    e.preventDefault();
    const form = e.target;
    let query = "";
    if (String(form.method || "get").toLowerCase() === "get") {
      try {
        query = new URLSearchParams(new FormData(form)).toString();
      } catch (_) {}
    }
    send("reload", query);
  });
  addEventListener("click", (e) => {
    const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
    if (!a || e.defaultPrevented) return;
    if ((a.getAttribute("href") || "").startsWith("#")) return;
    e.preventDefault();
    send("info", "이 칸에서는 링크로 다른 페이지에 가지 않아요.");
  });

  addEventListener("DOMContentLoaded", () => {
    // html 높이는 body의 바깥 여백까지 품는다. +2는 iframe 테두리 위아래 1px씩.
    const report = () => send("height", String(Math.ceil(document.documentElement.getBoundingClientRect().height) + 2));
    new ResizeObserver(report).observe(document.documentElement);
    new MutationObserver(report).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });
    // 화면 밖에 있을 때는 관찰자가 늦게 불려서, 몇 번 더 직접 잰다.
    addEventListener("load", report);
    addEventListener("resize", report);
    [50, 300, 1000].forEach((ms) => setTimeout(report, ms));
    ["click", "input", "submit"].forEach((type) => addEventListener(type, () => setTimeout(report, 0)));
  });
})();
`;

function buildDoc(html: string, js: string) {
  const safeJs = js.replace(/<\/script/gi, "<\\/script");
  return `<!doctype html><html lang="ko"><head><meta charset="UTF-8"><meta name="color-scheme" content="light"><script>${PRELUDE}</script></head><body>${html}
<script>${safeJs}
</script></body></html>`;
}

const subscribeNoop = () => () => {};

export function DomPlayground({ preset = "dom", tryThis }: { preset?: keyof typeof PRESETS; tryThis?: string }) {
  const id = useId();
  const initial = PRESETS[preset];
  const [html, setHtml] = useState<string>(initial.html);
  const [js, setJs] = useState<string>(initial.js);
  // run: 지금 iframe에 그려져 있는 코드. n이 바뀌면 iframe을 새로 만든다(= 페이지를 새로 읽는다).
  const [run, setRun] = useState<{ html: string; js: string; n: number }>({ html: initial.html, js: initial.js, n: 0 });
  const [lines, setLines] = useState<Line[]>([]);
  const [height, setHeight] = useState(MIN_HEIGHT);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  // 서버에서 그린 HTML에 iframe이 있으면 듣기 전에 스크립트가 돌아 출력을 놓친다. 그래서 브라우저에서만 그린다.
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const changed = html !== initial.html || js !== initial.js;

  useEffect(() => {
    const onMessage = (e: MessageEvent<Message>) => {
      // 지금 그려져 있는 iframe에서 온 것만 받는다.
      if (!frameRef.current || e.source !== frameRef.current.contentWindow) return;
      const data = e.data;
      if (!data || data.domPlayground !== true || typeof data.kind !== "string") return;
      const text = typeof data.text === "string" ? data.text : "";
      if (data.kind === "height") {
        const h = Number(text);
        if (Number.isFinite(h) && h > 2) setHeight(Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, h)));
        return;
      }
      if (data.kind === "reload") {
        const tail = text ? ` 주소 끝에 ?${text} 가 붙고,` : "";
        setLines([{ kind: "info", text: `페이지가 새로 읽혔어요(폼 전송).${tail} 화면의 값이 처음으로 돌아갔어요.` }]);
        setRun((r) => ({ ...r, n: r.n + 1 }));
        return;
      }
      if (data.kind === "clear") {
        setLines([{ kind: "info", text: "console.clear()로 앞의 출력을 지웠어요." }]);
        return;
      }
      const kind: Line["kind"] = data.kind === "error" ? "error" : data.kind === "info" ? "info" : "log";
      setLines((prev) => [...prev, { kind, text }].slice(-MAX_LINES));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const start = (nextHtml: string, nextJs: string) => {
    setLines([]);
    setRun((r) => ({ html: nextHtml, js: nextJs, n: r.n + 1 }));
  };

  const editorProps = {
    spellCheck: false,
    autoCapitalize: "off",
    autoCorrect: "off",
    autoComplete: "off",
    wrap: "off",
    className: EDITOR,
  } as const;

  return (
    <div data-figure className="not-prose panel my-6 p-4 sm:p-5">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <div className="text-label font-bold">실행해 보는 DOM</div>
        <div className="flex gap-1.5">
          {changed ? (
            <button
              type="button"
              onClick={() => {
                setHtml(initial.html);
                setJs(initial.js);
                start(initial.html, initial.js);
              }}
              className="btn tap-feedback min-h-11 px-3 text-label font-semibold"
            >
              처음으로
            </button>
          ) : null}
          <button type="button" onClick={() => start(html, js)} className="btn-action tap-feedback min-h-11 px-4 text-label font-semibold">
            실행
          </button>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor={`${id}-html`} className={`mb-1 block text-label font-semibold ${MUTED}`}>
            HTML
          </label>
          <textarea id={`${id}-html`} value={html} onChange={(e) => setHtml(e.target.value)} {...editorProps} />
        </div>
        <div className="min-w-0">
          <label htmlFor={`${id}-js`} className={`mb-1 block text-label font-semibold ${MUTED}`}>
            JavaScript
          </label>
          <textarea id={`${id}-js`} value={js} onChange={(e) => setJs(e.target.value)} {...editorProps} />
        </div>
      </div>
      <div className={`mt-3 mb-1 text-label font-semibold ${MUTED}`}>화면</div>
      {mounted ? (
        <iframe
          key={run.n}
          ref={frameRef}
          title="브라우저에 보이는 모습"
          sandbox="allow-scripts allow-forms"
          srcDoc={buildDoc(run.html, run.js)}
          style={{ height }}
          className="block w-full rounded-md border border-line bg-white dark:border-line-dark"
        />
      ) : (
        <div style={{ height }} className="rounded-md border border-line bg-white dark:border-line-dark" />
      )}
      <div className={`mt-3 mb-1 text-label font-semibold ${MUTED}`}>콘솔</div>
      <div
        className="max-h-64 min-h-14 overflow-auto rounded-md bg-foreground px-3 py-2 font-mono text-label leading-relaxed text-surface dark:bg-background-dark dark:text-foreground-dark"
        aria-live="polite"
        aria-label="콘솔 출력"
      >
        {lines.length === 0 ? (
          <span className="opacity-70">console.log 결과와 오류가 여기에 나와요.</span>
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
