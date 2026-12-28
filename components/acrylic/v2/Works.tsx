"use client";

import { useEffect, useRef, useState } from "react";
import { COMPANY } from "../company";
import Film from "./Film";
import hillstate from "./photos/hillstate.webp";
import jajago from "./photos/jajago.webp";
import nemone from "./photos/nemone.webp";
import kwater from "./photos/kwater.webp";
import trade from "./photos/trade.webp";
import kumsung from "./photos/kumsung.webp";
import tower from "./photos/tower.webp";
import rope from "./photos/rope.webp";
import crew from "./photos/crew.webp";
import s from "./v2.module.css";

/** 시공 실적. 이름은 간판에서 읽히는 것과 config/content.ts 의 실적 이름입니다. 재질은 적지 않습니다. 사진은 카드 크기로 줄인 판(orchestra E2/photos.py). */
const works = [
  [hillstate, "힐스테이트 오피스텔"],
  [jajago, "자자고호텔"],
  [nemone, "네모네"],
  [kwater, "K-water 기술"],
  [trade, "대전무역회관"],
  [kumsung, "금성백조 본사 사옥"],
  [tower, "삼성화재"],
  [rope, "외벽 사인 시공"],
  [crew, "외벽 사인 고소작업"],
] as const;

export default function Works() {
  const rail = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const read = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    read();
    el.addEventListener("scroll", read, { passive: true });
    addEventListener("resize", read);
    return () => { el.removeEventListener("scroll", read); removeEventListener("resize", read); };
  }, []);

  function move(dir: 1 | -1) {
    const el = rail.current, card = el?.querySelector("li");
    if (!el || !card) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * card.getBoundingClientRect().width * 3, behavior: calm ? "auto" : "smooth" });
  }

  return (
    <section id="works" className={s.works}>
      <div className={`${s.wrap} ${s.worksHead}`}>
        <div>
          <h2 className={s.h}>시공 실적</h2>
          <p className={`${s.priceRule} ${s.body}`}>{COMPANY} 간판 및 사인물 시공</p>
        </div>
        <div className={s.steps}>
          <button type="button" disabled={edge.start} onClick={() => move(-1)}>이전</button>
          <button type="button" disabled={edge.end} onClick={() => move(1)}>다음</button>
        </div>
      </div>
      <ul ref={rail} className={s.rail} tabIndex={0} aria-label="시공 실적 사진">
        {works.map(([photo, name]) => (
          <li key={name}>
            <Film poster={photo.src} alt={`${name} 사인물`} near />
            <p className={s.caption}>{name}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
