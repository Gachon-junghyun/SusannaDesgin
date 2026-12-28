"use client";

import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { COMPANY } from "../company";
import { toContact } from "../inquiry";
import { ItemLink } from "./orderState";

/** 떠 있는 머리말. 아래에 깔린 구역의 `data-tone` 을 읽어 로고 색을 바꾸고, 칸이 많은 주문과 문의 구역에서는 바탕을 깔아 글이 겹치지 않게 합니다. 채운 단추는 «견적 문의» 하나입니다. */
export default function Header() {
  const [tone, setTone] = useState("ink");
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    const read = () => {
      let now = "ink";
      for (const el of document.querySelectorAll<HTMLElement>(".v1 [data-tone]")) {
        const r = el.getBoundingClientRect();
        if (r.top <= 44 && r.bottom > 44) now = el.dataset.tone!;
      }
      setTone(now);
    };
    read();
    addEventListener("scroll", read, { passive: true });
    addEventListener("resize", read);
    return () => { removeEventListener("scroll", read); removeEventListener("resize", read); };
  }, []);

  const links = (
    <>
      <a href="#items" onClick={close}>품목</a>
      <a href="#prices" onClick={close}>단가표</a>
      <ItemLink item="drawing" onClick={close}>도면 첨부</ItemLink>
      <a href="#company" onClick={close}>회사</a>
    </>
  );

  return (
    <header className="v1-header" data-now={tone}>
      <a href="#top" className="v1-logo" aria-label={`${COMPANY} 처음으로`}>
        <span className="v1-logo-mark" />
        <span className="v1-logo-name">{COMPANY}</span>
      </a>
      <nav className="v1-nav" aria-label="구역">{links}</nav>
      <a href={site.phoneHref} className="v1-phone">{site.phone}</a>
      <button type="button" className="v1-menu-button" aria-expanded={open} aria-controls="v1-menu" onClick={() => setOpen((v) => !v)}>
        {open ? "닫기" : "메뉴"}
      </button>
      <a href="#contact" className="v1-ask" onClick={(e) => { e.preventDefault(); close(); toContact(); }}>견적 문의</a>
      {open && (
        <nav id="v1-menu" className="v1-menu" aria-label="메뉴">
          {links}
          <a href={site.phoneHref}>{site.phone}</a>
        </nav>
      )}
    </header>
  );
}
