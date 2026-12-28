"use client";

import { useEffect, useRef } from "react";
import { COMPANY } from "../company";
import Icon from "./Icon";
import { fees, items as goods } from "./items";
import Media from "./Media";
import { ItemLink } from "./orderState";

/**
 * 첫 화면. 실제 글자, 부품, 시공 사진 조각이 깊이를 두고 떠 있습니다.
 * 가운데는 제목과 품목 네 칸의 자리라 비워 둡니다. 칸을 누르면 다섯 장을 건너뛰고 주문 구역의 그 품목이 열립니다.
 * [그림, x, y, 폭, 높이, 깊이] 1440x900 기준 px. 깊이 1 은 가깝고(크고 선명, 많이 움직임) 0 은 멉니다(작고 흐림).
 */
const pieces: [string, number, number, number, number, number][] = [
  ["v1/p22", 340, -46, 122, 98, 1], ["v1/p06", 606, -8, 78, 110, 1], ["v1/p13", 1046, -10, 78, 112, 1],
  ["v1/p02", 804, 142, 60, 60, .85], ["v1/p12", 648, 228, 36, 36, .5], ["v1/p17", 968, 214, 36, 34, .25],
  ["v1/p14", 846, 238, 42, 42, .6], ["v1/p10", 498, 246, 46, 46, .75], ["v1/p08", 356, 176, 50, 72, .9],
  ["v1/p09", 1112, 338, 60, 60, .95], ["v1/p03", 318, 392, 32, 32, .3], ["v1/p20", 1300, 372, 40, 40, .35],
  ["v1/p18", 1196, 540, 62, 40, .65], ["laser_macro", 194, 436, 76, 118, 1], ["v1/p04", 250, 300, 40, 42, .5],
  ["v1/p16", 1210, 262, 28, 28, .2], ["v1/p21", 128, 300, 28, 28, .15], ["v1/p15", 936, 668, 36, 36, .6],
  ["v1/p06", 606, 668, 28, 42, .6], ["v1/p05", 338, 640, 28, 30, .35], ["v1/p01", 720, 682, 46, 46, .7],
  ["v1/p19", 798, 716, 66, 66, .9], ["hands", 1038, 658, 82, 128, 1], ["v1/p11", 480, 744, 68, 68, .95],
  ["v1/p09", 1426, 420, 78, 188, 1], ["v1/p07", -12, 868, 92, 92, 1],
];

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = [...el.querySelectorAll<HTMLElement>(".v1-piece")];
    let mx = 0, my = 0, x = 0, y = 0, frame = 0, live = false;
    const move = (e: PointerEvent) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; };
    const draw = (time: number) => {
      x += (mx - x) * 0.05; y += (my - y) * 0.05;
      const s = Math.min(1, scrollY / innerHeight);
      items.forEach((it, i) => {
        const [, px, py, , , d] = pieces[i];
        // 가운데에서 바깥으로 다가오는 방향. 가까운 조각일수록 멀리 밀려 나갑니다
        const ox = px / 1440 - 0.5, oy = py / 900 - 0.48;
        const float = Math.sin(time / 2600 + i * 1.7) * (3 + 7 * d);
        it.style.transform = `translate3d(${(-x * 70 * d + ox * s * 900 * d).toFixed(1)}px, ${(-y * 50 * d + float + oy * s * 700 * d).toFixed(1)}px, 0) scale(${(1 + s * d * 0.9).toFixed(3)})`;
      });
      if (live) frame = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === live) return;
      live = e.isIntersecting;
      if (live) frame = requestAnimationFrame(draw); else cancelAnimationFrame(frame);
    });
    io.observe(el);
    addEventListener("pointermove", move, { passive: true });
    return () => { live = false; cancelAnimationFrame(frame); io.disconnect(); removeEventListener("pointermove", move); };
  }, []);

  return (
    <section ref={root} id="top" className="v1-hero">
      <div className="v1-pieces" aria-hidden="true">
        {pieces.map(([src, x, y, w, h, d], i) => (
          <span key={i} className={`v1-piece ${y > 170 && y < 660 ? "is-mid" : ""}`} style={{
            "--x": x + w / 2 - 720, "--y": y + h / 2 - 450, "--w": w, "--h": h,
            opacity: d >= .9 ? 1 : 0.12 + d * 0.85, filter: d < .7 ? `blur(${((.7 - d) * 2.4).toFixed(1)}px)` : undefined, zIndex: Math.round(d * 10),
          } as React.CSSProperties}>
            <Media src={`/acrylic/${src}`} video={!src.startsWith("v1/")} alt="" eager />
          </span>
        ))}
      </div>
      <div className="v1-hero-text">
        <p className="v1-19">{COMPANY}</p>
        <h1>아크릴 글자와 <span>표지판 제작</span><br />현판, 명패, 도면 커팅</h1>
        <nav className="v1-pick" aria-label="품목 고르기">
          {goods.map((g) => <ItemLink key={g.id} item={g.id}><b>{g.name}<Icon name={g.icon} /></b><span>{g.from}</span></ItemLink>)}
        </nav>
        <p className="v1-14">{fees}</p>
      </div>
    </section>
  );
}
