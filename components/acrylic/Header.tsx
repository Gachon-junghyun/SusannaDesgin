"use client";

import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { COMPANY } from "./company";

const links = [
  ["#calc", "단가 계산"],
  ["#prices", "단가표"],
  ["#upload", "도면 견적"],
  ["#group", "단체 주문"],
  ["#contact", "문의"],
] as const;

export default function Header() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(scrollY > 24);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={`acr-header ${solid || open ? "is-solid" : ""}`}>
      <div className="acr-wrap acr-header-row">
        <a href="#top" className="t-brand" data-spec="header.name">{COMPANY}</a>
        <nav className="acr-nav t-nav" aria-label="구역" data-spec="header.nav">
          {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <a href={site.phoneHref} className="acr-header-phone t-price" data-spec="header.phone">{site.phone}</a>
        <button type="button" className="acr-menu-button t-nav" data-spec="header.nav" aria-expanded={open} aria-controls="acr-menu" onClick={() => setOpen((v) => !v)}>
          {open ? "닫기" : "메뉴"}
        </button>
      </div>
      {open && (
        <nav id="acr-menu" className="acr-menu" aria-label="메뉴">
          <a href={site.phoneHref} className="t-price is-accent">{site.phone}</a>
          {links.map(([href, label]) => <a key={href} href={href} className="t-nav" onClick={() => setOpen(false)}>{label}</a>)}
        </nav>
      )}
    </header>
  );
}
