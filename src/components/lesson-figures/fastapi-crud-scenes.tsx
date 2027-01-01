"use client";

// 40회차(FastAPI CRUD와 Pydantic) 2절의 장면 그림. 주장 하나: 요청의 JSON은 Pydantic 모델을 통과해야
// 함수에 닿고, 함수는 메모리의 딕셔너리 prod_items를 읽고 바꾼다.
// 창고(prod_items)는 모든 장면, 모든 단계에서 맨 위에 보인다. 장면끼리 내용이 이어진다
// (2에서 3번을 더하고, 3에서 1번 색을 바꾸고, 4에서 2번을 지우고, 5에서 처음으로 돌아온다).
// 파랑(accent)은 서버, 주황(action)은 요청을 보내는 쪽, 노랑(warn)은 지금 보고 있는 곳이다.
// 상태 코드, 응답 본문, 오류 문구, 터미널 출력은 브리프의 실측값 그대로다
// (맥, Python 3.14.10, FastAPI 0.170.4, Pydantic 2.14.4, psycopg 3.3.11, PostgreSQL 18).
// 긴 422 본문은 볼 곳만 옮기고 "본문에서 볼 곳만"이라고 적는다.
// 코드는 수업 파일의 줄 그대로다(주석만 뺐다). 줄을 쪼개지 않으려고 칸을 위아래로 쌓아 전체 폭을 쓴다.

import type { ReactNode } from "react";
import { ArrowRight, Check, Database, MemoryStick, Reply, Send, SquareTerminal, X } from "lucide-react";
import { CodeBlock, CodeLines, Json, MarkLines } from "@/components/lesson-figures/code-lines";
import { rich } from "@/components/lesson-figures/figures";
import { MARK_ON, Mark, Reveal, SceneStepper, inStepRange, useSceneStep } from "@/components/lesson-figures/scene-stepper";
import type { Scene } from "@/components/lesson-figures/scene-stepper";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";
const MONO = "font-mono";
// 작은 글 안의 코드 칩은 둘레 글자 크기에 맞춘다. 그대로 두면 코드만 커 보이고 줄 높이가 흔들린다.
const SMALL_CODE = "leading-5 [&_code]:align-baseline! [&_code]:leading-none! [&_code]:text-[0.95em]!";

const PILL = "inline-flex items-center gap-1 rounded-sm px-1.5 py-px text-[0.78rem] font-bold leading-snug";
const PILL_SERVER = `${PILL} bg-accent text-surface dark:bg-accent-dark dark:text-background-dark`;
const PILL_GRAY = `${PILL} bg-surface-2 text-foreground dark:bg-surface-2-dark dark:text-foreground-dark`;
const PILL_BAD = `${PILL} bg-destructive text-surface dark:bg-destructive-dark dark:text-background-dark`;

// ---------- 공통 조각 ----------

function Wait({ children }: { children: ReactNode }) {
  return <p className={`text-label ${MUTED}`}>{children}</p>;
}

const LANE_STYLE = {
  server: {
    box: "border-accent bg-accent/8 dark:border-accent-dark dark:bg-accent-dark/12",
    title: "text-accent dark:text-accent-dark",
  },
  client: {
    box: "border-action bg-action/8 dark:border-action-dark dark:bg-action-dark/12",
    title: "text-action dark:text-action-dark",
  },
  db: {
    box: "border-foreground/50 bg-surface-2/50 dark:border-foreground-dark/50 dark:bg-surface-2-dark/50",
    title: "",
  },
};

function Lane({ side, title, sub, children }: { side: keyof typeof LANE_STYLE; title: string; sub: string; children: ReactNode }) {
  const style = LANE_STYLE[side];
  return (
    <div className={`flex min-w-0 flex-col gap-2.5 border-2 p-2.5 ${style.box}`}>
      <p className={`flex flex-wrap items-baseline gap-x-2 text-label font-extrabold ${style.title}`}>
        {title}
        <span className={`text-[0.8rem] font-medium ${SMALL_CODE} ${MUTED}`}>{rich(sub)}</span>
      </p>
      {children}
    </div>
  );
}

function Box({ head, children }: { head?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 border border-line bg-surface px-2.5 py-2 text-label dark:border-line-dark dark:bg-surface-dark">
      {head ? <div className={`mb-1 flex flex-wrap items-center gap-1.5 text-[0.8rem] ${MUTED}`}>{head}</div> : null}
      {children}
    </div>
  );
}

