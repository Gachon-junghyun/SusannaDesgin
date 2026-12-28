"use client";

import { useRef } from "react";
import { acrylic, type Thickness } from "@/config/acrylic";
import { cuttingQuote } from "@/lib/acrylic/pricing";
import { MAX_FILES, MAX_TOTAL_BYTES } from "@/lib/validate";
import { won } from "../company";
import DrawingShape from "../DrawingShape";
import type { Shape } from "../drawing.worker";
import { DRAWING_ACCEPT, mm, useDrawing } from "../useDrawing";
import { Arrow } from "./Film";
import s from "./v2.module.css";

/** 파일을 넣기 전에 보이는 예시 판. 가로 300, 세로 200, 모서리 반지름 12, 가운데 구멍 지름 120, 고정 구멍 넷 지름 8. */
const W = 300, H = 200, R = 12, BIG = 60, PIN = 4;
const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const example: Shape = {
  outer: `M${R} 0H${W - R}A${R} ${R} 0 0 1 ${W} ${R}V${H - R}A${R} ${R} 0 0 1 ${W - R} ${H}H${R}A${R} ${R} 0 0 1 0 ${H - R}V${R}A${R} ${R} 0 0 1 ${R} 0z`,
  holes: circle(W / 2, H / 2, BIG) + [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]].map(([x, y]) => circle(x, y, PIN)).join(""),
  open: "",
  box: { x: 0, y: 0, width: W, height: H },
};
const exampleLength = 2 * (W + H - 4 * R) + 2 * Math.PI * (R + BIG + 4 * PIN);

