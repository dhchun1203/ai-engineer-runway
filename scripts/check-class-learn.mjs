// 수업 복습 레슨 "익히기" 방식 검사(2026-12-31). frontmatter에 format: "learn"이 있는 회차만 본다.
//
//   node scripts/check-class-learn.mjs            # 익히기 회차 전체
//   node scripts/check-class-learn.mjs 40-...     # 고른 회차(slug)
//
// 문제가 있으면 exit 1:
//   - h2가 "1. ", "2. " ...로 이어지지 않음(목차 막대가 h2를 1부터 센다)
//   - TypeAlong(직접 치기)이 있는 절에 Predict(예상)나 Recall(떠올리기)이 없음
//   - Predict의 answer가 보기 범위를 벗어남, 태그 짝이 안 맞음, 접힌 칸 안에 h2

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = "src/content/class-lessons";
const isLearn = (src) => /^format:\s*"learn"/m.test(src);
const stripCode = (s) => s.replace(/^```[^\n]*\n[\s\S]*?^```/gm, "");
const count = (s, re) => (s.match(re) || []).length;

const args = process.argv.slice(2);
const slugs = args.length ? args : readdirSync(ROOT).filter((d) => !d.startsWith(".")).sort();
let failed = false;
let seen = 0;

for (const slug of slugs) {
  const file = path.join(ROOT, slug, "index.mdx");
  if (!existsSync(file)) {
    if (args.length) {
      console.log(`${file}: 파일 없음`);
      failed = true;
    }
    continue;
  }
  const src = readFileSync(file, "utf8");
  if (!isLearn(src)) {
    if (args.length) {
      console.log(`${file}: format: "learn"이 아님`);
      failed = true;
    }
    continue;
  }
  seen += 1;
  const body = stripCode(src.replace(/^---\n[\s\S]*?\n---\n/, ""));
  const problems = [];

  body.split(/^(?=## )/m).slice(1).forEach((section, i) => {
    const title = section.split("\n", 1)[0].slice(3);
    if (!title.startsWith(`${i + 1}. `)) problems.push(`${i + 1}번째 h2가 "${i + 1}. "로 시작하지 않음: ${title}`);
    if (section.includes("<TypeAlong>")) {
      if (!section.includes("<Predict")) problems.push(`${title}: 예상하기(Predict)가 없음`);
      if (!section.includes("<Recall")) problems.push(`${title}: 떠올리기(Recall)가 없음`);
    }
  });
  for (const tag of ["Predict", "Recall", "TypeAlong", "details"]) {
    const open = count(body, new RegExp(`<${tag}\\b`, "g"));
    const close = count(body, new RegExp(`</${tag}>`, "g"));
    if (open !== close) problems.push(`${tag} 짝 안 맞음(${open}/${close})`);
  }
  for (const block of body.match(/<details>[\s\S]*?<\/details>/g) || []) {
    if (/^## /m.test(block)) problems.push("접힌 칸 안에 h2");
  }
  for (const m of body.matchAll(/<Predict\b[\s\S]*?options=\{(\[[\s\S]*?\])\}\s*answer=\{(\d+)\}/g)) {
    const options = JSON.parse(m[1].replace(/,\s*\]$/, "]"));
    if (Number(m[2]) >= options.length) problems.push(`Predict answer ${m[2]}이 보기 ${options.length}개를 벗어남`);
  }

  console.log(`${slug}  예상=${count(body, /<Predict\b/g)}  치기=${count(body, /<TypeAlong>/g)}  떠올리기=${count(body, /<Recall\b/g)}  문제=${problems.length}`);
  for (const p of problems) console.log(`   ${p}`);
  if (problems.length) failed = true;
}
if (!seen && !args.length) console.log("익히기 방식 회차가 없음");
process.exit(failed ? 1 : 0);
