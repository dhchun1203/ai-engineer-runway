"use client";

// 누르려 할 때만 미리 받는 링크. 회차 목록처럼 링크가 많은 화면에서 쓴다. 기본 <Link>는 화면에
// 들어오기만 해도 그 페이지 전체를 받아서(정적 레슨 한 편이 수십 KB) 목록을 여는 것만으로
// 전 회차를 내려받게 된다. 이 링크는 마우스를 올리거나, 손가락을 대거나, 키보드로 초점이
// 왔을 때부터 받기 시작한다(Next.js 문서의 hover prefetch 방식).

import { useState, type ComponentProps } from "react";
import Link from "next/link";

export function IntentLink(props: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [active, setActive] = useState(false);
  const arm = () => setActive(true);
  return <Link {...props} prefetch={active ? null : false} onMouseEnter={arm} onTouchStart={arm} onFocus={arm} />;
}
