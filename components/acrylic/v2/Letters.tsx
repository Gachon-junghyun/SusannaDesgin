"use client";

import { acrylic } from "@/config/acrylic";
import { site } from "@/config/site";
import { won } from "../company";
import { useLetters } from "../useLetters";
import { Arrow } from "./Film";
import s from "./v2.module.css";

const { heights } = acrylic.letters;
/** 카드(282px) 안에서 가장 높은 글자(400mm)가 200px. 나머지 높이와 두께는 같은 비율입니다. */
const SCALE = 200 / heights[heights.length - 1];
/** Wanted Sans 700 한글의 글자 높이는 글자 크기의 약 0.88 */
const GLYPH = 0.88;

/** 옆면: 앞면에서 아래 오른쪽으로 두께만큼 겹쳐 쌓은 층, 마지막은 벽에 지는 그림자. 글자 크기에 맞춰 줄도록 em 으로 적습니다. */
function side(thicknessMm: number, heightMm: number, dark: boolean) {
  const depth = (thicknessMm / heightMm) * GLYPH, steps = Math.max(2, Math.round(thicknessMm * SCALE * 2));
  const layers = Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps, d = depth * t;
    const c = [188 - 92 * t, 224 - 72 * t, 218 - 74 * t].map(Math.round).join(" ");
    return `${d.toFixed(4)}em ${(d * 0.72).toFixed(4)}em 0 rgb(${c})`;
  });
  const [x, y, blur] = [2.2, 2.6, 1.6].map((k) => (depth * k).toFixed(4));
  return [...layers, `${x}em ${y}em ${blur}em rgb(0 0 0 / ${dark ? 0.5 : 0.24})`].join(",");
}

export default function Letters() {
  const { text, setText, thickness, setThickness, height, setHeight, thicknesses, sum, send } = useLetters();
  const sample = [...text.replace(/\s/g, "")][0] ?? site.name[0];

  return (
    <section id="letters" className={s.tall}>
      <div className={s.wrap}>
        <h2>글자 단가 계산</h2>
        <p>높이와 두께 선택. 그림은 실제 높이와 두께 비율.<br />한글 1자 기준, 영문 및 숫자 {Math.round((1 - acrylic.letters.latinRatio) * 100)}% 할인.<br />주문당 기본 작업비 {won(acrylic.baseFee)}, 최소 주문 금액 {won(acrylic.minOrder)}.</p>
        <div className={s.row} role="group" aria-label="글자 높이">
          {heights.map((h, i) => (
            <button key={h} type="button" className={s.card} aria-pressed={h === height} onClick={() => setHeight(h)}>
              <span className={s.plate} aria-hidden="true">
                <span className={s.glyph} style={{ fontSize: `calc(var(--u) * var(--k) * ${((h * SCALE) / GLYPH).toFixed(1)})`, textShadow: side(parseInt(thickness), h, i === heights.length - 1) }}>{sample}</span>
              </span>
              <span className={s.caption}><b>높이 {h}mm</b>{thickness} 1자 {won(acrylic.letters[thickness][i])}</span>
            </button>
          ))}
        </div>
        <div className={s.calc}>
          <div>
            <label className={s.field}>
              <span>글자</span>
              <input className={s.line} value={text} maxLength={60} autoComplete="off" placeholder="글자 기입" onChange={(e) => setText(e.target.value)} />
            </label>
            <fieldset>
              <legend>두께</legend>
              <div className={s.options}>
                {thicknesses.map((t) => (
                  <label key={t}><input type="radio" name="v2-thickness" checked={t === thickness} onChange={() => setThickness(t)} />{t}</label>
                ))}
              </div>
            </fieldset>
          </div>
          <div className={s.calcOut} aria-live="polite">
            <dl className={s.sums}>
              <div><dt>글자 금액{sum && `, ${sum.hangul + sum.latin}자`}</dt><dd>{won(sum?.letters ?? 0)}</dd></div>
              <div><dt>기본 작업비</dt><dd>{won(sum?.baseFee ?? 0)}</dd></div>
              {sum?.minApplied && <div><dt>최소 주문 금액 적용</dt><dd>{won(sum.supply)}</dd></div>}
              <div><dt>부가세</dt><dd>{won(sum?.vat ?? 0)}</dd></div>
            </dl>
            <p className={s.total}><span className={s.body}>합계</span><strong data-total="letters">{won(sum?.total ?? 0)}</strong></p>
            <div className={s.calcEnd}>
              <p>양면테이프 포함, 도장 및 인쇄 별도</p>
              <button type="button" className={s.button} onClick={() => send()}>견적 문의<Arrow /></button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
