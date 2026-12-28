"use client";

import { useEffect, useRef, useState } from "react";
import { acrylic } from "@/config/acrylic";
import { COMPANY } from "../company";
import { toContact, type Part } from "../inquiry";
import Icon, { type IconName } from "./Icon";
import Media from "./Media";
import { ItemLink } from "./orderState";

const { heights } = acrylic.letters;
type Panel = {
  icon: IconName;
  /** 덮는 면의 짙기. 흰 글자 자리의 가장 밝은 곳에서 작은 글 4.5, 큰 글 3 을 넘게 잰 값. 사진을 바꾸면 다시 잽니다 */
  shade: number; shadeM?: number;
  src: string; video?: boolean; alt: string; tag: string; color: string; title: string[];
  /** item 이 있으면 주문 구역의 그 품목, 없으면(주문 칸이 없는 품목) 문의 칸으로 갑니다 */
  button: { item?: Part; label: string };
  card: { item?: Part; title: string[]; link: string; img: string };
};

const panels: Panel[] = [
  {
    icon: "letters", shade: .12, src: "/acrylic/wide/letters", video: true, alt: "작업대에 놓인 흰색 글자", tag: "글자", color: "#35c2b8",
    title: ["아크릴 글자", `높이 ${heights[0]}mm부터 ${heights.at(-1)}mm`, "두께 5T, 10T"],
    button: { item: "letters", label: "글자 금액 확인" },
    card: { item: "letters", title: ["아크릴 글자", "주문"], link: "글자 금액 확인", img: "v1/p02" },
  },
  {
    icon: "cutting", shade: .36, shadeM: .56, src: "/acrylic/wide/laser", video: true, alt: "레이저가 판을 자르는 모습", tag: "도면 커팅", color: "#ffb27a",
    title: ["도면 레이저 커팅", "AI, PDF, SVG, DXF", "3T, 5T, 10T"],
    button: { item: "drawing", label: "도면 첨부" },
    card: { item: "drawing", title: ["도면 커팅", "주문"], link: "도면 첨부", img: "v1/p10" },
  },
  {
    icon: "signs", shade: .46, shadeM: .52, src: "/acrylic/shots/notice", alt: "복도 벽에 붙인 안내판과 명판", tag: "표지판", color: "#e6cfa8",
    title: ["호실, 층, 동 표지판", "안내문 판", "현판, 명패"],
    button: { item: "signs", label: "표지판 금액 확인" },
    card: { item: "group", title: ["아파트와 학교", "단체 주문"], link: "단체 금액 확인", img: "v1/p21" },
  },
  {
    icon: "lightbox", shade: .5, src: "/acrylic/wide/lightbox", video: true, alt: "불이 켜진 수산나디자인 사무실 라이트박스", tag: "라이트박스", color: "#ffe08a",
    title: ["라이트박스", "규격별 별도 견적"],
    button: { label: "라이트박스 문의" },
    card: { title: ["라이트박스", "견적"], link: "라이트박스 문의", img: "v1/p13" },
  },
  {
    icon: "build", shade: .5, src: "/acrylic/shots/crew", alt: "건물 외벽에 대형 글자를 설치하는 모습", tag: "시공", color: "#a9cdf5",
    title: ["디자인, 제작, 시공", "건물 외벽 글자 설치"],
    button: { label: "시공 문의" },
    card: { title: ["현장 시공", "견적"], link: "시공 문의", img: "v1/p15" },
  },
];

const Go = ({ item, ...rest }: { item?: Part; className: string; children: React.ReactNode }) =>
  item ? <ItemLink item={item} {...rest} /> : <a href="#contact" {...rest} onClick={(e) => { e.preventDefault(); toContact(); }} />;

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/**
 * 화면을 채우는 장 다섯. 틀은 붙어 있고(sticky), 다음 장이 아래에서부터 앞 장을 덮으며 드러납니다.
 * 글은 자리를 지키고 그림만 조금 늦게 따라옵니다. 가로 선은 다섯 장을 지나는 동안 왼쪽에서 자랍니다.
 */
