"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Icon, { type IconName } from "@/components/acrylic/v1/Icon";
import "./HeroLine.css";

/**
 * /new 첫 화면, 선 배치 (F40, 2026-12-29).
 * 아크릴 페이지 두 번째 화면(`components/acrylic/v1/Panels.tsx`)의 배치를 그대로 옮긴 것입니다: 화면을 채운 사진, 가운데 가로 선,
 * 선 위에 번호와 꼬리표, 선 아래에 큰 글과 단추, 오른쪽 아래 카드. 떠다니는 사진 조각(아크릴 첫 화면)은 쓰지 않습니다.
 *
 * 다른 점: 아크릴은 스크롤로 아래에서 덮이고, 여기는 **사진이 옆으로 밀려** 넘어갑니다(자동 15초, 화면의 화살표, 키보드 ←·→, 손가락). 선과 번호는 제자리에 있고
 * 흰 선이 지금 장만큼 자랍니다. 글은 모든 장이 HTML 에 있고 `h1` 을 켠 한 장만 h1 입니다(F1 규칙).
 */
export type LineSlide = {
  src: string;
  /** 휴대폰용으로 따로 자른 사진. 없으면 `src` */
  srcM?: string;
  alt: string;
  /** 사진에서 보일 자리(object-position). PC, 휴대폰 */
  pos: string;
  posM: string;
  /** 흰 글자가 읽히게 덮는 막의 짙기 */
  shade: number;
  /** 이 페이지의 h1 로 쓸 장. 순서를 바꿔도 회사 이름이 든 문장이 h1 이게 따로 정합니다 */
  h1?: boolean;
  tag: string;
  icon: IconName;
  color: string;
  /** `\n` 에서 줄을 나눕니다. `|` 는 이 배치에서 쓰지 않아 지웁니다 */
  title: string;
  sub?: string;
  card: { href: string; title: string[]; link: string; pos: string };
};

const INTERVAL = 15000;

export default function HeroLine({ slides, side, cta }: { slides: LineSlide[]; side: string; cta: { href: string; label: string } }) {
  const [i, setI] = useState(0);
  /** 손가락이 닿아 있는 동안 */
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLElement>(null);
  /** 정지 단추로 멈춘 상태(F12). 마우스를 올려 멈추기는 없습니다. 화면을 꽉 채우는 첫 화면이라 PC 에서 거의 안 넘어가게 됩니다 */
  const [stopped, setStopped] = useState(false);
  /** 옆으로 밀 때 다음 사진이 비어 보이지 않게, 첫 사진이 뜬 뒤 나머지를 받습니다 */
  const [ready, setReady] = useState(false);
  const touchX = useRef<number | null>(null);
  const n = slides.length;
  const half = Math.floor(n / 2);
  /** 지금 장에서 몇 칸 떨어져 있나(일곱 장이면 -3 … 3). 끝과 처음이 이어집니다 */
  const gap = (k: number) => ((k - i + n + half) % n) - half;
  const go = useCallback((d: number) => setI((v) => (v + d + n) % n), [n]);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 1500);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (paused || stopped || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => go(1), INTERVAL);
    return () => window.clearTimeout(t);
  }, [i, paused, stopped, go, n]);

  // 키보드 ←·→. 첫 화면이 절반 넘게 보이고 글을 입력하는 중이 아닐 때만
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable], [role=dialog]")) return;
      const r = root.current?.getBoundingClientRect();
      if (!r || r.bottom < window.innerHeight / 2) return;
      go(e.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  return (
    <section
      ref={root}
      className="hl"
      aria-roledescription="carousel"
      aria-label="수산나디자인 소개"
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
        setPaused(true);
      }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touchX.current ?? e.changedTouches[0].clientX);
        touchX.current = null;
        setPaused(false);
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
      onTouchCancel={() => {
        touchX.current = null;
        setPaused(false);
      }}
    >
      {slides.map((s, k) => (
        <div
          key={s.src}
          aria-hidden={k !== i}
          // 두 칸 이상 떨어진 장은 화면 밖에서 반대쪽 끝으로 옮겨 갈 수 있어 움직임을 끕니다(화면을 가로질러 날아가지 않게)
          className={`hl-photo ${Math.abs(gap(k)) < 2 ? "hl-move" : ""}`}
          style={{ transform: `translate3d(${gap(k) * 100}%, 0, 0)`, "--shade": s.shade, "--pos": s.pos, "--pos-m": s.posM } as React.CSSProperties}
        >
          <picture>
            {s.srcM && <source media="(max-width: 899px)" srcSet={s.srcM} />}
            <img src={s.src} alt={s.alt} loading={k === 0 || ready ? "eager" : "lazy"} fetchPriority={k === 0 ? "high" : undefined} draggable={false} />
          </picture>
        </div>
      ))}

      <span className="hl-line" style={{ "--grow": (i + 1) / n } as React.CSSProperties} />
      <p className="hl-no" aria-hidden="true">{String(i + 1).padStart(2, "0")}</p>
      <p className="hl-side">{side}</p>

      {slides.map((s, k) => {
        const T = s.h1 ? "h1" : "h2";
        return (
          <div key={s.src} className={`hl-copy ${k === i ? "is-on" : ""}`} aria-hidden={k !== i}>
            <p className="hl-tag" style={{ background: s.color }}>
              <Icon name={s.icon} />
              {s.tag}
            </p>
            <div className="hl-text">
              <T>
                {s.title.replaceAll("|", "").split("\n").map((t) => (
                  <span key={t}>{t} </span>
                ))}
              </T>
              {s.sub && <p className="hl-sub">{s.sub}</p>}
              <Link href={cta.href} className="hl-cta btn btn-brand">
                {cta.label} <span aria-hidden="true" className="ml-1">→</span>
              </Link>
            </div>
            <Link href={s.card.href} className="hl-card">
              <b>
                {s.card.title.map((t) => (
                  <span key={t}>{t} </span>
                ))}
              </b>
              <span className="hl-card-link">{s.card.link}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.src} alt="" loading="lazy" style={{ objectPosition: s.card.pos }} draggable={false} />
            </Link>
          </div>
        );
      })}

      <div className="hl-nav">
        <button type="button" onClick={() => go(-1)} aria-label="이전 장">
          <Arrow flip />
        </button>
        <button type="button" onClick={() => go(1)} aria-label="다음 장">
          <Arrow />
        </button>
        <button type="button" onClick={() => setStopped((v) => !v)} aria-label={stopped ? "자동 넘김 시작" : "자동 넘김 정지"}>
          <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true">
            {stopped ? <path d="M5 3l12 7-12 7z" /> : <path d="M4 3h4v14H4zM12 3h4v14h-4z" />}
          </svg>
        </button>
      </div>
    </section>
  );
}

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 40 20" width="32" height="16" aria-hidden="true" style={{ transform: flip ? "scaleX(-1)" : undefined }}>
      <path d="M1 10h36M28 2l9 8-9 8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />
    </svg>
  );
}
