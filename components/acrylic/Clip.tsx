"use client";

import { useEffect, useRef, useState } from "react";
import { clips, type ClipKey } from "./media";

/**
 * 소리 없는 반복 영상. 화면에 들어올 때 받아서 재생하고, 나가면 멈춥니다.
 * 움직임을 줄인 기기에서는 첫 장면 그림만 보입니다(영상 파일을 받지 않음).
 */
export default function Clip({ name, active = true, eager = false, className = "", spec }: {
  name: ClipKey;
  active?: boolean;
  eager?: boolean;
  className?: string;
  spec?: string;
}) {
  const clip = clips[name];
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [seen, setSeen] = useState(false);
  const [base, setBase] = useState<string | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || !clip || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([entry]) => {
      setSeen(entry.isIntersecting);
      if (entry.isIntersecting)
        setBase((b) => b ?? (clip.mobile && matchMedia("(max-width: 899px)").matches ? clip.mobile : clip.src));
    }, { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [clip]);

  useEffect(() => {
    const v = video.current;
    if (!v || !base) return;
    if (seen && active) v.play().catch(() => { /* 절전 모드 등 자동 재생 거절. 첫 장면 그림이 남습니다 */ });
    else v.pause();
  }, [seen, active, base]);

  return (
    <div ref={box} className={`acr-clip ${className}`} data-spec={spec} data-clip={name}>
      {clip && (
        <picture>
          {clip.mobile && <source media="(max-width: 899px)" srcSet={`${clip.mobile}.webp`} />}
          <img src={`${clip.src}.webp`} alt={clip.alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} />
        </picture>
      )}
      {base && (
        <video ref={video} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1}>
          {clip?.webm && <source src={`${base}.webm`} type="video/webm" />}
          <source src={`${base}.mp4`} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
