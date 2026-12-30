#!/usr/bin/env node
// 휴대폰(375x812)에서 글자와 누르는 곳(버튼, 링크)이 너무 작지 않은지 잰다.
//
//   글자: 보이는 글자(직접 텍스트를 가진 요소)의 실제 글자 크기가 MIN_TEXT(기본 13px)보다
//         작으면 위반. svg 안 글자는 check-figure-fit.mjs가 따로 잰다.
//   누르는 곳: a, button, summary, input, select, [role=button]의 높이가 44px보다 작으면
//         위반(아이콘 버튼은 폭도 44px). 문장 속 링크(인라인 a)는 줄 높이를 따르므로 뺀다.
//   같은 위반은 (요소 모양, 글자 크기) 기준으로 묶어 몇 번 나왔는지만 센다.
//
// 실행(개발 서버가 켜져 있어야 한다):
//   node --env-file=.env.local scripts/check-mobile-sizes.mjs [--shots <폴더>] [경로...]
//   경로를 안 주면 주요 화면 전체를 돈다. --shots를 주면 화면마다 위에서부터
//   세 화면 높이를 잘라 PNG로 저장한다(<폴더>/<경로>-<번호>.png). 숫자로 못 잡는
//   어색함(겹침, 빽빽함)은 스크린샷을 눈으로 본다.
// 위반이 있으면 exit 1.

import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const MIN_TEXT = Number(process.env.MIN_TEXT ?? 13);
const MIN_TAP = 44;
const args = process.argv.slice(2);
let shotsDir = null;
const si = args.indexOf("--shots");
if (si !== -1) {
  shotsDir = args[si + 1];
  args.splice(si, 2);
}

const DEFAULT_PATHS = [
  "/",
  "/curriculum",
  "/step/1",
  "/lesson/1-4-relational-db-basics",
  "/class",
  "/class/31-react-typescript-cafe",
  "/class/commands",
  "/class/quiz",
  "/til",
  "/concepts",
  "/concepts/tokens",
  "/http",
  "/http/cache-https-cors",
  "/projects",
  "/projects/algoit",
  "/articles",
  "/articles/anthropic-messages-api-rust-migration",
  "/roadmap",
  "/roadmap/cs-foundations",
  "/basecamp",
  "/basecamp/ai-literacy-prompt",
  "/practice",
  "/practice/01-first-entry",
  "/review",
  "/bookmarks",
  "/notes",
  "/glossary",
];
const paths = args.length > 0 ? args : DEFAULT_PATHS;

function audit({ minText, minTap }) {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0;
  };
  const describe = (el) => {
    const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).slice(0, 4).join(".") : "";
    const data = [...el.attributes]
      .filter((a) => a.name.startsWith("data-") && a.name !== "data-fit-target")
      .map((a) => `[${a.name}]`)
      .slice(0, 2)
      .join("");
    return `${el.tagName.toLowerCase()}${cls ? "." + cls : ""}${data}`;
  };
  const small = new Map();
  for (const el of document.body.querySelectorAll("*")) {
    if (el.closest("svg, script, style, noscript, nextjs-portal, [aria-hidden='true']")) continue;
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!hasText || !visible(el)) continue;
    const px = parseFloat(getComputedStyle(el).fontSize);
    if (px >= minText) continue;
    const key = `${describe(el)} ${px}px`;
    const cur = small.get(key) ?? { what: describe(el), px, n: 0, text: el.textContent.trim().replace(/\s+/g, " ").slice(0, 30) };
    cur.n++;
    small.set(key, cur);
  }
  const taps = new Map();
  for (const el of document.body.querySelectorAll(
    "a[href], button, summary, input:not([type=hidden]), select, [role=button]",
  )) {
    if (el.closest("nextjs-portal")) continue;
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    // 문장 속 링크와 낱말 버튼(용어 풀이)은 줄 높이를 따른다(누를 곳은 글줄 전체).
    const inSentence = cs.display === "inline" || (cs.display === "inline-block" && el.parentElement?.closest("p, li"));
    if ((el.tagName === "A" || el.tagName === "BUTTON") && inSentence) continue;
    // 체크박스, 라디오는 감싼 label이 누를 곳이다.
    if (el.tagName === "INPUT" && ["checkbox", "radio"].includes(el.type) && el.closest("label")) continue;
    const r = el.getBoundingClientRect();
    // .hit-44는 ::before로 사방 10px씩 누를 곳을 넓힌다(globals.css).
    const pad = el.classList.contains("hit-44") ? 20 : 0;
    const iconOnly = !el.textContent.trim();
    const bad = r.height + pad < minTap - 0.5 || (iconOnly && r.width + pad < minTap - 0.5);
    if (!bad) continue;
    const key = `${describe(el)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    const cur = taps.get(key) ?? {
      what: describe(el),
      size: `${Math.round(r.width)}x${Math.round(r.height)}`,
      n: 0,
      text: (el.textContent.trim() || el.getAttribute("aria-label") || "").replace(/\s+/g, " ").slice(0, 30),
    };
    cur.n++;
    taps.set(key, cur);
  }
  const prose = document.querySelector(".prose > p");
  return {
    small: [...small.values()],
    taps: [...taps.values()],
    body: prose ? parseFloat(getComputedStyle(prose).fontSize) : null,
    pageWide: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  };
}

if (!process.env.UNLOCK_SECRET) {
  console.error("UNLOCK_SECRET이 없습니다. node --env-file=.env.local 로 실행하세요.");
  process.exit(2);
}
const browser = await chromium.launch({ channel: "chrome" });
if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });
const context = await browser.newContext({
  viewport: { width: 375, height: 812 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
{
  const unlock = await context.newPage();
  await unlock.goto(`${BASE}/unlock?key=${encodeURIComponent(process.env.UNLOCK_SECRET)}`);
  const ok = unlock.url().includes("state=ok");
  await unlock.close();
  if (!ok) {
    console.error("/unlock 통과 실패(키가 맞지 않음)");
    process.exit(2);
  }
}
let failed = 0;
try {
  for (const p of paths) {
    const page = await context.newPage();
    const res = await page.goto(BASE + p, { waitUntil: "networkidle" });
    if (!res || res.status() >= 400 || page.url().includes("/login")) {
      console.log(`실패 ${p} 응답 ${res?.status()}`);
      failed++;
      await page.close();
      continue;
    }
    await page.waitForTimeout(800);
    const r = await page.evaluate(audit, { minText: MIN_TEXT, minTap: MIN_TAP });
    const n = r.small.length + r.taps.length + (r.pageWide ? 1 : 0);
    failed += n;
    console.log(`${n ? "위반" : "통과"} ${p}  본문 ${r.body ?? "-"}px`);
    if (r.pageWide) console.log("    페이지가 가로로 밀림");
    for (const s of r.small) console.log(`    글자 ${s.px}px x${s.n}  ${s.what}  "${s.text}"`);
    for (const t of r.taps) console.log(`    누를 곳 ${t.size} x${t.n}  ${t.what}  "${t.text}"`);
    if (shotsDir) {
      const base = p.replace(/^\//, "").replace(/\//g, "_") || "home";
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let k = 0; k < 3 && k * 812 < height; k++) {
        await page.evaluate((y) => window.scrollTo(0, y), k * 812);
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(shotsDir, `${base}-${k + 1}.png`) });
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
if (failed > 0) {
  console.log(`check-mobile-sizes: 위반 ${failed}건`);
  process.exit(1);
}
console.log("check-mobile-sizes: 모두 통과");
