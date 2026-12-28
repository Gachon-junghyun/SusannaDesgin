"use client";

import { acrylic } from "@/config/acrylic";
import { won } from "../company";
import { useLetters } from "../useLetters";
import Icon from "./Icon";

/** 글자 단가 계산. 반으로 나눈 두 칸에 5T 와 10T 를 나란히 두고, 글자와 높이를 바꾸면 그림의 두께 비율과 금액이 같이 바뀝니다. */
export default function Letters() {
  const l = useLetters();
  const empty = !l.text.trim();

  return (
    <section id="letters" className="v1-letters">
      <div className="v1-letters-in">
        <label htmlFor="v1-text" className="v1-12">글자 단가 계산</label>
        <input id="v1-text" className="v1-57" value={l.text} maxLength={30} autoComplete="off" placeholder="제작할 글자" onChange={(e) => l.setText(e.target.value)} />
        <p className="v1-16 is-soft">{l.sum ? [l.sum.hangul && `한글 ${l.sum.hangul}자`, l.sum.latin && `영문, 숫자 ${l.sum.latin}자`].filter(Boolean).join(", ") : l.unsupported.length ? "단가표에 없는 글자, 별도 견적" : "제작할 글자 기입"}</p>
      </div>
      <div className="v1-halves">
        {l.thicknesses.map((t) => {
          const sum = l.totalOf(t);
          return (
            <article key={t} className="v1-half">
              <p className="v1-tag"><Icon name="letters" />{t}</p>
              <h3 className="v1-18">아크릴 글자 두께 {parseInt(t)}mm</h3>
              <div className="v1-half-pic">
                {l.heights.map((h) => (
                  <img key={h} src={`/acrylic/v1/g_${t}_${h}.webp`} width={1200} height={1063} loading="lazy"
                    alt={h === l.height ? `높이 ${h}mm, 두께 ${parseInt(t)}mm 글자 그림` : ""} className={h === l.height ? "is-on" : ""} />
                ))}
              </div>
              <div className="v1-half-foot">
                <fieldset>
                  <legend className="v1-16 is-soft">글자 높이 mm</legend>
                  <div className="v1-dots">
                    {l.heights.map((h) => (
                      <label key={h}>
                        <input type="radio" name={`v1-h-${t}`} checked={h === l.height} onChange={() => l.setHeight(h)} />
                        <span>{h}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="v1-half-sum" aria-live="polite">
                  <p className="v1-14 is-soft">
                    {sum ? <>글자 {won(sum.letters)}<br />기본 작업비 {won(sum.baseFee)}<br />부가세 {won(sum.vat)}</> : l.unsupported.length ? "별도 견적" : <>글자를 기입해<br />주시기 바랍니다.</>}
                  </p>
                  <p className="v1-43" data-total={t}>{won(sum?.total ?? 0)}</p>
                  {sum?.minApplied && <p className="v1-14">최소 주문 금액 {won(acrylic.minOrder)} 적용</p>}
                  <button type="button" className="v1-black" disabled={empty} onClick={() => l.send(t)}>{t} 견적 문의</button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
