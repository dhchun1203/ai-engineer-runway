"use client";

// 알고잇 체험판: 옵션을 고르면 가격과 영양, 배지가 다시 계산되고, 배지 기준을 바꾸면 세 메뉴가 함께 바뀐다.
// 숫자는 실제 서비스 데이터 그대로고, 계산과 판정은 서비스의 calcUnit, getBadges와 같은 규칙이다.

import { useState } from "react";
import { Check, Minus, Plus, RotateCcw, X } from "lucide-react";

type Nutrition = { price: number; calories: number; sugar: number; protein: number };
type Option = { name: string } & Nutrition;
type Menu = { id: string; name: string; options: Option[] } & Nutrition;
type Rules = { sugarMax: number; proteinMin: number; calorieMax: number };

const SHOT: Option = { name: "샷 추가", price: 500, calories: 10, sugar: 0, protein: 0.5 };
const SYRUP: Option = { name: "바닐라 시럽 추가", price: 500, calories: 40, sugar: 10, protein: 0 };

const MENUS: Menu[] = [
  { id: "latte", name: "아이스 카페라떼", price: 2900, calories: 155.52, sugar: 10, protein: 7.1, options: [SHOT, SYRUP] },
  { id: "half", name: "하프 카페인 콜드브루 라떼", price: 5900, calories: 95, sugar: 5, protein: 4, options: [SHOT, SYRUP] },
  {
    id: "burger",
    name: "상하이버거",
    price: 5500,
    calories: 528,
    sugar: 9,
    protein: 22,
    options: [
      { name: "치즈 추가", price: 700, calories: 50, sugar: 0, protein: 3 },
      { name: "베이컨 추가", price: 1000, calories: 70, sugar: 0, protein: 5 },
    ],
  },
];

const START_RULES: Rules = { sugarMax: 10, proteinMin: 15, calorieMax: 100 };
const START_PICKED: Record<string, string[]> = { latte: [], half: [], burger: [] };
const MUTED = "text-badge-neutral-text dark:text-badge-neutral-text-dark";

const fmt = (n: number) => n.toLocaleString("ko-KR", { maximumFractionDigits: 1 });

function calcUnit(menu: Menu, names: string[]): Nutrition {
  return menu.options
    .filter((o) => names.includes(o.name))
    .reduce<Nutrition>(
      (sum, o) => ({
        price: sum.price + o.price,
        calories: sum.calories + o.calories,
        sugar: sum.sugar + o.sugar,
        protein: sum.protein + o.protein,
      }),
      { price: menu.price, calories: menu.calories, sugar: menu.sugar, protein: menu.protein },
    );
}

function judge(unit: Nutrition, rules: Rules) {
  return [
    { name: "저당", on: unit.sugar <= rules.sugarMax, why: `당류 ${fmt(unit.sugar)}g, 기준 ${rules.sugarMax}g 이하` },
    { name: "고단백", on: unit.protein >= rules.proteinMin, why: `단백질 ${fmt(unit.protein)}g, 기준 ${rules.proteinMin}g 이상` },
    { name: "저칼로리", on: unit.calories <= rules.calorieMax, why: `열량 ${fmt(unit.calories)}kcal, 기준 ${rules.calorieMax}kcal 이하` },
  ];
}

