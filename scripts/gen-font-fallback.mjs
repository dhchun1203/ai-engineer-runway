#!/usr/bin/env node
// src/app/font-fallback.css를 만든다. 실행: node scripts/gen-font-fallback.mjs
// Pretendard(450KB)가 오기 전에 보이는 대체 글꼴(맥, 아이패드의 Apple SD Gothic Neo)의 글자 폭과
// 높이를 Pretendard에 맞춘다. 그래야 글꼴이 바뀌는 순간 줄바꿈이 달라져 화면이 밀리지 않는다.
// 아래 비율은 2026-12-01 크롬에서 두 글꼴의 실제 글자 폭을 재서 나눈 값이다
// (한글은 0.9992로 사실상 같아 100%로 둔다).

import fs from 'node:fs';

const FAMILY = 'Pretendard Fallback Apple';
const ASCENT = 0.952;
const DESCENT = 0.241;

// [굵기, Apple 글꼴 이름, 빈칸, 숫자, 라틴 글자와 기호]
const ROWS = [
  [400, 'AppleSDGothicNeo-Regular', 0.9544, 1.1109, 1.0632],
  [500, 'AppleSDGothicNeo-Medium', 0.9278, 1.1233, 1.0975],
  [600, 'AppleSDGothicNeo-SemiBold', 0.9049, 1.129, 1.0846],
  [700, 'AppleSDGothicNeo-Bold', 0.8783, 1.1354, 1.0604],
  [800, 'AppleSDGothicNeo-ExtraBold', 0.8555, 1.1416, 1.0873],
  [900, 'AppleSDGothicNeo-Heavy', 0.8289, 1.1272, 1.0525],
];
const pct = (n) => `${+(n * 100).toFixed(2)}%`;
const face = (weight, local, size, range) =>
  `@font-face{font-family:"${FAMILY}";src:local("${local}");font-weight:${weight};` +
  `size-adjust:${pct(size)};ascent-override:${pct(ASCENT / size)};descent-override:${pct(DESCENT / size)};` +
  `line-gap-override:0%;unicode-range:${range}}`;

const lines = ['/* scripts/gen-font-fallback.mjs가 만든 파일이다. 직접 고치지 않는다. */'];
for (const [weight, local, space, digit, latin] of ROWS) {
  lines.push(face(weight, local, space, 'U+20,U+A0'));
  lines.push(face(weight, local, digit, 'U+30-39'));
  lines.push(face(weight, local, latin, 'U+21-2F,U+3A-7E,U+A1-24F'));
  lines.push(face(weight, local, 1, 'U+1100-11FF,U+3000-318F,U+AC00-D7AF'));
}
fs.writeFileSync(new URL('../src/app/font-fallback.css', import.meta.url), lines.join('\n') + '\n');
console.log('font-fallback.css', lines.length - 1, '개');
