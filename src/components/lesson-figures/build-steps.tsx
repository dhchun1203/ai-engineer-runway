"use client";

// 수업 레슨 "뜯어보기" 방식 1절: 빈 프로젝트(또는 어제 끝난 상태)에서 수업 코드까지 파일을 하나씩 더해 가는 그림.
// 단계마다 폴더 나무(tree), 그때 열리는 주소(urls), 한 줄 설명(caption)을 보여 준다.
//   tree: 경로 문자열 목록. "app/page.tsx"처럼 쓰고, 빈 폴더는 "public/"처럼 끝에 /를 붙인다.
//         그 단계의 file은 강조되고, 앞 단계에 없던 파일이면 "새 파일", 있던 파일이면 "고침" 딱지가 붙는다.
//   urls: "주소  설명" 꼴의 문자열. 공백 두 칸 앞이 주소, 뒤가 그 주소에서 보이는 것이다(두 칸이 없으면 첫 공백).
//         예: "/posts  게시글 목록". 설명과 caption의 `백틱`은 인라인 코드로 보인다. 앞 단계에 없던 주소는 "새로 열림", 설명이 바뀐 주소는 "바뀜"이 붙는다.
//         데이터 회차에서는 주소 대신 "변수 설명"으로 같은 칸을 쓴다(urlsLabel로 머리 글을 바꾼다).
//   start: 단계 0(시작 상태). 없으면 첫 단계부터 시작한다.

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, File as FileIcon, Folder, RotateCcw } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const PILL = "rounded-sm px-1.5 py-px font-sans text-[0.78rem] font-bold leading-snug";
const PILL_NEW = `${PILL} bg-accent text-surface dark:bg-accent-dark dark:text-background-dark`;
const PILL_EDIT = `${PILL} bg-warn/25 text-foreground ring-1 ring-warn dark:bg-warn-dark/25 dark:text-foreground-dark dark:ring-warn-dark`;

export type BuildState = { tree: string[]; urls: string[]; caption?: string };
export type BuildStep = { file: string | string[]; tree: string[]; urls: string[]; caption: string };

type Row = { key: string; name: string; depth: number; dir: boolean; path: string };

// 경로 목록을 들여쓴 줄 목록으로 편다. 폴더는 처음 나온 순서를 지키고, 같은 폴더의 파일은 그 폴더 아래로 모은다.
function flatten(paths: string[]): Row[] {
  type Node = { name: string; path: string; dir: boolean; kids: Node[] };
  const root: Node = { name: "", path: "", dir: true, kids: [] };
  for (const raw of paths) {
    const isDir = raw.endsWith("/");
    const parts = raw.replace(/\/+$/, "").split("/").filter(Boolean);
    let cur = root;
    parts.forEach((part, i) => {
      const leaf = i === parts.length - 1;
      const dir = !leaf || isDir;
      const path = parts.slice(0, i + 1).join("/") + (dir ? "/" : "");
      let next = cur.kids.find((k) => k.name === part && k.dir === dir);
      if (!next) {
        next = { name: part, path, dir, kids: [] };
        cur.kids.push(next);
      }
      cur = next;
    });
  }
  const rows: Row[] = [];
  const walk = (n: Node, depth: number) => {
    for (const k of n.kids) {
      rows.push({ key: k.path, name: k.dir ? `${k.name}/` : k.name, depth, dir: k.dir, path: k.path });
      walk(k, depth + 1);
    }
  };
  walk(root, 0);
  return rows;
}

// "주소  설명": 공백 두 칸 이상 앞이 주소, 뒤가 설명이다. 두 칸이 없으면 첫 공백에서 나눈다.
// 주소를 백틱으로 감싸 써도 된다(글자는 늘 코드 모양으로 보인다).
function splitUrl(line: string) {
  const t = line.trim();
  const m = t.match(/^(.+?)\s{2,}(.*)$/) ?? t.match(/^(\S+)\s*(.*)$/);
  const url = (m ? m[1] : t).trim().replace(/^`(.*)`$/, "$1");
  return { url, what: m ? m[2].trim() : "" };
}

