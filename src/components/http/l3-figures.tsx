// 3편 본문 그림(정적, 서버 컴포넌트).
// - StatusFamilies: 첫 자리 다섯 갈래를 한 줄로 놓고, 4(보낸 쪽이 고친다)와 5(서버가 고친다)를
//   브라우저와 서버 두 칸으로 맞세운다. 갈래마다 이 편에서 받아 본 숫자를 적는다.
// - AuthVsForbidden: 같은 주소 GET /admin/sales 앞의 문 두 개. 토큰이 없으면 첫 문에서 401,
//   member 토큰이면 첫 문은 지나고 둘째 문에서 403.
// 응답은 2026-12-02 이 맥에서 카페 API(server.py)에 curl -i 로 받은 그대로다
// (401은 토큰 없이 /admin/sales, 403은 member 토큰으로 /admin/sales. date: 줄은 뺐다).

import { Check, Monitor, Server, X } from "lucide-react";
import { Figure } from "@/components/lesson-figures/figures";
import { Term } from "@/components/http/http-term";
import { FAMILY, MUTED, ON_SOLID, StatusChip, Wire, type Family } from "@/components/http/l2-wire";

const ROWS: { fam: Family; says: string; codes: string[] }[] = [
  { fam: 1, says: "아직 진행 중", codes: [] },
  { fam: 2, says: "잘 됐다", codes: ["200", "201", "204"] },
  { fam: 3, says: "다른 데로 가라", codes: ["301", "304"] },
  { fam: 4, says: "보낸 쪽이 잘못 보냈다", codes: ["401", "403", "404", "422"] },
  { fam: 5, says: "서버가 처리하다 망가졌다", codes: ["500"] },
];

