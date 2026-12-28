"use client";

import { useRef } from "react";
import { acrylic, type Thickness } from "@/config/acrylic";
import { won } from "../company";
import DrawingShape from "../DrawingShape";
import { DRAWING_ACCEPT, mm, useDrawing } from "../useDrawing";

/** 도면 견적. 짙은 판 안에서 왼쪽은 값과 큰 글, 오른쪽 큰 칸이 파일을 놓는 자리이자 윤곽선 그림입니다. */
export default function Drawing() {
  const d = useDrawing();
  const picker = useRef<HTMLInputElement>(null);
  const has = d.status !== "empty";

  return (
    <section id="drawing" className={`v1-drawing ${has ? "has-file" : ""}`} data-tone="mint" data-clarity-mask="true">
      <div className="v1-drawing-set">
        <label className="v1-field"><span>두께</span>
          <select value={d.thickness} onChange={(e) => d.setThickness(e.target.value as Thickness)}>{d.thicknesses.map((t) => <option key={t}>{t}</option>)}</select>
        </label>
        <label className="v1-field"><span>수량</span><input id="v1-qty" inputMode="numeric" value={d.qtyText} maxLength={6} aria-invalid={d.status === "input" || undefined} onChange={(e) => d.setQty(e.target.value)} /></label>
        {d.hasSize && (
          <>
            <label className="v1-field"><span>가로 mm</span><input id="v1-w" inputMode="decimal" value={d.width} maxLength={7} onChange={(e) => d.setWidth(e.target.value)} /></label>
            <label className="v1-field"><span>세로 mm</span><input id="v1-h" inputMode="decimal" value={d.height} maxLength={7} onChange={(e) => d.setHeight(e.target.value)} /></label>
          </>
        )}
        {d.problem && <p className="v1-error v1-14" role="alert">{d.problem}</p>}
        {d.layers.length > 0 && (
          <fieldset className="v1-layers v1-14">
            <legend>레이어</legend>
            {d.layers.map((l) => (
              <label key={l.id}><input type="checkbox" checked={l.included} onChange={() => d.toggleLayer(l.id)} /><span>{l.name}</span><span>{mm(l.cutLengthMm)}mm</span></label>
            ))}
          </fieldset>
        )}
        {(d.warnings.length > 0 || d.hasBackground) && (
          <ul className="v1-warnings v1-14">
            {d.warnings.map((w) => <li key={w}>{w}</li>)}
            {d.hasBackground && <li><label><input type="checkbox" checked={d.ignoreBackground} onChange={(e) => d.setIgnoreBackground(e.target.checked)} /><span>배경 네모 빼기</span></label></li>}
          </ul>
        )}
      </div>

      <div className="v1-drawing-info v1-15" aria-live="polite">
        {d.facts.length ? (
          <dl>{[...d.facts, ...d.lines].map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.text}</dd></div>)}</dl>
        ) : (
          <>
            <p>자동 견적<br />AI, PDF, SVG, DXF, 사진</p>
            <p>DWG 첨부 가능<br />5개, 합계 50MB 이내</p>
            <p>계산은 화면 안에서 처리<br />파일은 문의 접수 시에만 전송</p>
          </>
        )}
      </div>

      <div className="v1-drawing-title">
        {d.status === "size" && <p className="v1-19">완성할 가로 또는 세로를 기입해 주시기 바랍니다.</p>}
        <h2 className="v1-57">{d.total ? "예상 견적" : <>도면 또는 일러스트,<br />윤곽선과 금액</>}</h2>
        {d.total && <p className="v1-57" data-total="drawing">{d.total}</p>}
        {d.minApplied && <p className="v1-14">최소 주문 금액 {won(acrylic.minOrder)} 적용</p>}
        <button type="button" className="v1-link v1-16" disabled={!d.canSend} onClick={d.send}>{!has ? "도면 견적 문의" : d.files.length > 1 ? `도면 ${d.files.length}개 견적 문의` : "이 도면으로 견적 문의"}</button>
      </div>

      <div className={`v1-drop ${d.over ? "is-over" : ""} ${has ? "has-file" : ""}`} {...d.dropProps}>
        <input ref={picker} id="v1-file" type="file" multiple accept={DRAWING_ACCEPT} onChange={(e) => { d.take(e.target.files); e.target.value = ""; }} aria-label="도면 파일 첨부" />
        {d.shape && <DrawingShape key={d.file?.name} shape={d.shape} width={559} height={500} pad={36} />}
        {!has && <label htmlFor="v1-file" className="v1-drop-empty"><Sample /></label>}
        {d.status === "reading" && !d.shape && <p className="v1-19 v1-drop-note">윤곽선 추출 중</p>}
        {d.status === "error" && <p className="v1-19 v1-drop-note" role="alert">{d.message}</p>}
        <div className="v1-drop-foot v1-16">
          {has ? (
            <>
              <p className="v1-drop-names">{d.files.map((f, i) => <button key={f.name + i} type="button" aria-pressed={i === d.current} onClick={() => d.pick(i)}>{f.name}</button>)}</p>
              <button type="button" className="v1-white" onClick={() => picker.current?.click()}>파일 변경</button>
            </>
          ) : (
            <label htmlFor="v1-file" className="v1-white">파일 첨부</label>
          )}
        </div>
        {d.fileError && <p className="v1-error v1-14" role="alert">{d.fileError}</p>}
      </div>
    </section>
  );
}

/** 빈 자리에 놓는 도면 보기: 네 귀를 둥글린 판, 고정 구멍 넷, 가운데 원 */
function Sample() {
  return (
    <svg viewBox="0 0 320 260" fill="none" strokeWidth="1.2" aria-hidden="true">
      <path data-part="outer" pathLength={1} d="M34 20H286A14 14 0 0 1 300 34V226A14 14 0 0 1 286 240H34A14 14 0 0 1 20 226V34A14 14 0 0 1 34 20Z" />
      <path data-part="hole" pathLength={1} d={[[40, 40], [280, 40], [280, 220], [40, 220]].map(([x, y]) => `M${x + 6} ${y}A6 6 0 1 1 ${x - 6} ${y}A6 6 0 1 1 ${x + 6} ${y}`).join("") + "M220 130A60 60 0 1 1 100 130A60 60 0 1 1 220 130"} />
    </svg>
  );
}
