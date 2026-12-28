"use client";

import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { COMPANY } from "../company";
import s from "./v2.module.css";

const links = [
  ["#goods", "품목"],
  ["#prices", "단가표"],
  ["#upload", "도면 견적"],
  ["#works", "시공"],
  ["#contact", "문의"],
] as const;

export default function Head() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open]);

  return (
    <header className={`${s.head} ${open ? s.headOpen : ""}`}>
      <button type="button" className={s.menuButton} aria-expanded={open} aria-controls="v2-menu" onClick={() => setOpen((v) => !v)}>
        {open ? "닫기" : "메뉴"}
      </button>
      <a href="#top" className={s.logo}><img src={site.logoWhite} alt={COMPANY} width={143} height={36} /></a>
      <nav className={s.nav} aria-label="구역">
        {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
      </nav>
      <a href={site.phoneHref} className={s.tel} aria-label={`전화 ${site.phone}`}><span className={s.only}>{site.phone}</span><span className={s.small}>전화</span></a>
      {open && (
        <nav id="v2-menu" className={s.menu} aria-label="메뉴">
          {links.map(([href, label]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
        </nav>
      )}
    </header>
  );
}
