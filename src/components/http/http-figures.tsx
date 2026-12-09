// "HTTP 뜯어보기" 본문 그림 부품(정적, 서버 컴포넌트). 수업 레슨 그림(Figure 안에 넣어 쓰는
// Boxes, Seq 등)과 같은 판 위에 놓되, HTTP 이야기에 맞는 모양을 따로 만든다.
// - AnnotatedLine: 실제 출력 한 줄을 칸마다 밑줄과 이름표로 읽기(DNS 답 한 줄 등)
// - MessageAnatomy: HTTP 메시지 원문을 첫 줄, 헤더, 빈 줄, 본문 구역으로 나눠 보기
// - LayerPipe: TCP 선 안에 TLS 암호, 그 안에 HTTP 글자가 겹겹이 든 관
// - TimeBars: 같은 눈금 위에 시간 막대 견주기(아낀 시간은 점선 칸)
// - TimingWaterfall: 크롬 Network 탭의 Timing 막대와 재생기 단계 짝짓기
// 색은 http-tones의 단계 색이다. 글자 안의 `코드`는 수업 레슨 그림과 같은 rich()로 칩이 된다.

import { Fragment, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Lock, Monitor, Server } from "lucide-react";
import { rich } from "@/components/lesson-figures/figures";
import { MUTED_TEXT as MUTED, STAGE_TONE, type Stage } from "@/components/http/http-tones";

// MDX에서는 수업 레슨 그림과 같은 색 이름을 쓴다. 단계 색에 이렇게 짝지어 칠한다.
type Tone = "blue" | "rust" | "amber" | "ok" | "neutral";
const TONE_STAGE: Record<Tone, Stage> = { blue: "tcp", rust: "http", amber: "dns", ok: "tls", neutral: "parse" };
const tone = (t: Tone = "neutral") => STAGE_TONE[TONE_STAGE[t]];

// ---- AnnotatedLine ---------------------------------------------------------------------------

