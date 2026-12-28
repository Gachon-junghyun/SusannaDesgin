"use client";

import { useEffect, useState } from "react";
import { useOrder } from "./orderState";

const parts = { hero: "#top", order: "#order", buy: ".v1-buy", contact: "#contact", foot: ".v1-footer" };
const typed = "textarea, input:not([type=file], [type=checkbox], [type=radio])";

/**
 * 휴대폰 아래 막대. 첫 화면을 지나면 나타나고, 문의 칸이나 주문 칸의 단추가 보이거나 글을 기입하는 동안(자판) 숨습니다.
 * 고르기 전에는 «품목 선택», 고른 뒤에는 합계와 «견적 문의».
 */
export default function Bar() {
  const o = useOrder();
  const [seen, setSeen] = useState({ hero: true, order: false, buy: false, contact: false, foot: false });
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver((list) => setSeen((s) => {
      const next = { ...s };
      for (const e of list) for (const [k, sel] of Object.entries(parts)) if (e.target.matches(sel)) next[k as keyof typeof parts] = e.isIntersecting;
      return next;
    }));
    for (const sel of Object.values(parts)) document.querySelectorAll(sel).forEach((el) => io.observe(el));
    const text = (e: FocusEvent) => setTyping(e.type === "focusin" && e.target instanceof HTMLElement && e.target.matches(typed));
    addEventListener("focusin", text);
    addEventListener("focusout", text);
    return () => { io.disconnect(); removeEventListener("focusin", text); removeEventListener("focusout", text); };
    // 품목을 바꾸면 단추 자리(.v1-buy)가 새로 그려져 다시 봅니다
  }, [o.item]);

  const show = !seen.hero && !seen.buy && !seen.contact && !seen.foot && !typing;
  return (
    <div className="v1-bar" data-show={show} inert={!show}>
      {o.picked || seen.order ? (
        <>
          <p><span>{o.name}</span><b>{o.now.total || (o.item === "drawing" ? "도면 첨부 후 계산" : "기입 확인")}</b></p>
          <button type="button" disabled={!o.now.canSend} onClick={o.now.send}>견적 문의</button>
        </>
      ) : <button type="button" onClick={() => o.go(o.item)}>품목 선택</button>}
    </div>
  );
}
