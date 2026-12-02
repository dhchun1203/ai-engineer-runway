// "HTTP 뜯어보기" 단계 색. 재생기, 본문 그림, 크롬 Timing 그림이 모두 같은 색을 쓴다.
// DNS = 황토, TCP = 파랑, TLS = 초록, HTTP = 주황, 브라우저 안의 일 = 잉크.
// "use client" 파일이 아니라서 서버 컴포넌트 그림과 클라이언트 시뮬레이터가 함께 읽는다.
// Tailwind가 클래스를 찾을 수 있게 문자열을 조립하지 않고 통째로 적는다.

export type Stage = "parse" | "dns" | "tcp" | "tls" | "http";

export const STAGE_TONE: Record<
  Stage,
  {
    // 글자, 면(꽉 찬), 옅은 면(배경), SVG 선, SVG 면, SVG 옅은 면, 테두리, 왼쪽 굵은 테두리
    text: string;
    solid: string;
    soft: string;
    stroke: string;
    fill: string;
    band: string;
    border: string;
    left: string;
  }
> = {
  parse: {
    text: "text-foreground dark:text-foreground-dark",
    solid: "bg-foreground dark:bg-foreground-dark",
    soft: "bg-surface-2 dark:bg-surface-2-dark",
    stroke: "stroke-foreground dark:stroke-foreground-dark",
    fill: "fill-foreground dark:fill-foreground-dark",
    band: "fill-surface-2 dark:fill-surface-2-dark",
    border: "border-foreground dark:border-foreground-dark",
    left: "border-l-foreground dark:border-l-foreground-dark",
  },
  dns: {
    text: "text-warn dark:text-warn-dark",
    solid: "bg-warn dark:bg-warn-dark",
    soft: "bg-warn/10 dark:bg-warn-dark/15",
    stroke: "stroke-warn dark:stroke-warn-dark",
    fill: "fill-warn dark:fill-warn-dark",
    band: "fill-warn/10 dark:fill-warn-dark/15",
    border: "border-warn dark:border-warn-dark",
    left: "border-l-warn dark:border-l-warn-dark",
  },
  tcp: {
    text: "text-accent dark:text-accent-dark",
    solid: "bg-accent dark:bg-accent-dark",
    soft: "bg-accent/8 dark:bg-accent-dark/12",
    stroke: "stroke-accent dark:stroke-accent-dark",
    fill: "fill-accent dark:fill-accent-dark",
    band: "fill-accent/8 dark:fill-accent-dark/12",
    border: "border-accent dark:border-accent-dark",
    left: "border-l-accent dark:border-l-accent-dark",
  },
  tls: {
    text: "text-ok dark:text-ok-dark",
    solid: "bg-ok dark:bg-ok-dark",
    soft: "bg-ok/8 dark:bg-ok-dark/12",
    stroke: "stroke-ok dark:stroke-ok-dark",
    fill: "fill-ok dark:fill-ok-dark",
    band: "fill-ok/8 dark:fill-ok-dark/12",
    border: "border-ok dark:border-ok-dark",
    left: "border-l-ok dark:border-l-ok-dark",
  },
  http: {
    text: "text-action dark:text-action-dark",
    solid: "bg-action dark:bg-action-dark",
    soft: "bg-action/8 dark:bg-action-dark/12",
    stroke: "stroke-action dark:stroke-action-dark",
    fill: "fill-action dark:fill-action-dark",
    band: "fill-action/8 dark:fill-action-dark/12",
    border: "border-action dark:border-action-dark",
    left: "border-l-action dark:border-l-action-dark",
  },
};

export const MUTED_TEXT = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