// 위 칸은 출력 한 줄 그대로(좁으면 이 칸만 가로로 밀린다), 아래는 칸마다의 이름과 뜻이다.
// 같은 색 밑줄과 같은 색 이름표로 짝을 짓는다. term은 그 칸의 공식 명칭("이름 (NAME)"),
// tag는 밑줄 바로 아래에 적는 짧은 영문 이름(NAME, TTL 등)이다.
export function AnnotatedLine({ fields }: { fields: { text: string; term?: string; tag?: string; note: string; tone?: Tone }[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div data-scroll-ok className="overflow-x-auto rounded-md bg-surface-2 px-3 py-3 dark:bg-surface-2-dark">
        <div className="flex flex-wrap items-start gap-x-3 gap-y-2 whitespace-pre sm:gap-x-4">
          {fields.map((f, i) => (
            <span key={i} className="flex flex-col gap-1.5">
              <span className={`border-b-4 pb-1 font-mono text-body font-semibold ${tone(f.tone).border} ${tone(f.tone).text}`}>{f.text}</span>
              {f.tag ? <span className={`font-mono text-label leading-none font-semibold ${MUTED}`}>{f.tag}</span> : null}
            </span>
          ))}
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
        {fields.map((f, i) => (
          <li key={i} className={`flex min-w-0 flex-col gap-0.5 border-l-4 pl-2.5 ${tone(f.tone).left}`}>
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
              <span className={`font-mono text-label font-semibold break-all ${tone(f.tone).text}`}>{f.text}</span>
              {f.term ? <span className="text-label font-bold break-keep">{f.term}</span> : null}
            </span>
            <span className={`text-label leading-snug break-keep ${MUTED}`}>{rich(f.note)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---- MessageAnatomy --------------------------------------------------------------------------

type Region = {
  label: string;
  // 그 구역의 공식 명칭("상태줄 (status line)"). 구역 맨 위에 구역 색으로 적는다.
  term?: string;
  note?: string;
  lines: string[];
  tone?: Tone;
  // 굵게 보여 줄 줄 번호(0부터). 본문에서 짚는 헤더 줄에 쓴다.
  mark?: number[];
};

export function MessageAnatomy({ regions }: { regions: Region[] }) {
  return (
    <div className="flex flex-col border-2 border-foreground dark:border-foreground-dark">
      {regions.map((r, i) => {
        const blank = r.lines.length === 1 && r.lines[0] === "";
        return (
          <div
            key={i}
            className={`flex min-w-0 gap-3 border-l-8 px-3 py-2 ${tone(r.tone).left} ${i > 0 ? "border-t border-t-line dark:border-t-line-dark" : ""} ${
              blank ? "bg-surface-2 dark:bg-surface-2-dark" : ""
            }`}
          >
            <span className={`w-14 shrink-0 pt-0.5 text-label font-bold break-keep ${tone(r.tone).text}`}>{r.label}</span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              {r.term ? <span className={`pt-0.5 text-label leading-snug font-bold break-keep ${tone(r.tone).text}`}>{r.term}</span> : null}
              {blank ? (
                <span className={`text-label ${r.term ? "" : "pt-0.5"} ${MUTED}`}>(아무 글자 없는 줄)</span>
              ) : (
                <div data-scroll-ok className="overflow-x-auto font-mono text-label leading-relaxed whitespace-pre">
                  {r.lines.map((l, j) => (
                    <Fragment key={j}>
                      {j > 0 ? "\n" : null}
                      {r.mark?.includes(j) ? <strong className={tone(r.tone).text}>{l}</strong> : l}
                    </Fragment>
                  ))}
                </div>
              )}
              {r.note ? <span className={`text-label leading-snug break-keep ${MUTED}`}>{rich(r.note)}</span> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---- LayerPipe -------------------------------------------------------------------------------

// term은 줄임말을 푼 이름(TCP = Transmission Control Protocol)이다.
type Layer = { name: string; term?: string; ms: string; desc: string; tone: Tone };

function Endpoint({ Icon, name, row = false }: { Icon: typeof Monitor; name: string; row?: boolean }) {
  return (
    <div className={`flex shrink-0 items-center gap-1.5 text-center ${row ? "flex-row" : "w-14 flex-col self-center"}`}>
      <span className="panel flex h-10 w-10 items-center justify-center border-2">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="text-label leading-tight font-bold break-keep">{name}</span>
    </div>
  );
}

// 바깥 층부터 안쪽 층 순서. 맨 안쪽 층 안에는 실제로 오가는 글자 두 통이 든다.
// 넓은 화면은 관 양쪽에 브라우저와 서버를 세우고, 휴대폰은 관 위에 한 줄로 놓아 관을 넓게 쓴다.
export function LayerPipe({ layers, letters }: { layers: Layer[]; letters: [string, string] }) {
  const nest = (k: number): ReactNode => {
    if (k >= layers.length) {
      return (
        <div data-scroll-ok className="flex min-w-0 flex-col gap-1.5 overflow-x-auto font-mono text-label">
          <span className="flex w-fit items-center gap-1 border border-foreground bg-surface px-1.5 py-0.5 whitespace-nowrap dark:border-foreground-dark dark:bg-surface-dark">
            {letters[0]}
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </span>
          <span className="flex w-fit items-center gap-1 self-end border border-foreground bg-surface px-1.5 py-0.5 whitespace-nowrap dark:border-foreground-dark dark:bg-surface-dark">
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {letters[1]}
          </span>
        </div>
      );
    }
    const l = layers[k];
    const t = tone(l.tone);
    return (
      <div className={`flex min-w-0 flex-col gap-2 rounded-md border-2 bg-surface p-2 sm:p-2.5 dark:bg-surface-dark ${t.border}`}>
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 text-label leading-snug">
          <span className={`inline-flex items-center gap-1 font-bold ${t.text}`}>
            {l.tone === "ok" ? <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
            {l.name}
            {l.term ? <span className={`font-medium ${MUTED}`}>({l.term})</span> : null}
          </span>
          <span className="font-mono font-semibold tabular-nums">{l.ms}</span>
          <span className={`min-w-0 break-keep ${MUTED}`}>{rich(l.desc)}</span>
        </p>
        {nest(k + 1)}
      </div>
    );
  };
  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-stretch sm:gap-2">
      <div className="flex items-center gap-2 sm:hidden">
        <Endpoint Icon={Monitor} name="브라우저" row />
        <span className="h-0 min-w-4 flex-1 border-t-2 border-dashed border-foreground dark:border-foreground-dark" aria-hidden="true" />
        <Endpoint Icon={Server} name="서버" row />
      </div>
      <div className="hidden sm:flex">
        <Endpoint Icon={Monitor} name="브라우저" />
      </div>
      <div className="min-w-0 flex-1">{nest(0)}</div>
      <div className="hidden sm:flex">
        <Endpoint Icon={Server} name="서버" />
      </div>
    </div>
  );
}

// ---- TimeBars --------------------------------------------------------------------------------

export function TimeBars({
  rows,
  saved,
}: {
  rows: { label: string; ms: number; note?: string; tone?: Tone }[];
  // 둘째 막대 뒤에 첫 막대와의 차이를 점선 칸으로 붙인다.
  saved?: string;
}) {
  const max = Math.max(...rows.map((r) => r.ms));
  return (
    <div className="flex flex-col gap-4">
      {rows.map((r, i) => (
        <div key={i} className="flex flex-col gap-1.5">
          <p className="flex items-baseline justify-between gap-3">
            <span className="text-label font-bold break-keep">{rich(r.label)}</span>
            <span className="font-mono text-heading font-semibold tabular-nums">{r.ms}ms</span>
          </p>
          <div className="flex h-7 w-full">
            <span className={`h-full ${tone(r.tone).solid}`} style={{ width: `${(r.ms / max) * 100}%` }} aria-hidden="true" />
            {saved && i > 0 && r.ms < max ? (
              <span
                className={`flex h-full items-center justify-center border-2 border-l-0 border-dashed border-line text-label font-semibold whitespace-nowrap dark:border-line-dark ${MUTED}`}
                style={{ width: `${((max - r.ms) / max) * 100}%` }}
              >
                {saved}
              </span>
            ) : null}
          </div>
          {r.note ? <span className={`text-label leading-snug break-keep ${MUTED}`}>{rich(r.note)}</span> : null}
        </div>
      ))}
    </div>
  );
}

// ---- TimingWaterfall -------------------------------------------------------------------------

// 막대 위치와 길이는 재생기에서 잰 시간(DNS 3, TCP 40, TLS 52, 첫 바이트 45ms)의 비율이다.
// 크롬은 TLS 악수도 연결 맺기에 넣어 세서, Initial connection 막대가 SSL 구간까지 덮는다.
// term은 크롬이 붙인 이름 말고 흔히 부르는 이름이다(첫 바이트까지의 시간 = TTFB).
const WATERFALL: { group: string; rows: { stage: Stage; chip: string; name: string; term?: string; start: number; ms: number }[] }[] = [
  {
    group: "Connection Start",
    rows: [
      { stage: "dns", chip: "DNS", name: "DNS Lookup", start: 0, ms: 3 },
      { stage: "tcp", chip: "TCP", name: "Initial connection", start: 3, ms: 92 },
      { stage: "tls", chip: "TLS", name: "SSL", start: 43, ms: 52 },
    ],
  },
  {
    group: "Request/Response",
    rows: [{ stage: "http", chip: "HTTP", name: "Waiting for server response", term: "TTFB (Time To First Byte)", start: 95, ms: 45 }],
  },
];
const WATERFALL_TOTAL = 140;

export function TimingWaterfall() {
  return (
    <div className="flex flex-col gap-3">
      {WATERFALL.map((g) => (
        <div key={g.group} className="flex flex-col gap-2">
          <p className={`border-b border-line pb-1 font-mono text-label font-semibold dark:border-line-dark ${MUTED}`}>{g.group}</p>
          {g.rows.map((r) => (
            <div key={r.name} className="flex flex-col gap-1">
              <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                <span
                  className={`w-12 shrink-0 rounded-sm py-0.5 text-center text-label font-bold text-surface dark:text-background-dark ${STAGE_TONE[r.stage].solid}`}
                >
                  {r.chip}
                </span>
                <span className="min-w-0 font-mono text-label font-semibold break-keep">{r.name}</span>
                {r.term ? <span className={`text-label break-keep ${MUTED}`}>{r.term}</span> : null}
              </p>
              <div className="relative h-3 w-full bg-surface-2 dark:bg-surface-2-dark" aria-hidden="true">
                <span
                  className={`absolute inset-y-0 min-w-1 ${STAGE_TONE[r.stage].solid}`}
                  style={{ left: `${(r.start / WATERFALL_TOTAL) * 100}%`, width: `${(r.ms / WATERFALL_TOTAL) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
