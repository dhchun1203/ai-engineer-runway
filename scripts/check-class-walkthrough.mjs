// 수업 복습 레슨 "뜯어보기" 방식 검사(2026-12-15,
// docs/superpowers/specs/2026-12-15-class-lessons-walkthrough-design.md).
// frontmatter에 format: "walkthrough"가 있는 회차만 본다. 훑기 형태 회차는 check-class-skim.mjs가 본다.
//
//   node scripts/check-class-walkthrough.mjs                  # 뜯어보기 회차 전체
//   node scripts/check-class-walkthrough.mjs 36-nextjs-...    # 고른 회차(slug)
//   node scripts/check-class-walkthrough.mjs path/to/index.mdx  # 파일 직접(검사 자체 시험용)
//
// 문제가 있으면 exit 1:
//   - h2가 정해진 여섯 개, 정해진 순서가 아님
//   - 접힌 칸(details) 안에 h2, details 짝이 안 맞음
//   - CodeWalk 안에 코드 블록이 정확히 하나가 아님
//   - CodeWalk 묶음의 줄 번호가 1보다 작거나, from > to, to가 코드 줄 수를 넘음, 묶음끼리 겹침

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = "src/content/class-lessons";
const H2_ORDER = [/^1\. /, /^2\. /, /^3\. /, /^4\. /, /^5\. /, /^오늘 꼭 기억할 주의점$/];
const H2_LABEL = ["1. ...", "2. ...", "3. ...", "4. ...", "5. ...", "오늘 꼭 기억할 주의점"];

const isWalkthrough = (src) => /^format:\s*"walkthrough"/m.test(src);
const stripFrontmatter = (s) => s.replace(/^---\n[\s\S]*?\n---\n/, "");
// 코드 블록 안의 "## "는 제목이 아니므로 h2를 셀 때 코드 블록을 먼저 걷어낸다.
const stripCode = (s) => s.replace(/^```[^\n]*\n[\s\S]*?^```/gm, "");

function resolveTargets(args) {
  if (args.length) {
    return args.map((a) => (a.endsWith(".mdx") ? a : path.join(ROOT, a, "index.mdx")));
  }
  return readdirSync(ROOT)
    .filter((d) => !d.startsWith("."))
    .sort()
    .map((d) => path.join(ROOT, d, "index.mdx"))
    .filter((f) => existsSync(f) && isWalkthrough(readFileSync(f, "utf8")));
}

function headingProblems(body) {
  const problems = [];
  const h2 = [...stripCode(body).matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
  if (h2.length !== H2_ORDER.length) {
    problems.push(`h2가 ${h2.length}개(정해진 수 ${H2_ORDER.length}개): ${h2.join(" | ")}`);
  }
  H2_ORDER.forEach((re, i) => {
    if (h2[i] === undefined || !re.test(h2[i])) {
      problems.push(`${i + 1}번째 h2가 "${H2_LABEL[i]}" 꼴이 아님: ${h2[i] ?? "(없음)"}`);
    }
  });
  return problems;
}

function detailsProblems(body) {
  const problems = [];
  const opens = (body.match(/<details>/g) || []).length;
  const closes = (body.match(/<\/details>/g) || []).length;
  if (opens !== closes) problems.push(`details 짝 안 맞음(${opens}/${closes})`);
  for (const block of body.match(/<details>[\s\S]*?<\/details>/g) || []) {
    if (/^## /m.test(stripCode(block))) problems.push("접힌 칸 안에 h2");
  }
  return problems;
}

function codeWalkProblems(body) {
  const problems = [];
  let n = 0;
  for (const m of body.matchAll(/<CodeWalk\b([\s\S]*?)<\/CodeWalk>/g)) {
    n += 1;
    const block = m[1];
    const fileAttr = block.match(/file=(?:"([^"]*)"|'([^']*)')/);
    const name = fileAttr ? fileAttr[1] ?? fileAttr[2] : `CodeWalk #${n}`;
    const fences = [...block.matchAll(/^```[^\n]*\n([\s\S]*?)^```/gm)];
    if (fences.length !== 1) {
      problems.push(`${name}: 코드 블록이 ${fences.length}개(정확히 1개여야 함)`);
      continue;
    }
    const lineCount = fences[0][1].replace(/\n$/, "").split("\n").length;
    const head = block.slice(0, fences[0].index);
    const ranges = [...head.matchAll(/from:\s*(\d+)\s*,\s*to:\s*(\d+)/g)].map((r) => [Number(r[1]), Number(r[2])]);
    if (!ranges.length) problems.push(`${name}: 묶음(notes)이 없음`);
    for (const [from, to] of ranges) {
      if (from < 1) problems.push(`${name}: from ${from}이 1보다 작음`);
      if (from > to) problems.push(`${name}: from ${from} > to ${to}`);
      if (to > lineCount) problems.push(`${name}: to ${to}가 코드 줄 수 ${lineCount}를 넘음`);
    }
    const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i][0] <= sorted[i - 1][1]) {
        problems.push(`${name}: 묶음 ${sorted[i - 1].join("-")}과 ${sorted[i].join("-")}이 겹침`);
      }
    }
  }
  return { problems, count: n };
}

const targets = resolveTargets(process.argv.slice(2));
if (!targets.length) {
  console.log("뜯어보기 방식 회차가 없음");
  process.exit(0);
}

let failed = false;
for (const file of targets) {
  const src = readFileSync(file, "utf8");
  if (!isWalkthrough(src)) {
    console.log(`${file}: format: "walkthrough"가 아님(건너뜀)`);
    continue;
  }
  const body = stripFrontmatter(src);
  const walk = codeWalkProblems(body);
  const problems = [...headingProblems(body), ...detailsProblems(body), ...walk.problems];
  console.log(`${file}  CodeWalk=${walk.count}  문제=${problems.length}`);
  for (const p of problems) console.log(`   ${p}`);
  if (problems.length) failed = true;
}
process.exit(failed ? 1 : 0);
