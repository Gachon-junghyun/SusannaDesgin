"use client";

import { useState, useSyncExternalStore } from "react";
import Clip from "./Clip";
import type { ClipKey } from "./media";

const items: { name: string; spec: string; href: string; clip: ClipKey }[] = [
  { name: "아크릴 글자", spec: "높이 100mm부터 400mm, 두께 5T, 10T", href: "#calc", clip: "letters" },
  { name: "표지판", spec: "호실, 층, 동 표지, 안내문 판", href: "#prices-signs", clip: "signs" },
  { name: "현판, 명패", spec: "이중 현판, 받침 포함 책상 명패", href: "#prices-signs", clip: "plates" },
  { name: "도면 커팅", spec: "3T, 5T, 10T 아크릴", href: "#upload", clip: "cutting" },
];

const WIDE = "(min-width: 900px)";
const watchWide = (cb: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** 제작 품목. 넓은 화면은 오른쪽 한 자리에서 장면이 바뀌고, 좁은 화면은 줄마다 아래에 보입니다. */
export default function Products() {
  const [active, setActive] = useState(0);
  // 넓은 화면에서는 보이는 장면 하나만 재생합니다
  const wide = useSyncExternalStore(watchWide, () => matchMedia(WIDE).matches, () => true);
  return (
    <section id="products" className="acr-section acr-products">
      <div className="acr-wrap">
        <h2 className="t-h2" data-spec="products.title">제작 품목</h2>
        <ul className="acr-product-list">
          {items.map((item, i) => (
            <li key={item.name} className={i === active ? "is-active" : ""} onPointerEnter={() => setActive(i)}>
              <a href={item.href} onFocus={() => setActive(i)}>
                <span className="t-h3" data-spec={`products.${i + 1}.name`}>{item.name}</span>
                <span className="t-body" data-spec={`products.${i + 1}.spec`}>{item.spec}</span>
              </a>
              <Clip name={item.clip} active={!wide || i === active} className="acr-product-clip" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
