"use client";

import { useEffect, useRef, useState } from "react";
import s from "./v2.module.css";

/**
 * 그림이나 소리 없는 영상 한 칸.
 *
 * - 화면 아래에서 올라올 때 레이저 불빛이 한 번 지나가며 드러납니다. 스크립트가 없으면 처음부터 보입니다.
 * - 영상은 보일 때만 받아 재생하고, 나가면 멈춥니다. `hover` 는 마우스를 올린 동안만 재생합니다(손가락 기기는 보일 때).
 * - 움직임을 줄인 기기에서는 첫 장면 그림만 보입니다.
 */
export default function Film({ src, poster, mobile, webm, alt, at, near = false, hover = false, first = false, className = "" }: {
  /** 확장자를 뺀 영상 주소. 없으면 그림만 */
  src?: string;
  poster: string;
  /** 휴대폰 세로판(확장자 없음) */
  mobile?: string;
  webm?: boolean;
  alt: string;
  /** object-position */
  at?: string;
  near?: boolean;
  hover?: boolean;
  first?: boolean;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [base, setBase] = useState<string | null>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!first && el.getBoundingClientRect().top > innerHeight) el.dataset.wait = "";
    const byHover = hover && matchMedia("(hover: hover)").matches;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && "wait" in el.dataset && e.intersectionRatio > 0.18) {
        delete el.dataset.wait;
        el.dataset.cut = "";
      }
      if (near) el.toggleAttribute("data-near", e.isIntersecting);
      if (src && !byHover) setOn(e.isIntersecting);
      if (src && e.isIntersecting) setBase((b) => b ?? (mobile && matchMedia("(max-width: 899px)").matches ? mobile : src));
    }, { threshold: [0, 0.2] });
    io.observe(el);
    const area = byHover ? el.closest("a") ?? el : null;
    const enter = () => setOn(true), leave = () => setOn(false);
    area?.addEventListener("pointerenter", enter);
    area?.addEventListener("pointerleave", leave);
    return () => {
      io.disconnect();
      area?.removeEventListener("pointerenter", enter);
      area?.removeEventListener("pointerleave", leave);
    };
  }, [src, mobile, near, hover, first]);

  useEffect(() => {
    const v = video.current;
    if (!v || !base) return;
    if (on) v.play().catch(() => { /* 자동 재생을 거절하면 첫 장면 그림이 남습니다 */ });
    else v.pause();
  }, [on, base]);

  return (
    <div ref={box} className={`${s.film} ${className}`} style={at ? { "--at": at } as React.CSSProperties : undefined}>
      <div>
        <picture>
          {mobile && <source media="(max-width: 899px)" srcSet={`${mobile}.webp`} />}
          <img src={poster} alt={alt} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} />
        </picture>
        {base && (
          <video ref={video} muted loop playsInline preload={hover ? "metadata" : "auto"} poster={base === mobile ? `${mobile}.webp` : poster} aria-hidden="true" tabIndex={-1}>
            {webm && <source src={`${base}.webm`} type="video/webm" />}
            <source src={`${base}.mp4`} type="video/mp4" />
          </video>
        )}
      </div>
    </div>
  );
}

export function Arrow() {
  return (
    <svg viewBox="0 0 12 10" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M0 5h11M7 1l4 4-4 4" /></svg>
  );
}
