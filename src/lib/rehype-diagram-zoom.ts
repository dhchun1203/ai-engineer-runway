// 본문 SVG 그림(<svg data-diagram>) 바로 뒤에 "그림 크게 보기" 버튼을 빌드 때 넣는다.
//
// 휴대폰(375)에서 본문 그림은 화면 폭에 맞춰 통째로 줄어 글자가 7~8px이 된다. 버튼을
// 누르면 diagram-zoom.tsx가 그림을 원래 크기로 크게 보여 준다. 버튼은 CSS로 휴대폰
// 폭에서만 보인다(globals.css .diagram-zoom-btn).
//
// 브라우저에서 버튼을 끼워 넣지 않고 여기서 만드는 이유: 레슨 본문은 서버가 그린 HTML을
// React가 이어받는데(하이드레이션), 그 사이에 DOM을 바꾸면 "server rendered HTML didn't
// match the client" 오류가 난다(2026-12-08 실측). 빌드 때 넣으면 서버와 브라우저가 같은
// 버튼을 그린다. 누르는 동작은 diagram-zoom.tsx가 문서 전체에서 한 번에 받는다.

type Attr = { type: string; name?: string; value?: unknown };
type Node = {
  type: string;
  name?: string | null;
  tagName?: string;
  attributes?: Attr[];
  properties?: Record<string, unknown>;
  children?: Node[];
};

function isDiagram(node: Node): boolean {
  if (node.type === "mdxJsxFlowElement" && node.name === "svg") {
    return (node.attributes ?? []).some((a) => a.type === "mdxJsxAttribute" && a.name === "data-diagram");
  }
  if (node.type === "element" && node.tagName === "svg") {
    return node.properties?.dataDiagram !== undefined;
  }
  return false;
}

function el(tagName: string, properties: Record<string, unknown>, children: Node[] = []): Node {
  return { type: "element", tagName, properties, children };
}

// lucide Maximize2 아이콘과 글자.
function zoomButton(): Node {
  const icon = el(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      width: 16,
      height: 16,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      ariaHidden: "true",
    },
    ["M15 3h6v6", "m21 3-7 7", "m3 21 7-7", "M9 21H3v-6"].map((d) => el("path", { d })),
  );
  return el(
    "button",
    {
      type: "button",
      className: ["btn", "tap-feedback", "diagram-zoom-btn"],
      dataDiagramZoom: "",
      dataPrintHide: "",
    },
    [icon, el("span", {}, [{ type: "text", value: "그림 크게 보기" } as Node])],
  );
}

function walk(node: Node) {
  const kids = node.children;
  if (!kids) return;
  for (let i = 0; i < kids.length; i++) {
    const child = kids[i];
    if (isDiagram(child)) {
      kids.splice(i + 1, 0, zoomButton());
      i++;
      continue;
    }
    walk(child);
  }
}

export function rehypeDiagramZoom() {
  return (tree: Node) => walk(tree);
}
