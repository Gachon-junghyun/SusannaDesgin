"use client";

import { useState } from "react";
import { acrylic } from "@/config/acrylic";
import { site } from "@/config/site";
import { won } from "./company";
import { useInquiry } from "./inquiry";
import { letterTotal, type LetterThickness } from "./letters";

const thicknesses: LetterThickness[] = ["5T", "10T"];

const line = (part: "letters" | "drawing" | "group", name: string, text: string, files: File[] = []) => ({ id: part, part, name, spec: "", amount: "", text, files });

export default function LetterCalc() {
  const { add } = useInquiry();
  const [text, setText] = useState<string>(site.name);
  const [thickness, setThickness] = useState<LetterThickness>("10T");
  const [height, setHeight] = useState<number>(200);
  const sum = letterTotal(text, thickness, height);

  function send() {
    add([line("letters", "아크릴 글자", [
      "아크릴 글자",
      sum && `글자: ${text.trim()}`,
      `두께 ${thickness}, 글자 높이 ${height}mm`,
      sum && `한글 ${sum.hangul}자, 영문 및 숫자 ${sum.latin}자`,
      sum && `합계 ${won(sum.total)}(부가세 포함)`,
    ].filter(Boolean).join("\n"))]);
  }

  return (
    <section id="calc" className="acr-section has-rule" data-rise>
      <div className="acr-wrap">
        <h2 className="t-h2" data-spec="calc.title">글자 단가 계산</h2>
        <div className="acr-grid acr-calc">
          <div className="acr-calc-in">
            <label htmlFor="acr-text" className="t-label" data-spec="calc.text.label">글자</label>
            <input id="acr-text" className="acr-input t-table" data-spec="calc.text.input" value={text} maxLength={60}
              autoComplete="off" onChange={(e) => setText(e.target.value)} />
            <p className={`acr-calc-guide t-body ${sum ? "is-hidden" : ""}`} data-spec="calc.text.guide">제작할 글자를 기입해 주시기 바랍니다.</p>
            <fieldset>
              <legend className="t-label" data-spec="calc.thickness.label">두께</legend>
              <div className="acr-options t-price" data-spec="calc.thickness.options">
                {thicknesses.map((t) => (
                  <label key={t}>
                    <input type="radio" name="acr-thickness" checked={t === thickness} onChange={() => setThickness(t)} />
                    <span>{t}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="is-second">
              <legend className="t-label" data-spec="calc.height.label">글자 높이</legend>
              <div className="acr-options t-price" data-spec="calc.height.options">
                {acrylic.letters.heights.map((h) => (
                  <label key={h}>
                    <input type="radio" name="acr-height" checked={h === height} onChange={() => setHeight(h)} />
                    <span>{h}mm</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <div className="acr-calc-out" data-spec="calc.divider">
            <dl className="acr-sums t-table" aria-live="polite">
              <div data-spec="calc.row1"><dt>글자 금액</dt><dd className="t-price">{won(sum?.letters ?? 0)}</dd></div>
              <div data-spec="calc.row2"><dt>기본 작업비</dt><dd className="t-price">{won(sum?.baseFee ?? 0)}</dd></div>
              <div data-spec="calc.row3"><dt>부가세</dt><dd className="t-price">{won(sum?.vat ?? 0)}</dd></div>
              <div className="is-total"><dt className="t-h3">합계</dt><dd className="t-total" data-spec="calc.total">{won(sum?.total ?? 0)}</dd></div>
            </dl>
            <p className={`acr-calc-min t-body ${sum?.minApplied ? "" : "is-hidden"}`} data-spec="calc.min">최소 주문 금액 {won(acrylic.minOrder)} 적용</p>
            <p className="acr-calc-include t-body" data-spec="calc.include">양면테이프 포함, 도장 및 인쇄 별도</p>
            <button type="button" className="acr-button" data-spec="calc.cta" onClick={send}>견적 문의</button>
          </div>
        </div>
      </div>
    </section>
  );
}
