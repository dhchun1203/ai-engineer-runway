"use client";

// 알고잇 DB 구조(ERD). 표를 누르면 그 표의 칸과, 이어진 표가 함께 표시된다. 칸은 db/schema.sql 기준이다.

import { useState } from "react";

const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

type Column = { name: string; key?: "PK" | "FK" | "PK, FK"; desc: string };
type Table = { name: string; label: string; columns: Column[] };

const GROUPS: { title: string; tables: Table[] }[] = [
  {
    title: "메뉴",
    tables: [
      { name: "menus", label: "메뉴 30개", columns: [
        { name: "id", key: "PK", desc: "메뉴 번호" },
        { name: "brand, category, name", desc: "브랜드, 분류, 이름" },
        { name: "price", desc: "가격" },
        { name: "calories 외 6칸", desc: "열량과 영양" },
        { name: "sold_out", desc: "품절 여부" },
      ] },
      { name: "options", label: "옵션과 영양 변화", columns: [
        { name: "name", key: "PK", desc: "옵션 이름" },
        { name: "price", desc: "더할 가격" },
        { name: "calories 외 6칸", desc: "더하거나 뺄 영양" },
      ] },
      { name: "menu_options", label: "메뉴마다 고를 수 있는 옵션", columns: [
        { name: "menu_id", key: "PK, FK", desc: "어느 메뉴인지" },
        { name: "option_name", key: "PK, FK", desc: "어느 옵션인지" },
        { name: "sort_order", desc: "보여 줄 순서" },
      ] },
      { name: "badge_rules", label: "배지 기준 한 줄", columns: [
        { name: "id", key: "PK", desc: "항상 1" },
        { name: "low_sugar_max", desc: "저당 기준" },
        { name: "high_protein_min", desc: "고단백 기준" },
        { name: "low_calorie_max", desc: "저칼로리 기준" },
      ] },
    ],
  },
  {
    title: "회원",
    tables: [
      { name: "users", label: "회원", columns: [
        { name: "user_id", key: "PK", desc: "회원 번호" },
        { name: "email", desc: "로그인할 때 쓰는 이메일" },
        { name: "role", desc: "손님인지 관리자인지" },
      ] },
      { name: "sessions", label: "로그인 상태", columns: [
        { name: "session_id", key: "PK", desc: "쿠키에 담기는 값" },
        { name: "user_id", key: "FK", desc: "누구의 로그인인지" },
        { name: "expires_at", desc: "끝나는 시각" },
      ] },
    ],
  },
  {
    title: "주문",
    tables: [
      { name: "orders", label: "주문 한 건", columns: [
        { name: "order_id", key: "PK", desc: "주문 번호" },
        { name: "user_id", key: "FK", desc: "누가 주문했는지" },
        { name: "total_price", desc: "서버가 계산한 금액" },
      ] },
      { name: "order_items", label: "주문한 메뉴", columns: [
        { name: "order_item_id", key: "PK", desc: "주문 메뉴 번호" },
        { name: "order_id", key: "FK", desc: "어느 주문인지" },
        { name: "order_menu_id", key: "FK", desc: "어느 메뉴인지" },
        { name: "order_menu_name, order_price", desc: "주문한 순간의 이름과 가격" },
        { name: "order_qty", desc: "수량" },
      ] },
      { name: "order_item_options", label: "주문한 메뉴의 옵션", columns: [
        { name: "order_item_option_id", key: "PK", desc: "주문 옵션 번호" },
        { name: "order_item_id", key: "FK", desc: "어느 주문 메뉴인지" },
        { name: "order_option_name", key: "FK", desc: "어느 옵션인지" },
        { name: "order_option_price", desc: "주문한 순간의 옵션 가격" },
      ] },
    ],
  },
];

// [1쪽, N쪽]: 앞의 표 한 줄에 뒤의 표 여러 줄이 이어진다.
const LINKS: [string, string][] = [
  ["menus", "menu_options"],
  ["options", "menu_options"],
  ["users", "sessions"],
  ["users", "orders"],
  ["orders", "order_items"],
  ["menus", "order_items"],
  ["order_items", "order_item_options"],
  ["options", "order_item_options"],
];

const ALL = GROUPS.flatMap((g) => g.tables);

export function AlgoitErd() {
  const [name, setName] = useState("order_items");
  const table = ALL.find((t) => t.name === name) ?? ALL[0];
  const links = LINKS.filter((l) => l.includes(name));
  const near = new Set(links.flat());

  return (
    <div data-figure className="not-prose panel @container my-6 flex min-w-0 flex-col gap-5 p-4 sm:p-5">
      <p className="text-subhead font-bold">표를 눌러 이어진 표를 찾아봐요</p>
      <div className="grid grid-cols-1 gap-4 @xl:grid-cols-3">
        {GROUPS.map((g) => (
          <div key={g.title} className="flex min-w-0 flex-col gap-2">
            <p className={`text-label font-bold ${MUTED}`}>{g.title}</p>
            {g.tables.map((t) => {
              const on = t.name === name;
              const linked = !on && near.has(t.name);
              return (
                <button
                  key={t.name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setName(t.name)}
                  className={`tap-feedback min-h-11 min-w-0 cursor-pointer border-2 px-3 py-2 text-left ${
                    on
                      ? "border-accent bg-accent/8 dark:border-accent-dark dark:bg-accent-dark/12"
                      : linked
                        ? "border-action bg-action/8 dark:border-action-dark dark:bg-action-dark/12"
                        : "border-line dark:border-line-dark"
                  }`}
                >
                  <span className="block font-mono text-label font-bold [overflow-wrap:anywhere]">{t.name}</span>
                  <span className={`block text-label break-keep ${MUTED}`}>{t.label}{linked ? ", 이어짐" : ""}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-4 dark:border-line-dark" aria-live="polite">
        <p className="font-mono text-body font-bold text-accent dark:text-accent-dark">{table.name}</p>
        <dl className="flex flex-col text-label">
          {table.columns.map((c) => (
            <div key={c.name} className="grid grid-cols-1 gap-x-4 border-t border-line py-1.5 first:border-t-0 @md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] dark:border-line-dark">
              <dt className="min-w-0 font-mono font-semibold [overflow-wrap:anywhere]">
                {c.name}
                {c.key ? <span className="ml-2 font-sans font-bold text-action dark:text-action-dark">{c.key}</span> : null}
              </dt>
              <dd className={`break-keep ${MUTED}`}>{c.desc}</dd>
            </div>
          ))}
        </dl>
        {links.length > 0 ? (
          <ul className="flex flex-col gap-1 text-label">
            {links.map(([one, many]) => (
              <li key={one + many} className="break-keep">
                <span className="font-mono font-semibold">{one}</span> 한 줄에 <span className="font-mono font-semibold">{many}</span> 여러 줄 (1:N)
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-label break-keep">다른 표와 이어지지 않아요. 모든 메뉴를 판정할 때 이 한 줄을 읽어요.</p>
        )}
        <p className={`text-label break-keep ${MUTED}`}>PK는 기본 키(Primary Key), FK는 외래 키(Foreign Key)예요.</p>
      </div>
    </div>
  );
}