function Stepper({ label, value, unit, step, onChange }: { label: string; value: number; unit: string; step: number; onChange: (v: number) => void }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 border border-line px-3 py-1.5 @2xl:flex-col @2xl:items-start @2xl:py-2.5 dark:border-line-dark">
      <span className="text-label font-bold">{label}</span>
      <div className="flex shrink-0 items-center gap-1 @2xl:w-full @2xl:justify-between">
        <button type="button" className="btn tap-feedback min-h-11 min-w-11 justify-center px-0" aria-label={`${label} 기준 낮추기`} disabled={value <= step} onClick={() => onChange(value - step)}>
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <span className="w-20 text-center text-label font-bold tabular-nums">{value}{unit}</span>
        <button type="button" className="btn tap-feedback min-h-11 min-w-11 justify-center px-0" aria-label={`${label} 기준 높이기`} onClick={() => onChange(value + step)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function AlgoitBadgeLab() {
  const [menuId, setMenuId] = useState("latte");
  const [picked, setPicked] = useState(START_PICKED);
  const [rules, setRules] = useState(START_RULES);

  const menu = MENUS.find((m) => m.id === menuId) ?? MENUS[0];
  const names = picked[menu.id];
  const unit = calcUnit(menu, names);
  const badges = judge(unit, rules);
  const rows: { label: string; base: number; now: number; unit: string }[] = [
    { label: "가격", base: menu.price, now: unit.price, unit: "원" },
    { label: "열량", base: menu.calories, now: unit.calories, unit: "kcal" },
    { label: "당류", base: menu.sugar, now: unit.sugar, unit: "g" },
    { label: "단백질", base: menu.protein, now: unit.protein, unit: "g" },
  ];

  const toggle = (name: string) =>
    setPicked((prev) => ({
      ...prev,
      [menu.id]: prev[menu.id].includes(name) ? prev[menu.id].filter((n) => n !== name) : [...prev[menu.id], name],
    }));

  const reset = () => {
    setPicked(START_PICKED);
    setRules(START_RULES);
  };

  return (
    <div data-figure className="not-prose panel @container my-6 flex min-w-0 flex-col gap-5 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-subhead font-bold">옵션을 고르고 배지를 지켜봐요</p>
        <button type="button" onClick={reset} className="btn tap-feedback min-h-11 px-3 text-label">
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          처음으로
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 @lg:grid-cols-3" role="group" aria-label="메뉴 고르기">
        {MENUS.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={m.id === menu.id}
            onClick={() => setMenuId(m.id)}
            className={`tap-feedback min-h-11 justify-center px-3 py-2 text-label font-bold break-keep ${m.id === menu.id ? "btn-action" : "btn"}`}
          >
            {m.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 @xl:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-label font-bold">옵션</legend>
            {menu.options.map((o) => (
              <label key={o.name} className="flex min-h-11 cursor-pointer items-center gap-3 border border-line px-3 text-label has-checked:border-accent has-checked:bg-accent/8 dark:border-line-dark dark:has-checked:border-accent-dark dark:has-checked:bg-accent-dark/12">
                <input type="checkbox" className="h-5 w-5 accent-accent dark:accent-accent-dark" checked={names.includes(o.name)} onChange={() => toggle(o.name)} />
                <span className="font-bold">{o.name}</span>
                <span className={`ml-auto tabular-nums ${MUTED}`}>+{fmt(o.price)}원</span>
              </label>
            ))}
          </fieldset>
          <table className="w-full text-label tabular-nums">
            <thead>
              <tr className={MUTED}>
                <th scope="col" className="py-1.5 text-left font-normal">항목</th>
                <th scope="col" className="py-1.5 text-right font-normal">기본</th>
                <th scope="col" className="py-1.5 text-right font-normal">내 선택</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-t border-line dark:border-line-dark">
                  <th scope="row" className="py-1.5 text-left font-normal">{r.label}</th>
                  <td className="py-1.5 text-right">{fmt(r.base)}{r.unit}</td>
                  <td className={`py-1.5 text-right font-bold ${r.base === r.now ? "" : "text-action dark:text-action-dark"}`}>{fmt(r.now)}{r.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex min-w-0 flex-col gap-2" aria-live="polite">
          <p className="text-label font-bold">배지 판정</p>
          {badges.map((b) => (
            <div key={b.name} className={`flex items-center gap-3 border-2 px-3 py-2.5 ${b.on ? "border-ok bg-ok/8 dark:border-ok-dark dark:bg-ok-dark/12" : "border-dashed border-line dark:border-line-dark"}`}>
              {b.on ? <Check className="h-5 w-5 shrink-0 text-ok dark:text-ok-dark" aria-hidden="true" /> : <X className={`h-5 w-5 shrink-0 ${MUTED}`} aria-hidden="true" />}
              <div className="min-w-0">
                <p className={`text-body font-bold ${b.on ? "text-ok dark:text-ok-dark" : MUTED}`}>{b.name} {b.on ? "붙음" : "없음"}</p>
                <p className={`text-label break-keep ${MUTED}`}>{b.why}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-4 dark:border-line-dark">
        <p className="text-label font-bold">관리자가 되어 기준 바꾸기</p>
        <div className="grid grid-cols-1 gap-2 @2xl:grid-cols-3">
          <Stepper label="저당" value={rules.sugarMax} unit="g" step={5} onChange={(v) => setRules({ ...rules, sugarMax: v })} />
          <Stepper label="고단백" value={rules.proteinMin} unit="g" step={5} onChange={(v) => setRules({ ...rules, proteinMin: v })} />
          <Stepper label="저칼로리" value={rules.calorieMax} unit="kcal" step={50} onChange={(v) => setRules({ ...rules, calorieMax: v })} />
        </div>
        <ul className="flex flex-col">
          {MENUS.map((m) => {
            const on = judge(calcUnit(m, picked[m.id]), rules).filter((b) => b.on);
            return (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line py-2 text-label first:border-t-0 dark:border-line-dark">
                <span className="break-keep">
                  {m.name}
                  {picked[m.id].length > 0 ? <span className={MUTED}> (옵션 {picked[m.id].length}개)</span> : null}
                </span>
                <span className="font-bold">{on.length > 0 ? on.map((b) => b.name).join(", ") : <span className={MUTED}>배지 없음</span>}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
