"use client";

import { useEffect } from "react";

/** 구역 등장. 처음 화면 아래에 있는 것만 숨겼다가 올라오게 하므로, 스크립트가 없어도 글은 보입니다. */
export default function Rise() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) {
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    for (const el of document.querySelectorAll(".acr [data-rise]")) {
      if (el.getBoundingClientRect().top < innerHeight) continue;
      el.classList.add("is-out");
      io.observe(el);
    }
    return () => io.disconnect();
  }, []);
  return null;
}
