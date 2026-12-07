#!/usr/bin/env node
// 레슨 그림(시각화, 시뮬레이터)이 기기마다 상자 안에 다 들어가는지 검사한다.
//
// 왜 따로 있나: 그림 틀(Figure, data-figure)은 넘치면 자기 안에서 가로 스크롤이 된다.
// 그래서 "페이지가 가로로 밀리는가"만 보는 검사(e2e-mobile-overflow.mjs 등)는
// 그림 안에서 글자가 상자 밖으로 나가거나 그림이 잘려도 통과한다
// (2026-12-07, 31회차 "타입 안에 타입" 그림이 아이패드에서 잘린 것을 이렇게 놓쳤다).
//
// 판정: 네 폭(데스크톱 1440x900, 태블릿 1024x1366과 768x1024, 휴대폰 375x812)에서
//   1) 문서 전체 가로 넘침: documentElement.scrollWidth > clientWidth
//   2) 모든 [data-figure]와 그 안의 모든 요소: scrollWidth > clientWidth + 1
//      (글자가 상자 밖으로 나감, 그림이 틀 안에서 가로 스크롤됨, 잘림)
//   를 위반으로 본다. 접힌 칸(details)은 전부 펼쳐서 잰다.
//   제외: <pre>와 그 안(코드 블록은 가로 스크롤이 의도된 것),
//         <textarea>(실습 칸의 코드 입력 상자는 옆으로 스크롤되는 게 맞다),
//         <svg> 안의 요소(scrollWidth가 의미 없다. svg 자체는 검사한다),
//         data-scroll-ok 속성이 붙은 요소와 그 안(일부러 스크롤시키는 곳이면 붙인다).
//
// 실행(개발 서버가 켜져 있어야 한다):
//   node --env-file=.env.local scripts/check-figure-fit.mjs [--shots <폴더>] /class/31-react-typescript-cafe [/http/1 ...]
//   BASE_URL=http://localhost:3000 이 기본값. 페이지는 로그인이 필요해서, e2e 하네스와 같은
//   /unlock 쿠키(UNLOCK_SECRET)로 통과한다. 키 값은 어디에도 찍지 않는다.
//   --shots를 주면 폭마다 그림 하나하나를 잘라 PNG로 저장한다
//   (<폴더>/<경로>-<폭>-fig<번호>.png). 숫자 판정이 통과해도 스크린샷을 눈으로 본다:
//   겹침, 어색한 줄바꿈, 너무 작은 글자는 숫자로 안 잡힌다.
// 위반이 있으면 그림 이름, 폭, 넘친 요소와 글자를 찍고 exit 1.

import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const args = process.argv.slice(2);
let shotsDir = null;
const si = args.indexOf("--shots");
if (si !== -1) {
  shotsDir = args[si + 1];
  args.splice(si, 2);
}
const paths = args;
if (paths.length === 0) {
  console.error("사용법: node scripts/check-figure-fit.mjs <경로> [경로...]");
  process.exit(2);
}

const VIEWPORTS = [
  { width: 1440, height: 900, label: "데스크톱 1440" },
  { width: 1024, height: 1366, label: "태블릿 1024" },
  { width: 768, height: 1024, label: "태블릿 768" },
  { width: 375, height: 812, label: "휴대폰 375" },
];

function measure() {
  const docEl = document.documentElement;
  const out = {
    page: docEl.scrollWidth > docEl.clientWidth ? [docEl.scrollWidth, docEl.clientWidth] : null,
    figures: 0,
    problems: [],
  };
  const skip = (el) =>
    el.closest("pre, textarea, [data-scroll-ok]") || (el.tagName.toLowerCase() !== "svg" && el.closest("svg"));
  const figs = [...document.querySelectorAll("[data-figure]")].filter((f) => !f.parentElement?.closest("[data-figure]"));
  out.figures = figs.length;
  figs.forEach((fig, i) => {
    const name =
      fig.querySelector("figcaption")?.textContent?.trim() ||
      fig.textContent.trim().slice(0, 30);
    const bad = [];
    for (const el of [fig, ...fig.querySelectorAll("*")]) {
      if (skip(el)) continue;
      if (el.clientWidth === 0) continue;
      const over = el.scrollWidth - el.clientWidth;
      if (over > 1) {
        bad.push({
          tag: el.tagName.toLowerCase(),
          over,
          text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40),
        });
      }
    }
    if (bad.length > 0) {
      // 가장 안쪽(실제로 넘친 곳)을 먼저 보이게, 넘친 정도가 큰 순으로 몇 개만.
      bad.sort((a, b) => a.text.length - b.text.length || b.over - a.over);
      out.problems.push({ index: i + 1, name, bad: bad.slice(0, 4) });
    }
  });
  return out;
}

// 이 맥에 깔린 크롬을 쓴다(Playwright 전용 브라우저를 따로 받지 않아도 된다).
const browser = await chromium.launch({ channel: "chrome" });
if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });
if (!process.env.UNLOCK_SECRET) {
  console.error("UNLOCK_SECRET이 없습니다. node --env-file=.env.local 로 실행하세요.");
  process.exit(2);
}
const context = await browser.newContext();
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
    for (const vp of VIEWPORTS) {
      const page = await context.newPage();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const res = await page.goto(BASE + p, { waitUntil: "networkidle" });
      if (!res || res.status() >= 400 || page.url().includes("/login")) {
        console.log(`실패 ${p} [${vp.label}] 응답 ${res?.status()}`);
        failed++;
        await page.close();
        continue;
      }
      await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
      await page.waitForTimeout(500);
      const r = await page.evaluate(measure);
      if (r.page) {
        failed++;
        console.log(`실패 ${p} [${vp.label}] 페이지가 가로로 밀림: scrollWidth ${r.page[0]} > ${r.page[1]}`);
      }
      for (const prob of r.problems) {
        failed++;
        console.log(`실패 ${p} [${vp.label}] 그림 ${prob.index} "${prob.name}"`);
        for (const b of prob.bad) console.log(`    <${b.tag}> ${b.over}px 넘침: ${b.text}`);
      }
      if (shotsDir) {
        // 그림만 잘라 찍을 때 화면에 떠 있는 헤더, 목차 막대, 책갈피 버튼이 그림을 가리지 않게 숨긴다.
        await page.evaluate(() => {
          for (const el of document.querySelectorAll("body *")) {
            if (el.closest("[data-figure]")) continue;
            const pos = getComputedStyle(el).position;
            if (pos === "fixed" || pos === "sticky") el.style.visibility = "hidden";
          }
          // 개발 서버의 Next.js 표시(왼쪽 아래 N 버튼). 배포 화면에는 없다.
          for (const el of document.querySelectorAll("nextjs-portal")) el.style.display = "none";
        });
        const figs = page.locator("[data-figure]:not([data-figure] [data-figure])");
        const n = await figs.count();
        const base = p.replace(/^\//, "").replace(/\//g, "_") || "home";
        for (let k = 0; k < n; k++) {
          await figs.nth(k).screenshot({ path: path.join(shotsDir, `${base}-${vp.width}-fig${k + 1}.png`) });
        }
      }
      if (!r.page && r.problems.length === 0) {
        console.log(`통과 ${p} [${vp.label}] 그림 ${r.figures}개`);
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}
if (failed > 0) {
  console.log(`check-figure-fit: 위반 ${failed}건`);
  process.exit(1);
}
console.log("check-figure-fit: 모두 통과");