function Stack({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-3">{children}</div>;
}

// ---------- 창고: 메모리의 딕셔너리 prod_items ----------

type Color = "red" | "green" | "blue";
type Product = { name: string | null; color: Color };
// items에 없는 번호는 빈칸으로 그린다. lit은 노랑으로 칠할 번호다.
type StoreFrame = { items: Record<number, Product>; lit?: number[]; note: string; off?: boolean };

const SWATCH: Record<Color, string> = { red: "#dc2626", green: "#16a34a", blue: "#2563eb" };

const A_RED: Product = { name: "Item A", color: "red" };
const A_BLUE: Product = { name: "Item A", color: "blue" };
const B_GREEN: Product = { name: "Item B", color: "green" };
const C_BLUE: Product = { name: "Item C", color: "blue" };

const START = { 1: A_RED, 2: B_GREEN };
const AFTER_POST = { 1: A_RED, 2: B_GREEN, 3: C_BLUE };
const AFTER_PATCH = { 1: A_BLUE, 2: B_GREEN, 3: C_BLUE };
const AFTER_DELETE = { 1: A_BLUE, 3: C_BLUE };

function ColorName({ color }: { color: Color }) {
  return (
    <span className="inline-flex items-center gap-1">
      <i
        className="inline-block h-3 w-3 shrink-0 rounded-full border border-foreground/40 dark:border-foreground-dark/60"
        style={{ backgroundColor: SWATCH[color] }}
        aria-hidden="true"
      />
      <span className={MONO}>{color}</span>
    </span>
  );
}

function Store({ frames }: { frames: StoreFrame[] }) {
  const step = useSceneStep();
  const frame = frames[step] ?? frames[0];
  return (
    <div className="min-w-0 border-2 border-accent bg-accent/8 p-2.5 dark:border-accent-dark dark:bg-accent-dark/12">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-label font-extrabold text-accent dark:text-accent-dark">
        <span className="inline-flex items-center gap-1.5">
          <MemoryStick className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className={MONO}>prod_items</span>
        </span>
        <span className={`text-[0.8rem] font-medium ${MUTED}`}>서버 메모리의 딕셔너리(dict)</span>
        <span className={`text-[0.8rem] font-medium ${MUTED}`}>번호가 키(Key), 상품이 값(Value)</span>
      </p>
      <ul className="mt-2 grid grid-cols-3 gap-2">
        {[1, 2, 3].map((id) => {
          const item = frame.items[id];
          const lit = frame.lit?.includes(id) ?? false;
          return (
            <li
              key={id}
              className={`flex min-h-[4.75rem] min-w-0 flex-col gap-0.5 px-2 py-1.5 text-label transition-[background-color,box-shadow] duration-350 motion-reduce:transition-none ${
                item
                  ? "border border-line bg-surface dark:border-line-dark dark:bg-surface-dark"
                  : "border border-dashed border-foreground/40 dark:border-foreground-dark/40"
              } ${lit ? MARK_ON : ""}`}
            >
              <span className={`${MONO} text-[0.8rem] font-bold ${item ? "" : MUTED}`}>{id}</span>
              {item ? (
                <>
                  <span className={`font-bold ${item.name === null ? "text-destructive dark:text-destructive-dark" : ""}`}>
                    {item.name ?? "None"}
                  </span>
                  <ColorName color={item.color} />
                </>
              ) : (
                <span className={`text-[0.8rem] ${MUTED}`}>없음</span>
              )}
            </li>
          );
        })}
      </ul>
      <p className={`mt-1.5 text-[0.8rem] font-semibold ${SMALL_CODE} ${frame.off ? "text-destructive dark:text-destructive-dark" : ""}`}>
        {rich(frame.note)}
      </p>
    </div>
  );
}

// ---------- 보내는 쪽: 요청과 응답 ----------

// 넓은 화면에서는 이름을 왼쪽에 두어 세로로 길어지지 않게 한다.
function RowBox({ icon, name, term, children }: { icon: ReactNode; name: string; term: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-x-3 gap-y-1 border border-line bg-surface px-2.5 py-2 text-label @xl:grid-cols-[9.5rem_minmax(0,1fr)] dark:border-line-dark dark:bg-surface-dark">
      <p className={`flex items-center gap-1.5 self-start text-[0.8rem] ${MUTED}`}>
        {icon}
        {name}({term})
      </p>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

type ReplyData = { status: string; bad?: boolean; part?: boolean; body: ReactNode };
type Exchange = { method: string; path: string; body?: string; reply?: ReplyData };

function ClientLane({ frames, markRequest, markReply }: { frames: Exchange[]; markRequest: string; markReply: string }) {
  const step = useSceneStep();
  const now = frames[step] ?? frames[0];
  return (
    <Lane side="client" title="보내는 쪽" sub="`/docs`의 Try it out">
      <RowBox icon={<Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />} name="보낸 요청" term="Request">
        <CodeLines>
          <Mark on={markRequest} tight>
            <span className="font-bold">{now.method}</span> {now.path}
          </Mark>
        </CodeLines>
        {now.body ? (
          <div className="mt-1.5 border-t border-line/60 pt-1.5 dark:border-line-dark/60">
            <p className={`text-[0.78rem] ${MUTED}`}>요청 본문(Request Body)</p>
            <Json on={markRequest} text={now.body} />
          </div>
        ) : null}
      </RowBox>
      <RowBox icon={<Reply className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />} name="받은 응답" term="Response">
        <div className="min-h-[4.5rem]">
          {now.reply ? (
            <>
              <p className="mb-1.5">
                <span className={`${MONO} ${now.reply.bad ? PILL_BAD : PILL_SERVER}`}>{now.reply.status}</span>
              </p>
              {now.reply.part ? <p className={`text-[0.78rem] ${MUTED}`}>본문에서 볼 곳만</p> : null}
              {typeof now.reply.body === "string" ? <Json on={markReply} text={now.reply.body} /> : now.reply.body}
            </>
          ) : (
            <Wait>서버의 답을 기다리는 중이에요.</Wait>
          )}
        </div>
      </RowBox>
    </Lane>
  );
}

// ---------- 서버: 검사(모델)와 함수 ----------

type CheckState = "ok" | "bad" | "wait";
type Field = { code: string; rule: string; value?: string; state: CheckState };

function StateIcon({ state }: { state: CheckState }) {
  if (state === "ok") return <Check className="h-4 w-4 shrink-0 text-accent dark:text-accent-dark" aria-label="통과" />;
  if (state === "bad") return <X className="h-4 w-4 shrink-0 text-destructive dark:text-destructive-dark" aria-label="걸림" />;
  return <i className="inline-block h-4 w-4 shrink-0" aria-hidden="true" />;
}

// 함수 앞의 문. 필드(Field)마다 받은 값과 통과 여부를 보여 준다.
function Gate({ title, fields, lit, verdict }: { title: ReactNode; fields: Field[]; lit: boolean; verdict: ReactNode }) {
  return (
    <Box head={title}>
      <ul className="flex flex-col">
        {fields.map((f) => (
          <li
            key={f.code}
            className="flex min-h-8 flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t border-line/60 py-1 first:border-t-0 @xl:grid @xl:grid-cols-[1rem_5.5rem_10.5rem_auto] @xl:justify-start dark:border-line-dark/60"
          >
            <StateIcon state={f.state} />
            <span className={`${MONO} text-[0.82rem] font-bold`}>{f.code}</span>
            <span className={`text-[0.78rem] ${MUTED}`}>{f.rule}</span>
            {f.value ? (
              <span
                className={`ml-auto rounded-sm px-1 font-mono @xl:ml-0 text-[0.82rem] transition-[background-color,box-shadow] duration-350 motion-reduce:transition-none ${
                  lit ? MARK_ON : ""
                }`}
              >
                {f.value}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      <p className="mt-1 min-h-6">{verdict}</p>
    </Box>
  );
}

function FnBox({ file = "routers/items.py", skipped, children }: { file?: string; skipped?: string; children: ReactNode }) {
  const step = useSceneStep();
  const off = skipped ? inStepRange(skipped, step) : false;
  return (
    <Box
      head={
        <>
          <span className={MONO}>{file}</span>
          {off ? <span className={PILL_BAD}>함수는 실행되지 않음</span> : null}
        </>
      }
    >
      <div className={`transition-opacity duration-350 motion-reduce:transition-none ${off ? "opacity-55" : ""}`}>
        <CodeBlock>{children}</CodeBlock>
      </div>
    </Box>
  );
}

const PASS = <span className={PILL_SERVER}>통과, 함수로 넘어감</span>;
const BLOCK = <span className={PILL_BAD}>여기서 막힘</span>;

// ---------- 장면 1. 목록과 필터 GET ----------

const LIST_ALL = '[{"id":1,"name":"Item A","color":"red"},\n {"id":2,"name":"Item B","color":"green"}]';

function SceneList() {
  const step = useSceneStep();
  const value = ["None", "None", '"red"', '"blue"', '"pink"'][step] ?? "None";
  const bad = step === 4;
  return (
    <Stack>
      <Store
        frames={[
          { items: START, note: "서버를 켤 때 `models/item.py`가 만들어 둔 상품 2개예요." },
          { items: START, lit: [1, 2], note: "색 조건이 없어서 둘 다 골라요." },
          { items: START, lit: [1], note: "`red`인 1번만 골라요." },
          { items: START, note: "`blue`인 상품이 없어서 고른 것이 없어요." },
          { items: START, note: "함수가 돌지 않아서 창고를 읽지도 않아요." },
        ]}
      />
        <ClientLane
          markRequest="0,2-4"
          markReply="1-4"
          frames={[
            { method: "GET", path: "/items" },
            { method: "GET", path: "/items", reply: { status: "200 OK", body: LIST_ALL } },
            {
              method: "GET",
              path: "/items?color=red",
              reply: { status: "200 OK", body: '[{"id":1,"name":"Item A","color":"red"}]' },
            },
            { method: "GET", path: "/items?color=blue", reply: { status: "200 OK", body: "[]" } },
            {
              method: "GET",
              path: "/items?color=pink",
              reply: {
                status: "422 Unprocessable Content",
                bad: true,
                part: true,
                body: "\"msg\":\"Input should be 'red', 'green' or 'blue'\"",
              },
            },
          ]}
        />
        <Lane side="server" title="서버" sub="검사하고, 함수를 돌리는 곳">
          <Gate
            title="쿼리 매개변수(Query Parameter) 검사"
            lit={step >= 1}
            fields={[
              {
                code: "color",
                rule: "red, green, blue 또는 없음",
                value: step >= 1 ? value : undefined,
                state: step === 0 ? "wait" : bad ? "bad" : "ok",
              },
            ]}
            verdict={step === 0 ? null : bad ? BLOCK : PASS}
          />
          <FnBox skipped="4">
            {'@router.get("", summary="상품 목록 조회")\ndef read_items(color: ItemColor | None=None) -> list[Item]:\n    items = list(prod_items.values())\n\n    '}
            <MarkLines on="1" text={"if color is None:\n        return items"} />
            {"\n\n    "}
            <Mark on="2-3" tight>return [item for item in items if item.color == color]</Mark>
          </FnBox>
        </Lane>
    </Stack>
  );
}

// ---------- 장면 2. 등록 POST ----------

const NEW_BODY = '{"id":3,"name":"Item C","color":"blue"}';

function SceneCreate() {
  const step = useSceneStep();
  const missing = step === 4;
  const seen = step >= 1;
  return (
    <Stack>
      <Store
        frames={[
          { items: START, note: "아직 상품 2개예요." },
          { items: START, note: "검사하는 동안에는 창고가 그대로예요." },
          { items: AFTER_POST, lit: [3], note: "3번이 새로 들어왔어요." },
          { items: AFTER_POST, lit: [3], note: "3번이 이미 있어서 바꾸지 않아요." },
          { items: AFTER_POST, note: "함수가 돌지 않아서 그대로예요." },
        ]}
      />
        <ClientLane
          markRequest="0,3-4"
          markReply="2-4"
          frames={[
            { method: "POST", path: "/items", body: NEW_BODY },
            { method: "POST", path: "/items", body: NEW_BODY },
            { method: "POST", path: "/items", body: NEW_BODY, reply: { status: "201 Created", body: NEW_BODY } },
            {
              method: "POST",
              path: "/items",
              body: NEW_BODY,
              reply: { status: "400", bad: true, body: '{"detail":"이미 등록된 상품입니다."}' },
            },
            {
              method: "POST",
              path: "/items",
              body: '{"id":4}',
              reply: {
                status: "422 Unprocessable Content",
                bad: true,
                part: true,
                body: '"loc":["body","name"]\n"msg":"Field required"',
              },
            },
          ]}
        />
        <Lane side="server" title="서버" sub="검사하고, 함수를 돌리는 곳">
          <Gate
            title={
              <>
                <span>Pydantic 모델(Model)</span>
                <span className={`${MONO} font-bold`}>Item</span>
              </>
            }
            lit={step === 1 || missing}
            fields={[
              { code: "id: int", rule: "필수", value: seen ? (missing ? "4" : "3") : undefined, state: seen ? "ok" : "wait" },
              {
                code: "name: str",
                rule: "필수",
                value: seen ? (missing ? "안 옴" : '"Item C"') : undefined,
                state: seen ? (missing ? "bad" : "ok") : "wait",
              },
              {
                code: "color",
                rule: "셋 중 하나, 없어도 됨",
                value: seen ? (missing ? "안 옴" : '"blue"') : undefined,
                state: seen ? "ok" : "wait",
              },
            ]}
            verdict={!seen ? null : missing ? BLOCK : PASS}
          />
          <FnBox skipped="4">
            {'@router.post("", summary="상품 등록", status_code=201)\ndef create_item(item: Item) -> Item:\n    '}
            <MarkLines
              on="3"
              text={'if item.id in prod_items:\n        raise HTTPException(status_code=400, detail="이미 등록된 상품입니다.")'}
            />
            {"\n\n    "}
            <MarkLines on="2" text={"prod_items[item.id] = item\n    return item"} />
          </FnBox>
        </Lane>
    </Stack>
  );
}

// ---------- 장면 3. 일부만 수정 PATCH ----------

const PATCH_BODY = '{"color":"blue"}';

function Chip({ name, children, tone }: { name: string; children: ReactNode; tone?: "bad" | "off" }) {
  return (
    <span
      className={`inline-flex flex-wrap items-center gap-x-1 rounded-sm border px-1.5 py-0.5 font-mono text-[0.82rem] ${
        tone === "bad"
          ? "border-destructive text-destructive dark:border-destructive-dark dark:text-destructive-dark"
          : tone === "off"
            ? `border-dashed border-foreground/40 dark:border-foreground-dark/40 ${MUTED}`
            : "border-line dark:border-line-dark"
      }`}
    >
      <span className="font-bold">{name}:</span>
      {children}
    </span>
  );
}

function PatchStage({ n, code, what, from, children }: { n: number; code: ReactNode; what: string; from: number; children: ReactNode }) {
  const step = useSceneStep();
  const lit = step === from;
  return (
    <li className="border-t border-line/60 py-2 first:border-t-0 first:pt-0 last:pb-0 dark:border-line-dark/60">
      <p className={`flex items-center gap-1.5 text-[0.8rem] ${MUTED}`}>
        <span className={`${MONO} ${PILL_GRAY}`}>{n}</span>
        {what}
      </p>
      <p className="mt-1">
        <span className={`rounded-sm px-0.5 font-mono text-[0.82rem] font-bold [overflow-wrap:anywhere] box-decoration-clone ${lit ? MARK_ON : ""}`}>{code}</span>
      </p>
      <Reveal show={`${from}-`} className="mt-1.5 flex flex-wrap gap-1.5">
        {children}
      </Reveal>
    </li>
  );
}

function ScenePatch() {
  const step = useSceneStep();
  const wrong = step === 4;
  return (
    <Stack>
      <Store
        frames={[
          { items: AFTER_POST, note: "앞 장면에서 3번까지 등록한 상태예요." },
          { items: AFTER_POST, note: "아직 그대로예요." },
          { items: AFTER_POST, note: "아직 그대로예요." },
          { items: AFTER_PATCH, lit: [1], note: "1번의 색만 `blue`로 바뀌고 이름은 남았어요." },
          {
            items: { ...AFTER_PATCH, 1: { name: null, color: "blue" } },
            lit: [1],
            off: true,
            note: "`exclude_unset=True`를 뺐다면: 1번의 이름이 지워져요.",
          },
        ]}
      />
        <ClientLane
          markRequest="0"
          markReply="3-4"
          frames={[
            { method: "PATCH", path: "/items/1", body: PATCH_BODY },
            { method: "PATCH", path: "/items/1", body: PATCH_BODY },
            { method: "PATCH", path: "/items/1", body: PATCH_BODY },
            {
              method: "PATCH",
              path: "/items/1",
              body: PATCH_BODY,
              reply: { status: "200 OK", body: '{"id":1,"name":"Item A","color":"blue"}' },
            },
            {
              method: "PATCH",
              path: "/items/1",
              body: PATCH_BODY,
              reply: {
                status: "200 OK",
                body: (
                  <CodeLines>
                    {'{"id":1,'}
                    <Mark on="4" tight>{'"name":null'}</Mark>
                    {',"color":"blue"}'}
                  </CodeLines>
                ),
              },
            },
          ]}
        />
        <Lane side="server" title="서버" sub="`update_item`이 도는 곳">
          <Box>
            <ol className="flex flex-col">
              <PatchStage n={1} from={1} code="item: ItemUpdate" what="받기: 모든 필드가 없어도 되는 수정용 모델">
                <Chip name="name" tone="off">None (안 보냄)</Chip>
                <Chip name="color">blue</Chip>
              </PatchStage>
              <PatchStage
                n={2}
                from={2}
                code={
                  <>
                    update_data = <wbr />
                    item.model_dump(
                    <wbr />
                    <span className={wrong ? "text-destructive line-through dark:text-destructive-dark" : ""}>exclude_unset=True</span>)
                  </>
                }
                what="고르기: 딕셔너리로 바꾸며 보낸 필드만 남김"
              >
                {wrong ? <Chip name="name" tone="bad">None</Chip> : null}
                <Chip name="color">blue</Chip>
              </PatchStage>
              <PatchStage n={3} from={3} code={
                  <>
                    item_data = <wbr />
                    prod_items[item_id]
                    <wbr />
                    .model_copy(update=update_data)
                  </>
                } what="덮어쓰기: 원래 상품을 복제하며 남은 필드만 바꿈">
                <Chip name="id">1</Chip>
                {wrong ? <Chip name="name" tone="bad">None</Chip> : <Chip name="name">Item A</Chip>}
                <Chip name="color">blue</Chip>
              </PatchStage>
            </ol>
          </Box>
        </Lane>
    </Stack>
  );
}

// ---------- 장면 4. 삭제 DELETE ----------

function SceneDelete() {
  const step = useSceneStep();
  const missing = step === 4;
  const noBody = <Wait>응답 본문이 없어요.</Wait>;
  return (
    <Stack>
      <Store
        frames={[
          { items: AFTER_PATCH, note: "지금은 상품 3개예요." },
          { items: AFTER_PATCH, lit: [2], note: "2번이 있어요." },
          { items: AFTER_DELETE, lit: [2], note: "2번이 키와 값 모두 사라졌어요." },
          { items: AFTER_DELETE, note: "1번과 3번만 남았어요." },
          { items: AFTER_DELETE, lit: [2], note: "2번이 없어요." },
        ]}
      />
        <ClientLane
          markRequest="0,4"
          markReply="4"
          frames={[
            { method: "DELETE", path: "/items/2" },
            { method: "DELETE", path: "/items/2" },
            { method: "DELETE", path: "/items/2" },
            { method: "DELETE", path: "/items/2", reply: { status: "204 No Content", body: noBody } },
            {
              method: "DELETE",
              path: "/items/2",
              reply: { status: "404", bad: true, body: '{"detail":"없는 아이템입니다."}' },
            },
          ]}
        />
        <Lane side="server" title="서버" sub="`delete_item`이 도는 곳">
          <Box head="지우기 전에 확인: 이 번호가 창고에 있나">
            <p className="flex min-h-8 flex-wrap items-center gap-1.5">
              <span className={`${MONO} text-[0.82rem] font-bold`}>2 in prod_items</span>
              <ArrowRight className={`h-3.5 w-3.5 shrink-0 ${MUTED}`} aria-hidden="true" />
              {step === 0 ? <span className={MUTED}>아직 확인 전</span> : null}
              {step >= 1 && step <= 3 ? <span className={PILL_SERVER}>있음</span> : null}
              {missing ? <span className={PILL_BAD}>없음</span> : null}
            </p>
          </Box>
          <FnBox>
            {'@router.delete("/{item_id}", summary="상품 삭제", '}
            <Mark on="3" tight>status_code=204</Mark>
            {")\ndef delete_item(item_id: int) -> None:\n    "}
            <Mark on="1,4" tight>if item_id not in prod_items:</Mark>
            {"\n        "}
            <Mark on="4" tight>{'raise HTTPException(status_code=404, detail="없는 아이템입니다.")'}</Mark>
            {"\n\n    "}
            <Mark on="2" tight>del prod_items[item_id]</Mark>
          </FnBox>
        </Lane>
    </Stack>
  );
}

// ---------- 장면 5. 서버를 다시 켜면 ----------

function Terminal({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0 border border-foreground/40 bg-surface-2 px-2.5 py-2 dark:border-foreground-dark/40 dark:bg-surface-2-dark">
      <p className={`mb-1 flex items-center gap-1.5 text-[0.8rem] font-bold ${MUTED}`}>
        <SquareTerminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        터미널
      </p>
      <CodeBlock>{children}</CodeBlock>
    </div>
  );
}

// 파일에서 데이터가 있는 곳으로 가는 길. 점선은 아직 이어지지 않은 길이다.
function Path({ from, to, note, dashed, on }: { from: string; to: string; note: string; dashed?: boolean; on?: string }) {
  const step = useSceneStep();
  const lit = on ? inStepRange(on, step) : false;
  return (
    <li className="border-t border-line/60 py-1.5 first:border-t-0 first:pt-0 last:pb-0 dark:border-line-dark/60">
      <div className={`flex items-center gap-1.5 rounded-sm px-1 py-0.5 ${lit ? MARK_ON : ""}`}>
        <span className={`${MONO} text-[0.82rem] font-bold`}>{from}</span>
        <span className="flex min-w-6 flex-1 items-center" aria-hidden="true">
          <i className={`block flex-1 border-t-2 border-current ${dashed ? "border-dashed opacity-60" : ""}`} />
          {dashed ? (
            <X className="h-4 w-4 shrink-0 text-destructive dark:text-destructive-dark" />
          ) : (
            <ArrowRight className="-ml-1.5 h-4 w-4 shrink-0" />
          )}
        </span>
        <span className={`${MONO} text-[0.82rem] font-bold`}>{to}</span>
      </div>
      <p className={`mt-0.5 px-1 text-[0.8rem] ${SMALL_CODE} ${MUTED}`}>{rich(note)}</p>
    </li>
  );
}

// 레슨 6절 db/init.sql이 넣는 상품.
const DB_ROWS = [
  { id: 1, name: "기계식 키보드", price: 89000 },
  { id: 2, name: "무선 마우스", price: 39000 },
  { id: 3, name: "USB 허브", price: 29000 },
];

function SceneRestart() {
  const step = useSceneStep();
  return (
    <Stack>
      <Store
        frames={[
          { items: AFTER_DELETE, lit: [1, 2, 3], note: "등록, 수정, 삭제를 거친 지금 모습이에요." },
          { items: {}, off: true, note: "서버가 꺼지면 메모리도 함께 비워져요." },
          { items: START, lit: [1, 2, 3], note: "처음 상품 2개로 돌아왔어요. 바꾼 것은 모두 사라졌어요." },
          { items: START, note: "라우터는 지금도 이 메모리를 읽고 써요." },
          { items: START, note: "라우터는 지금도 이 메모리를 읽고 써요." },
        ]}
      />
        <Lane side="server" title="서버" sub="파이썬 코드가 도는 곳">
          <Terminal>
            {step === 1 ? (
              <Mark on="1" tight>서버를 끈 상태</Mark>
            ) : step <= 3 ? (
              <Mark on="2" tight>uv run fastapi dev</Mark>
            ) : (
              <>
                <Mark on="4" tight>uv run python -m db.test_db</Mark>
                {"\n[{'id': 1, 'name': '기계식 키보드', 'price': 89000, 'stock': 10},\n {'id': 2, 'name': '무선 마우스', 'price': 39000, 'stock': 20},\n {'id': 3, 'name': 'USB 허브', 'price': 29000, 'stock': 15}]"}
              </>
            )}
          </Terminal>
          {step <= 2 ? (
            <Box head={<span className={MONO}>models/item.py</span>}>
              <CodeBlock>
                <MarkLines
                  on="2"
                  text={
                    'initial_items = [\n    Item(id=1, name="Item A", color=ItemColor.red),\n    Item(id=2, name="Item B", color=ItemColor.green),\n]\n\nprod_items : dict[int, Item] = { item.id: item for item in initial_items}'
                  }
                />
              </CodeBlock>
            </Box>
          ) : (
            <Box head={<span className={MONO}>db/database.py</span>}>
              <CodeBlock>
                {'DATABASE_URL = os.environ["DATABASE_URL"]\n\n'}
                <MarkLines
                  on="3"
                  text={
                    "def get_connection():\n    return psycopg.connect(\n        DATABASE_URL,\n        row_factory=dict_row,\n        connect_timeout=5,\n    )"
                  }
                />
              </CodeBlock>
              <p className={`mt-1 text-[0.8rem] ${SMALL_CODE} ${MUTED}`}>{rich("접속 주소는 `.env` 파일에서 읽어요.")}</p>
            </Box>
          )}
        </Lane>
        <Lane side="db" title="PostgreSQL" sub="서버와 따로 도는 데이터베이스(Database)">
          {step <= 2 ? (
            <Box>
              <Wait>아직 쓰지 않아요.</Wait>
            </Box>
          ) : (
            <div className={`grid min-w-0 grid-cols-1 gap-2.5 ${step === 4 ? "@xl:grid-cols-2" : ""}`}>
              <Box
                head={
                  <>
                    <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      테이블(Table) <span className={`${MONO} font-bold`}>backend.items</span>
                    </span>
                  </>
                }
              >
                {step === 3 ? (
                  <Wait>서버를 꺼도 여기 저장한 것은 남아요.</Wait>
                ) : (
                  <ul className="flex flex-col">
                    {DB_ROWS.map(({ id, name, price }) => (
                      <li
                        key={id}
                        className="flex min-h-7 flex-wrap items-center gap-x-3 border-t border-line/60 first:border-t-0 dark:border-line-dark/60"
                      >
                        <span className={`${MONO} font-bold`}>{id}</span>
                        <span>{name}</span>
                        <span className={MONO}>{price}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Box>
              {step === 4 ? (
                <Box head="지금 이어진 길">
                  <ul className="flex flex-col">
                    <Path from="db/test_db.py" to="DB" note="`get_connection()`으로 접속해서 읽음" on="4" />
                    <Path from="routers/items.py" to="DB" note="아직 이어지지 않음" dashed />
                    <Path from="routers/items.py" to="prod_items" note="지금 API가 쓰는 곳은 메모리" />
                  </ul>
                </Box>
              ) : null}
            </div>
          )}
        </Lane>
    </Stack>
  );
}

// ---------- 장면 목록과 설명 글 ----------

const SCENES: Scene[] = [
  {
    title: "목록과 필터 GET",
    captions: [
      "`GET /items`를 보내요. 상품은 서버 메모리의 딕셔너리 `prod_items`에 들어 있어요.",
      "`color`를 안 보냈으니 기본값 `None`이에요. `read_items`가 상품을 전부 돌려주고, 상태 코드(Status Code)는 `200`이에요.",
      "`?color=red`를 붙이면 색이 `red`인 상품만 골라서 돌려줘요. 창고의 내용은 바뀌지 않아요.",
      "`blue`는 쓸 수 있는 색이지만 그런 상품이 없어요. 오류가 아니라 빈 목록 `[]`이 `200`으로 와요.",
      "`pink`는 **열거형(Enum)** `ItemColor`에 없는 값이에요. 함수에 닿기 전에 막혀서 `422`가 와요.",
    ],
    render: () => <SceneList />,
  },
  {
    title: "등록 POST",
    captions: [
      "새 상품을 JSON으로 적어 `POST /items`로 보내요. 이렇게 요청에 실어 보내는 내용이 **요청 본문(Request Body)**이에요.",
      "함수보다 먼저 **Pydantic 모델(Model)** `Item`이 필드(Field)를 하나씩 검사해요. 셋 다 맞아서 통과예요.",
      "검사를 마친 `item`이 함수에 들어와요. `prod_items[item.id] = item`으로 3번에 넣고, `201 Created`와 등록한 상품을 돌려줘요.",
      "똑같은 요청을 한 번 더 보내요. 모양은 맞아서 검사는 통과하지만, 함수가 3번이 이미 있는 것을 보고 `400`을 돌려줘요.",
      "이번에는 `name`을 빼고 보내요. 필수 필드가 없어서 모델에서 막히고 `422`가 와요. `loc`은 본문(`body`)의 `name`이 문제라고 알려 줘요.",
    ],
    render: () => <SceneCreate />,
  },
  {
    title: "일부만 수정 PATCH",
    captions: [
      "1번의 색만 바꾸고 싶어요. `PATCH /items/1`에 바꿀 필드 `color`만 담아 보내요.",
      "수정용 모델 `ItemUpdate`가 받아요. 안 보낸 `name`은 기본값 `None`으로 채워져요. 이 `None`을 그대로 쓰면 곤란해요.",
      "`model_dump(exclude_unset=True)`는 모델을 딕셔너리로 바꾸면서 **실제로 보낸 필드만** 남겨요. `color`만 남았어요.",
      "`model_copy(update=...)`가 원래 상품을 복제하면서 `color`만 덮어써요. 그걸 1번에 다시 저장하고 `200`으로 돌려줘요.",
      "비교해 봐요. `exclude_unset=True`를 빼면 안 보낸 `name`의 `None`까지 덮어써요. 색만 바꾸려다 이름이 지워져요.",
    ],
    render: () => <ScenePatch />,
  },
  {
    title: "삭제 DELETE",
    captions: [
      "`DELETE /items/2`를 보내요. 지울 번호는 주소에 있어서 요청 본문은 없어요.",
      "함수는 먼저 2번이 `prod_items`에 있는지 확인해요. 있으니 다음 줄로 넘어가요.",
      "`del prod_items[2]`가 돌면서 2번이 창고에서 사라져요.",
      "`204 No Content`가 와요. 성공했지만 돌려줄 내용이 없다는 뜻이라 응답 본문이 비어 있어요.",
      "한 번 더 보내면 2번이 없어요. `HTTPException`이 `404`와 `없는 아이템입니다.`를 돌려줘요.",
    ],
    render: () => <SceneDelete />,
  },
  {
    title: "서버를 다시 켜면",
    captions: [
      "앞 장면들을 거친 `prod_items`예요. 1번은 `blue`가 됐고, 2번은 지워졌고, 3번이 새로 생겼어요.",
      "서버를 꺼요. `prod_items`는 서버 프로그램의 메모리에만 있어서 같이 사라져요.",
      "다시 켜면 `models/item.py`가 처음부터 돌면서 `prod_items`를 새로 만들어요. 그래서 처음의 2개로 돌아와요.",
      "바꾼 내용을 남기려면 서버 밖에 저장해야 해요. 그래서 PostgreSQL이 필요해요. `get_connection()`이 `.env`의 `DATABASE_URL`로 접속해요.",
      "`db.test_db`를 돌리면 테이블의 상품 3개가 찍혀요. 오늘은 연결 확인까지예요. 라우터는 아직 DB가 아니라 `prod_items`를 써요.",
    ],
    render: () => <SceneRestart />,
  },
];

export function FastapiCrudScenes() {
  return (
    <div className="my-6">
      <div className={`not-prose mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.8rem] ${MUTED}`}>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-3 w-3 bg-accent dark:bg-accent-dark" aria-hidden="true" />
          파랑은 서버(FastAPI)에서 일어나는 일
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-3 w-3 bg-action dark:bg-action-dark" aria-hidden="true" />
          주황은 요청을 보내는 쪽
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-3 w-3 bg-warn dark:bg-warn-dark" aria-hidden="true" />
          노랑은 지금 보고 있는 곳
        </span>
      </div>
      <SceneStepper scenes={SCENES} label="40회차 장면 고르기" />
    </div>
  );
}