export default function Panels() {
  const root = useRef<HTMLElement>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const layers = [...el.querySelectorAll<HTMLElement>(".v1-panel")];
    let frame = 0;
    const draw = () => {
      frame = 0;
      if (still.matches) return;
      const vh = innerHeight, r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const s = -r.top / vh;
      let top = 0;
      layers.forEach((layer, i) => {
        // 한 장에 1.3 화면. 앞 0.3 은 읽는 시간, 뒤 1 은 다음 장이 덮는 시간
        const p = i ? clamp(s - (i - 1) * 1.3 - 0.3) : 1;
        const next = clamp(s - i * 1.3 - 0.3);
        layer.style.clipPath = p < 1 ? `inset(${((1 - p) * 100).toFixed(2)}% 0 0 0)` : "none";
        // 가린 장도 clip-path 로만 가려, 키보드로 다음 장의 링크에 닿을 수 있습니다(닿으면 아래 onFocus 가 그 장으로 옮깁니다)
        layer.style.pointerEvents = next >= 1 && i < layers.length - 1 ? "none" : "";
        layer.style.setProperty("--shift", `${((1 - p) * 14 - (i < layers.length - 1 ? next : 0) * 8).toFixed(2)}%`);
        if (p > 0.5) top = i;
      });
      el.style.setProperty("--grow", clamp((s + 0.35) / (layers.length * 1.3 - 0.95)).toFixed(4));
      setNow(top);
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    draw();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", ask); removeEventListener("resize", ask); };
  }, []);

  /** 키보드로 가려진 장의 링크에 닿으면 그 장이 보이는 자리로 옮깁니다. 마우스로 누른 것은 이미 보이는 것이라 두고 봅니다 */
  function reveal(e: React.FocusEvent, i: number) {
    const el = root.current;
    if (!el || !e.target.matches(":focus-visible") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const top = el.getBoundingClientRect().top + scrollY, s = (scrollY - top) / innerHeight;
    if (s < i * 1.3 - 0.02 || s > i * 1.3 + 0.32) scrollTo({ top: top + (i * 1.3 + 0.1) * innerHeight, behavior: "instant" });
  }

  return (
    <section ref={root} id="items" className="v1-panels" data-tone="white">
      <div className="v1-panels-stick">
        {panels.map((p, i) => (
          <article key={p.tag} className="v1-panel" style={{ "--tag": p.color, "--shade": p.shade, "--shade-m": p.shadeM ?? p.shade } as React.CSSProperties} aria-label={p.title[0]} onFocus={(e) => reveal(e, i)}>
            <Media src={p.src} video={p.video} tall={p.video} alt={p.alt} className="v1-panel-bg" eager={i === 0} play={Math.abs(now - i) < 2} />
            <div className="v1-panel-shade" />
            <p className="v1-panel-no v1-14">{String(i + 1).padStart(2, "0")}</p>
            <p className="v1-tag v1-panel-tag"><Icon name={p.icon} />{p.tag}</p>
            <span className="v1-panel-line" />
            <p className="v1-panel-side v1-14">{COMPANY}</p>
            <div className="v1-panel-text">
              <h2 className="v1-43">{p.title.map((t) => <span key={t}>{t}</span>)}</h2>
              <Go item={p.button.item} className="v1-pair"><span><Icon name={p.icon} /></span><span>{p.button.label}</span></Go>
            </div>
            <Go item={p.card.item} className="v1-card">
              <span className="v1-19">{p.card.title.map((t) => <span key={t}>{t}</span>)}</span>
              <span className="v1-14 v1-card-link">{p.card.link}</span>
              <Media src={`/acrylic/${p.card.img}`} alt="" />
            </Go>
          </article>
        ))}
      </div>
    </section>
  );
}