export function BuildSteps({
  start,
  steps,
  treeLabel = "지금까지 만든 파일",
  urlsLabel = "지금 열리는 주소",
}: {
  start?: BuildState;
  steps: BuildStep[];
  treeLabel?: string;
  urlsLabel?: string;
}) {
  // 단계 목록: 시작 상태가 있으면 그것이 0번이다.
  const frames = useMemo(() => {
    const list: { files: string[]; tree: string[]; urls: string[]; caption: string; n: number | null }[] = [];
    if (start) list.push({ files: [], tree: start.tree, urls: start.urls, caption: start.caption ?? "시작 상태예요.", n: null });
    steps.forEach((s, i) =>
      list.push({ files: Array.isArray(s.file) ? s.file : [s.file], tree: s.tree, urls: s.urls, caption: s.caption, n: i + 1 }),
    );
    return list;
  }, [start, steps]);

  const [i, setI] = useState(0);
  const frame = frames[i];
  const prev = i > 0 ? frames[i - 1] : null;
  const lastIdx = frames.length - 1;

  const rows = flatten(frame.tree);
  const prevFiles = new Set(prev ? prev.tree.map((p) => p.replace(/\/+$/, "")) : frame.tree.map((p) => p.replace(/\/+$/, "")));
  const focus = new Set(frame.files.map((f) => f.replace(/\/+$/, "")));
  const prevUrls = new Map((prev ? prev.urls : frame.urls).map((u) => [splitUrl(u).url, splitUrl(u).what]));

  const caption = frame.n === null ? frame.caption : `**${frame.n}.** ${frame.caption}`;

  return (
    <div data-figure data-build-steps className="not-prose panel @container my-6 flex min-w-0 flex-col gap-3 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setI((n) => Math.max(0, n - 1))}
          disabled={i === 0}
          aria-label="이전 단계"
          className="btn tap-feedback min-h-11 px-3 text-label font-semibold disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          이전
        </button>
        <button
          type="button"
          onClick={() => setI((n) => (n === lastIdx ? 0 : n + 1))}
          aria-label={i === lastIdx ? "처음 단계로" : "다음 단계"}
          className="btn-action tap-feedback min-h-11 min-w-24 px-3 text-label font-semibold"
        >
          {i === lastIdx ? (
            <>
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              처음으로
            </>
          ) : (
            <>
              다음
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </>
          )}
        </button>
        <span className={`font-mono text-[0.8rem] @md:ml-auto ${MUTED}`}>
          {start ? `단계 ${i} / ${lastIdx}` : `단계 ${i + 1} / ${frames.length}`}
        </span>
      </div>

      <p
        aria-live="polite"
        className="min-h-[3.6em] border-l-4 border-warn bg-surface-2/60 px-3 py-2.5 text-body leading-relaxed dark:border-warn-dark dark:bg-surface-2-dark/60 [&_code]:bg-surface dark:[&_code]:bg-surface-dark"
      >
        {rich(caption)}
      </p>

      <div className="grid grid-cols-1 gap-3 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 border border-line bg-surface px-3 py-2.5 dark:border-line-dark dark:bg-surface-dark">
          <p className={`text-label font-bold ${MUTED}`}>{treeLabel}</p>
          <ul className="mt-1.5 flex flex-col gap-0.5" aria-label={treeLabel}>
            {rows.map((r) => {
              const lit = focus.has(r.path.replace(/\/+$/, ""));
              const isNew = !r.dir && !prevFiles.has(r.path) && prev !== null;
              const Icon = r.dir ? Folder : FileIcon;
              return (
                <li
                  key={r.key}
                  data-path={r.path}
                  data-lit={lit}
                  style={{ marginLeft: `${r.depth * 1.1}rem` }}
                  className={`flex min-h-8 min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 border-l-4 px-1.5 py-0.5 ${
                    lit ? "border-l-warn bg-warn/15 dark:border-l-warn-dark dark:bg-warn-dark/15" : "border-l-transparent"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${lit ? "" : MUTED}`} aria-hidden="true" />
                  <span className={`font-mono text-label [overflow-wrap:anywhere] ${r.dir || lit ? "font-bold" : ""}`}>
                    {r.name}
                  </span>
                  {lit && isNew ? <span className={PILL_NEW}>새 파일</span> : null}
                  {lit && !isNew && prev !== null ? <span className={PILL_EDIT}>고침</span> : null}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="min-w-0 border border-line bg-surface-2/40 px-3 py-2.5 dark:border-line-dark dark:bg-surface-2-dark/40">
          <p className={`text-label font-bold ${MUTED}`}>{urlsLabel}</p>
          <ul className="mt-1.5 flex flex-col gap-1" aria-label={urlsLabel}>
            {frame.urls.map((line) => {
              const { url, what } = splitUrl(line);
              const isNew = prev !== null && !prevUrls.has(url);
              const changed = prev !== null && !isNew && prevUrls.get(url) !== what;
              return (
                <li
                  key={url}
                  data-url={url}
                  className={`flex min-h-9 min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 border-l-4 px-1.5 py-0.5 ${
                    isNew || changed
                      ? "border-l-warn bg-warn/15 dark:border-l-warn-dark dark:bg-warn-dark/15"
                      : "border-l-transparent"
                  }`}
                >
                  <code className="font-mono text-label font-bold [overflow-wrap:anywhere]">{url}</code>
                  {what ? <span className="text-label">{rich(what)}</span> : null}
                  {isNew ? <span className={PILL_NEW}>새로 열림</span> : null}
                  {changed ? <span className={PILL_EDIT}>바뀜</span> : null}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
