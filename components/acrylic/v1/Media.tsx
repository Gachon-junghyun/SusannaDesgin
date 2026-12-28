"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 사진 또는 소리 없는 반복 영상. `video` 가 있으면 화면에 들어올 때만 받아서 재생하고, 나가면 멈춥니다.
 * 움직임을 줄인 기기에서는 첫 장면 그림만 보입니다.
 */
export default function Media({ src, video = false, tall = false, alt, className = "", eager = false, play = true }: {
  /** `/acrylic/letters` 처럼 확장자를 뺀 주소. 그림은 .webp, 영상은 .mp4 */
  src: string;
  video?: boolean;
  /** 휴대폰 세로판이 있는가(주소 뒤에 _m) */
  tall?: boolean;
  alt: string;
  className?: string;
  eager?: boolean;
  /** 가려진 장은 false 로 멈춥니다 */
  play?: boolean;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const el = useRef<HTMLVideoElement>(null);
  const [seen, setSeen] = useState(false);
  const [from, setFrom] = useState("");

  useEffect(() => {
    if (!video || !box.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      setSeen(e.isIntersecting);
      if (e.isIntersecting) setFrom((f) => f || `${src}${tall && matchMedia("(max-width: 899px)").matches ? "_m" : ""}.mp4`);
    }, { rootMargin: "120px" });
    io.observe(box.current);
    return () => io.disconnect();
  }, [video, tall, src]);

  useEffect(() => {
    if (!el.current) return;
    if (seen && play) el.current.play().catch(() => { /* 절전 모드 등. 첫 장면 그림이 남습니다 */ });
    else el.current.pause();
  }, [seen, play, from]);

  return (
    <span ref={box} className={`v1-media ${className}`}>
      <picture>
        {tall && <source media="(max-width: 899px)" srcSet={`${src}_m.webp`} />}
        <img src={`${src}.webp`} alt={alt} loading={eager ? "eager" : "lazy"} draggable={false} />
      </picture>
      {from && <video ref={el} src={from} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} />}
    </span>
  );
}
