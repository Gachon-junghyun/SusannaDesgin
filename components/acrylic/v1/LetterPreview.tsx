"use client";

import { useEffect, useId, useRef, useState } from "react";

/** 1em = 100 으로 잰 값. left, right 는 글 전체의 잉크 끝, top, bottom 은 글자 높이의 기준이 되는 글자들의 잉크 끝(기준선에서 위, 아래) */
type Ink = { left: number; right: number; top: number; bottom: number };

const EM = 100;
/** «글자 높이»로 재는 글자: 한글, 없으면 영문 대문자와 숫자. 소문자만 있으면 무엇을 높이로 볼지 정해지지 않아 기준이 없습니다 */
const tall = (text: string) => (text.match(/\p{Script=Hangul}/gu) ?? text.match(/[A-Z0-9]/g))?.join("") ?? "";

/** 글꼴이 오기 전과 서버에서 그릴 때 쓰는 어림 */
const guess = (text: string): Ink => ({ left: 0, right: [...text].reduce((n, c) => n + (/\p{Script=Hangul}/u.test(c) ? 86 : c === " " ? 23 : 60), 0), top: 77, bottom: 8 });

/** 미리보기의 입체. 앞면 뒤로 옆면을 1칸씩 겹쳐 두께를 만들고, 그 아래에 그림자를 둡니다. 두께와 높이의 비율은 실제와 같습니다. */
export default function LetterPreview({ text, thickness, height }: { text: string; thickness: number; height: number }) {
  const id = useId(), box = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<{ text: string; ink: Ink } | null>(null);

  useEffect(() => {
    const pen = document.createElement("canvas").getContext("2d");
    if (!pen || !box.current) return;
    const family = getComputedStyle(box.current).fontFamily;
    const measure = () => {
      pen.font = `700 ${EM}px ${family}`;
      const all = pen.measureText(text), ref = pen.measureText(tall(text) || "H");
      setMeasured({ text, ink: { left: -all.actualBoundingBoxLeft, right: all.actualBoundingBoxRight, top: ref.actualBoundingBoxAscent, bottom: ref.actualBoundingBoxDescent } });
    };
    const frame = requestAnimationFrame(measure);
    // 드문 글자의 글꼴은 기입한 뒤에야 오므로, 올 때마다 다시 잽니다
    document.fonts.addEventListener("loadingdone", measure);
    return () => { cancelAnimationFrame(frame); document.fonts.removeEventListener("loadingdone", measure); };
  }, [text]);

  const exact = measured?.text === text, ink = exact ? measured.ink : guess(text);
  const h = ink.top + ink.bottom, w = ink.right - ink.left, depth = (h * thickness) / height;
  const steps = Math.max(2, Math.ceil(depth * 1.5)), dx = depth * 0.62, dy = depth * 0.78;
  const vw = w * 1.16 + depth * 2, vh = h * 2.3;
  const word = (x: number, y: number, props: React.SVGProps<SVGTextElement>, key?: number) => <text key={key} x={x} y={y} fontSize={EM} {...props}>{text}</text>;
  const wide = exact && tall(text) ? Math.round((w / h) * height / 10) * 10 : 0;

  return (
    <div ref={box} className="v1-word">
      <svg viewBox={`${ink.left + w / 2 + dx / 2 - vw / 2} ${(ink.bottom - ink.top) / 2 + dy / 2 - vh / 2} ${vw} ${vh}`} role="img" aria-label={`${text}, 두께 ${thickness}mm, 높이 ${height}mm 미리보기`}>
        <defs>
          <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={-ink.top} y2={ink.bottom}><stop stopColor="#2bb5aa" /><stop offset="1" stopColor="#0a978d" /></linearGradient>
          <filter id={`${id}s`} x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation={1.2 + depth * 0.35} /></filter>
        </defs>
        {word(dx * 1.9 + 1, dy * 1.9 + 1.5, { fill: "#241f21", opacity: 0.34, filter: `url(#${id}s)` })}
        {Array.from({ length: steps }, (_, i) => word(dx * (1 - i / steps), dy * (1 - i / steps), { fill: i < steps / 3 ? "#00544f" : "#006860" }, i))}
        {word(0, 0, { fill: `url(#${id}f)` })}
      </svg>
      {wide > 0 && <p className="v1-14 v1-word-wide">가로 약 {wide.toLocaleString("ko-KR")}mm</p>}
    </div>
  );
}