export function StatusFamilies() {
  return (
    <Figure label="첫 자리가 갈래다: 상태 코드 클래스 (status code class)">
      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-5">
        {ROWS.map((r) => {
          const f = FAMILY[r.fam];
          return (
            <li key={r.fam} className={`flex min-w-0 items-center gap-3 border-2 px-3 py-2 sm:flex-col sm:items-start sm:gap-1.5 ${f.border} ${r.fam === 1 ? "border-dashed opacity-70" : f.soft}`}>
              <span className={`shrink-0 font-mono text-heading font-bold ${f.text}`}>{r.fam}xx</span>
              <span className="flex min-w-0 flex-col gap-1">
                <span lang="en" className={`text-label leading-tight font-bold ${f.text}`}>
                  {f.en}
                </span>
                <span className="text-label leading-snug font-bold break-keep">{r.says}</span>
                <span className="flex flex-wrap gap-1 font-mono text-label">
                  {r.codes.length > 0 ? (
                    r.codes.map((c) => (
                      <span key={c} className={`rounded-sm px-1.5 font-semibold ${ON_SOLID} ${f.solid}`}>
                        {c}
                      </span>
                    ))
                  ) : (
                    <span className={`font-sans ${MUTED}`}>이 편에서는 안 다뤄요</span>
                  )}
                </span>
              </span>
            </li>
          );
        })}
      </ol>

      {/* 4와 5: 고칠 곳이 정반대 */}
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            { fam: 4, Icon: Monitor, who: "보낸 쪽 (브라우저, 내 코드)", fix: "내가 보낸 것을 고쳐서 다시 보내요", eg: "주소, 토큰, 본문 값" },
            { fam: 5, Icon: Server, who: "받은 쪽 (서버)", fix: "아무리 고쳐 보내도 안 풀려요. 서버 코드를 고쳐야 해요", eg: "서버 터미널의 에러" },
          ] as const
        ).map((s) => {
          const f = FAMILY[s.fam];
          return (
            <div key={s.fam} className={`flex min-w-0 flex-col gap-1.5 border-2 border-foreground p-3 dark:border-foreground-dark`}>
              <span className="flex items-center gap-2">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center ${ON_SOLID} ${f.solid}`}>
                  <s.Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className={`font-mono text-heading leading-tight font-bold ${f.text}`}>{s.fam}xx</span>
                  <span lang="en" className={`text-label leading-tight font-bold ${f.text}`}>
                    {f.en}
                  </span>
                </span>
              </span>
              <span className="text-label leading-snug font-bold break-keep">고칠 곳: {s.who}</span>
              <span className="text-label leading-snug break-keep">{s.fix}</span>
              <span className={`text-label leading-snug break-keep ${MUTED}`}>먼저 볼 것: {s.eg}</span>
            </div>
          );
        })}
      </div>
    </Figure>
  );
}

// ---- AuthVsForbidden -------------------------------------------------------------------------

const RES_401 = 'HTTP/1.1 401 Unauthorized\nserver: uvicorn\ncontent-length: 35\ncontent-type: application/json\n\n{"detail":"토큰이 필요해요"}';
const RES_403 = 'HTTP/1.1 403 Forbidden\nserver: uvicorn\ncontent-length: 43\ncontent-type: application/json\n\n{"detail":"관리자만 볼 수 있어요"}';

// 문 1은 인증(authentication, 누구인지 확인), 문 2는 인가(authorization, 해도 되는지 확인)다.
const GATE_TERM = { 1: { ko: "인증", en: "authentication" }, 2: { ko: "인가", en: "authorization" } } as const;

function Gate({ n, ask, pass, stopped = false, skipped = false }: { n: 1 | 2; ask: string; pass: boolean; stopped?: boolean; skipped?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-2 border-2 px-2.5 py-2 ${skipped ? `border-dashed border-line dark:border-line-dark ${MUTED}` : "border-foreground dark:border-foreground-dark"}`}>
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
          skipped ? "bg-surface-2 dark:bg-surface-2-dark" : pass ? `${ON_SOLID} ${FAMILY[2].solid}` : `${ON_SOLID} ${stopped ? FAMILY[4].solid : ""}`
        }`}
      >
        {skipped ? <span className="font-mono text-label">{n}</span> : pass ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
      </span>
      <span className="min-w-0 text-label leading-snug break-keep">
        <strong>
          문 {n}. <Term ko={GATE_TERM[n].ko} en={GATE_TERM[n].en} />
        </strong>
        <span className="block">{ask}</span>
        <span className="block font-semibold">{skipped ? "여기까지 못 왔어요" : pass ? "통과" : "여기서 막힘"}</span>
      </span>
    </div>
  );
}

export function AuthVsForbidden() {
  return (
    <Figure label="같은 주소 GET /admin/sales, 문은 두 개">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="flex flex-wrap items-center gap-2 text-label font-bold">
            <StatusChip status={401} text="Unauthorized" />
            토큰 없이 왔다
          </p>
          <div data-scroll-ok className="overflow-x-auto rounded-md bg-surface-2 px-3 py-2 dark:bg-surface-2-dark">
            <div className="w-max font-mono text-label leading-relaxed whitespace-pre">
              {"GET /admin/sales HTTP/1.1\n"}
              <span className={MUTED}>(Authorization 줄이 없음)</span>
            </div>
          </div>
          <Gate n={1} ask="누구세요? (토큰이 있나)" pass={false} stopped />
          <Gate n={2} ask="관리자인가요?" pass={false} skipped />
          <Wire text={RES_401} after={<>&quot;누군지 모르겠다&quot;예요. 인증(authentication)에서 막혔어요. 로그인해서 토큰을 받아 오면 풀려요.</>} />
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <p className="flex flex-wrap items-center gap-2 text-label font-bold">
            <StatusChip status={403} text="Forbidden" />
            kim의 member 토큰으로 왔다
          </p>
          <div data-scroll-ok className="overflow-x-auto rounded-md bg-surface-2 px-3 py-2 dark:bg-surface-2-dark">
            <div className="w-max font-mono text-label leading-relaxed whitespace-pre">
              {"GET /admin/sales HTTP/1.1\n"}
              <strong>Authorization: Bearer eyJ...</strong>
            </div>
          </div>
          <Gate n={1} ask="누구세요? (토큰이 있나)" pass />
          <Gate n={2} ask="관리자인가요?" pass={false} stopped />
          <Wire text={RES_403} after={<>&quot;kim인 건 아는데 너는 안 된다&quot;예요. 인가(authorization)에서 막혔어요. 다시 로그인해도 안 풀려요. 권한이 있어야 해요.</>} />
        </div>
      </div>
    </Figure>
  );
}