export default function Drawing() {
  const d = useDrawing();
  const picker = useRef<HTMLInputElement>(null);
  const empty = d.status === "empty";
  const sample = empty
    ? cuttingQuote({ thickness: d.thickness, cutLengthMmPerPiece: exampleLength, plateWmm: W, plateHmm: H, qty: Math.max(1, Number(d.qtyText) || 1) })
    : null;
  const open = () => picker.current?.click();

  return (
    <section id="upload" className={s.draw}>
      <div className={`${s.wrap} ${s.drawGrid}`} data-clarity-mask="true">
        <div className={s.drawText}>
          <h2 className={s.h}>도면 견적</h2>
          <p className={s.body}>도면 첨부, 윤곽선 추출<br />절단 길이와 판 크기로 금액 계산</p>
          <p className={s.body}>자동 견적 AI, PDF, SVG, DXF, 사진<br />DWG 첨부 가능<br />{MAX_FILES}개, 합계 {Math.round(MAX_TOTAL_BYTES / 1024 / 1024)}MB 이내</p>
          <button type="button" className={s.go} onClick={open}>{empty ? "파일 선택" : "파일 변경"}<Arrow /></button>
        </div>

        <div className={s.drawSide}>
          <div className={`${s.drop} ${d.over ? s.over : ""}`} {...d.dropProps}>
            <input ref={picker} id="v2-drawing" className={s.fileInput} type="file" multiple accept={DRAWING_ACCEPT} aria-label="도면 파일 첨부"
              onChange={(e) => { d.take(e.target.files); e.target.value = ""; }} />
            {empty ? (
              <label htmlFor="v2-drawing" className={`${s.sheet} ${s.sample}`}>
                <DrawingShape shape={example} width={668} height={596} pad={70} line={1.4} />
                <span className={s.dropNote}><b>도면 첨부</b><span>파일 선택 또는 끌어 놓기</span></span>
              </label>
            ) : (
              <div className={s.sheet} aria-busy={d.status === "reading"}>
                {d.shape && <DrawingShape key={d.file?.name} shape={d.shape} width={668} height={596} pad={48} />}
                {d.status === "reading" && <p className={s.sheetNote}>윤곽선 추출 중</p>}
                {d.status === "error" && <p className={s.sheetNote} role="alert">{d.message}</p>}
              </div>
            )}
          </div>

          {d.fileError && <p className={s.error} role="alert">{d.fileError}</p>}
          {d.files.length > 0 && (
            <div className={s.names}>
              {d.files.map((f, i) => (
                <button key={f.name + i} type="button" aria-pressed={i === d.current} onClick={() => d.pick(i)}>{f.name}</button>
              ))}
            </div>
          )}

          <div className={s.fields4}>
            <label className={s.field}><span>두께</span>
              <select id="v2-cut-thickness" className={s.line} value={d.thickness} onChange={(e) => d.setThickness(e.target.value as Thickness)}>
                {d.thicknesses.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label className={s.field}><span>수량</span>
              <input id="v2-cut-qty" className={s.line} inputMode="numeric" maxLength={5} value={d.qtyText} onChange={(e) => d.setQty(e.target.value)} />
            </label>
            <label className={s.field}><span>가로 mm</span>
              <input id="v2-w" className={s.line} inputMode="decimal" maxLength={7} disabled={!d.shape} value={empty ? String(W) : d.width} onChange={(e) => d.setWidth(e.target.value)} />
            </label>
            <label className={s.field}><span>세로 mm</span>
              <input id="v2-h" className={s.line} inputMode="decimal" maxLength={7} disabled={!d.shape} value={empty ? String(H) : d.height} onChange={(e) => d.setHeight(e.target.value)} />
            </label>
          </div>
          {d.status === "size" && <p className={s.need}>완성할 가로 또는 세로를 기입해 주시기 바랍니다.</p>}

          {d.layers.length > 0 && (
            <fieldset className={s.checks}>
              <legend>레이어</legend>
              {d.layers.map((l) => (
                <label key={l.id}>
                  <input type="checkbox" checked={l.included} onChange={() => d.toggleLayer(l.id)} />
                  <span>{l.name}</span><span>{mm(l.cutLengthMm)}mm</span>
                </label>
              ))}
            </fieldset>
          )}
          {(d.warnings.length > 0 || d.hasBackground) && (
            <ul className={s.checks}>
              {d.warnings.map((w) => <li key={w}>{w}</li>)}
              {d.hasBackground && (
                <li>
                  <label>
                    <input type="checkbox" checked={d.ignoreBackground} onChange={(e) => d.setIgnoreBackground(e.target.checked)} />
                    <span>배경 네모 빼기</span>
                  </label>
                </li>
              )}
            </ul>
          )}
        </div>

        <div className={s.amount} aria-live="polite">
          {sample?.ok && (
            <div className={s.amountIn}>
              <DrawingShape shape={example} width={368} height={246} pad={2} line={1.2} className={s.outline} />
              <dl className={s.sums}>
                <div><dt>예시</dt><dd>{d.thickness}, {Math.max(1, Number(d.qtyText) || 1)}개</dd></div>
                <div><dt>절단 길이</dt><dd>{mm(exampleLength)}mm</dd></div>
                <div><dt>판 크기</dt><dd>{W + 2 * acrylic.cutting.marginMm} x {H + 2 * acrylic.cutting.marginMm}mm</dd></div>
              </dl>
              <p className={s.total}><span className={s.body}>예시 금액</span><strong>{won(sample.total)}</strong></p>
              {sample.minApplied && <p className={s.need}>최소 주문 금액 {won(acrylic.minOrder)} 적용, 부가세 포함</p>}
            </div>
          )}
          {!empty && (
            <div className={s.amountIn}>
              <dl className={s.sums}>
                {[...d.facts, ...d.lines].map((l) => <div key={l.label}><dt>{l.label}</dt><dd>{l.text}</dd></div>)}
              </dl>
              {d.minApplied && <p className={s.need}>최소 주문 금액 {won(acrylic.minOrder)} 적용</p>}
              {d.total && <p className={s.total}><span className={s.body}>예상 견적</span><strong data-total="drawing">{d.total}</strong></p>}
              <button type="button" className={`${s.button} ${s.white}`} onClick={d.send}>견적 문의<Arrow /></button>
              <p className={s.need}>파일은 문의 접수 시에만 전송</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
