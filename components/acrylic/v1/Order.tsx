"use client";

import { useRef } from "react";
import { acrylic } from "@/config/acrylic";
import { site } from "@/config/site";
import { won } from "../company";
import DrawingShape from "../DrawingShape";
import { QTY_PROBLEM } from "../qty";
import { DRAWING_ACCEPT, mm } from "../useDrawing";
import type { signSum } from "../useSigns";
import FileList from "./FileList";
import { Quantity, Row, Select, Total } from "./fields";
import { fees, items } from "./items";
import LetterPreview from "./LetterPreview";
import { useOrder } from "./orderState";
import Prices from "./Prices";
import Show from "./Show";
import SignDrawing from "./SignDrawing";

const options = <T extends string | number>(list: readonly T[], text: (v: T) => string = String) => list.map((value) => ({ value, text: text(value) }));

/** 주문. 쇼핑몰의 상품 화면처럼 왼쪽 큰 그림, 오른쪽 주문 칸입니다. 처음부터 규격이 골라져 있어 금액이 보입니다. */
export default function Order() {
  const o = useOrder();
  /** 좌우 키로 옆 탭 */
  const keys = (e: React.KeyboardEvent, i: number) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = items[(i + step + items.length) % items.length].id;
    o.select(next);
    document.getElementById(`v1-tab-${next}`)?.focus();
  };

  return (
    <section id="order" className="v1-order" data-tone="white-page" aria-labelledby="v1-order-name">
      <h2 id="v1-order-name" className="v1-43">주문</h2>
      <div className="v1-tabs" role="tablist" aria-label="품목">
        {items.map((t, i) => (
          <button key={t.id} type="button" role="tab" id={`v1-tab-${t.id}`} aria-selected={t.id === o.item} aria-controls="v1-panel" tabIndex={t.id === o.item ? 0 : -1} onClick={() => o.select(t.id)} onKeyDown={(e) => keys(e, i)}>{t.tab}</button>
        ))}
      </div>
      <div id="v1-panel" role="tabpanel" aria-labelledby={`v1-tab-${o.item}`} className="v1-goods" onChangeCapture={o.touch}>
        {o.item === "letters" && <Letters />}
        {o.item === "signs" && <Signs />}
        {o.item === "drawing" && <Drawing />}
        {o.item === "group" && <Group />}
      </div>
      <Show item={o.item} />
      <Prices />
    </section>
  );
}

function Head({ name, unit, price }: { name: string; unit: string; price: string }) {
  return (
    <header className="v1-goods-head">
      <h3>{name}</h3>
      <p><b>{price}</b><span>{unit}</span></p>
      <p className="v1-14 is-soft">{fees}</p>
    </header>
  );
}

function Letters() {
  const { letters: l } = useOrder(), s = l.sum, word = l.text.normalize("NFC").trim();
  const entered = useRef(false);
  /** 예시 글이 그대로면 통째로 골라, 바로 자기 글자를 적게 합니다. 누를 때는 초점 뒤에 커서가 놓이므로 click 에서 한 번 더 고릅니다 */
  const pick = (el: HTMLInputElement) => { if (el.value === site.name) el.select(); };
  return (
    <>
      <div className="v1-goods-side">
        <div className="v1-goods-pic" data-clarity-mask="true">
          {!word ? <p className="v1-19 v1-word-note">글자 기입</p>
            : l.unsupported.length ? <p className="v1-19 v1-word-note">단가표에 없는 글자<br />미리보기 제외, 별도 견적</p>
              : <LetterPreview text={word} thickness={parseInt(l.thickness)} height={l.height} />}
          <p className="v1-14">두께 {parseInt(l.thickness)}mm, 높이 {l.height}mm</p>
        </div>
        <p className="v1-14 is-soft">서체는 문의 때 선택</p>
      </div>
      <div className="v1-goods-form">
        <Head name="아크릴 글자" price={won(l.unit)} unit="한글 1자" />
        <Row label="글자" htmlFor="v1-text">
          <input id="v1-text" className="v1-box" value={l.text} maxLength={30} autoComplete="off" placeholder="제작할 글자" onChange={(e) => l.setText(e.target.value)}
            onFocus={(e) => { entered.current = true; pick(e.currentTarget); }} onClick={(e) => { if (entered.current) pick(e.currentTarget); entered.current = false; }} />
          <p className="v1-14 is-soft">{l.unsupported.length ? "단가표에 없는 글자, 별도 견적" : [l.hangul && `한글 ${l.hangul}자`, l.latin && `영문, 숫자 ${l.latin}자`].filter(Boolean).join(", ") || "제작할 글자를 기입해 주시기 바랍니다."}</p>
        </Row>
        <Select id="v1-thick" label="두께" value={l.thickness} options={options(l.thicknesses, (t) => `${t} (${parseInt(t)}mm)`)} onChange={l.setThickness} />
        <Select id="v1-tall" label="높이" value={l.height} options={options<number>(l.heights, (h) => `${h}mm`)} onChange={l.setHeight} />
        <Quantity id="v1-qty" value={l.qtyText} unit="벌" onChange={l.setQty} problem={l.qty == null ? QTY_PROBLEM : undefined} />
        <Total total={s ? won(s.total) : l.canSend ? "별도 견적" : ""} empty="기입 확인" canSend={l.canSend} onSend={() => l.send()}
          lines={s ? [{ label: "글자 금액", text: won(s.letters) }, { label: "기본 작업비", text: won(s.baseFee) }, ...(s.gap ? [{ label: "최소 주문 차액", text: won(s.gap) }] : []), { label: "부가세", text: won(s.vat) }] : []} />
      </div>
    </>
  );
}

const signLines = (s: ReturnType<typeof signSum>, qty: number | null) => (!s || s.manual || s.unit == null ? [] : [
  { label: `${won(s.unit)} x ${qty}개`, text: won(s.goods) },
  ...(s.baseFee ? [{ label: "기본 작업비", text: won(s.baseFee) }] : []),
  ...(s.gap ? [{ label: "최소 주문 차액", text: won(s.gap) }] : []),
  { label: "부가세", text: won(s.vat) },
]);

/** 수량 구간별 단가. 지금 수량의 구간이 짙어집니다 */
function Tiers({ tiers }: { tiers: { label: string; price: number | null; on: boolean }[] }) {
  return (
    <Row label="1개 단가">
      <ul className="v1-tiers">{tiers.map((t) => <li key={t.label} aria-current={t.on || undefined}><span>{t.label}</span><b>{t.price == null ? "별도" : won(t.price)}</b></li>)}</ul>
    </Row>
  );
}

function Signs() {
  const { signs: g } = useOrder(), s = g.sum, manual = s != null && s.unit == null;
  const problem = g.qty == null ? QTY_PROBLEM : s ? undefined : `${g.item.min}개부터 제작 가능합니다.`;
  return (
    <>
      <div className="v1-goods-pic">
        <SignDrawing row={g.row} />
        <p className="v1-14">{g.item.spec}</p>
      </div>
      <div className="v1-goods-form">
        <Head name={g.item.name} price={manual ? "별도 견적" : won(s?.unit ?? g.item.prices[0] ?? 0)} unit={manual ? "" : "1개"} />
        <Select id="v1-spec" label="규격" value={g.row} options={g.rows.map((r, value) => ({ value, text: `${r.name}, ${r.spec}` }))} onChange={g.setRow} />
        <Quantity id="v1-qty" value={g.qtyText} unit="개" onChange={g.setQty} problem={problem} />
        <Tiers tiers={g.tiers} />
        <Total total={s ? (s.manual ? "별도 견적" : won(s.total)) : ""} empty="기입 확인" canSend={g.canSend} onSend={g.send} lines={signLines(s, g.qty)} />
      </div>
    </>
  );
}

function Drawing() {
  const { drawing: d } = useOrder();
  const picker = useRef<HTMLInputElement>(null);
  const has = d.status !== "empty", bulk = Number(d.qtyText) >= acrylic.cutting.bulkQty;
  return (
    <>
      <div className={`v1-goods-pic v1-drop ${d.over ? "is-over" : ""}`} data-clarity-mask="true" {...d.dropProps}>
        <input ref={picker} id="v1-file" type="file" multiple accept={DRAWING_ACCEPT} onChange={(e) => { d.take(e.target.files); e.target.value = ""; }} aria-label="도면 파일 첨부" />
        {d.shape && <DrawingShape key={`${d.file?.name}${d.page}`} shape={d.shape} width={790} height={560} pad={48} />}
        {!has && (
          <label htmlFor="v1-file" className="v1-drop-empty">
            <Sample />
            <span className="v1-19">도면을 놓거나 첨부해 주시기 바랍니다.</span>
            <span className="v1-14">자동 견적 AI, PDF, SVG, DXF, 사진<br />첨부만 가능 DWG. 5개, 합계 50MB 이내</span>
          </label>
        )}
        {d.status === "reading" && !d.shape && <p className="v1-19 v1-drop-note">윤곽선 추출 중</p>}
        {d.status === "error" && !d.shape && <p className="v1-19 v1-drop-note" role="alert">{d.message}</p>}
        {has && <p className="v1-drop-names v1-14">{d.files.map((f, i) => <button key={f.name + i} type="button" aria-pressed={i === d.current} onClick={() => d.pick(i)}>{f.name}</button>)}</p>}
      </div>
      <div className="v1-goods-form" data-clarity-mask="true">
        <Head name="도면 커팅" price={won(acrylic.cutting.perMeter[d.thickness][bulk ? 1 : 0])} unit={`절단 1m, ${d.thickness}`} />
        <Row label="도면">
          <button type="button" className="v1-box v1-attach" onClick={() => picker.current?.click()}>{has ? "파일 변경" : "파일 첨부"}</button>
          <p className="v1-14 is-soft">계산은 화면 안에서 처리, 파일은 문의 접수 시에만 전송</p>
          {d.fileError && <p className="v1-error v1-14" role="alert">{d.fileError}</p>}
        </Row>
        {d.pages.length > 0 && (
          <Row label="쪽">
            <div className="v1-checks" role="radiogroup" aria-label="쪽">
              {d.pages.map((p) => (
                <label key={p.index}><input type="radio" name="v1-page" checked={p.index === d.page} onChange={() => d.setPage(p.index)} /><span>{p.index}쪽</span><span>{p.hasContours ? `${mm(p.widthMm)} x ${mm(p.heightMm)}mm` : "재단선 없음"}</span></label>
              ))}
            </div>
          </Row>
        )}
        {d.layers.length > 0 && (
          <Row label="레이어">
            <div className="v1-checks" role="group" aria-label="레이어">
              {d.layers.map((l) => (
                <label key={l.id}><input type="checkbox" checked={l.included} onChange={() => d.toggleLayer(l.id)} /><span>{l.name}</span><span>{mm(l.cutLengthMm)}mm</span></label>
              ))}
            </div>
          </Row>
        )}
        <Select id="v1-thick" label="두께" value={d.thickness} options={options(d.thicknesses, (t) => `${t} (${parseInt(t)}mm)`)} onChange={d.setThickness} />
        <Quantity id="v1-qty" value={d.qtyText} unit="개" onChange={d.setQty} />
        {d.hasSize && (
          <Row label="크기 mm">
            <div className="v1-size">
              <label>가로<input id="v1-w" className="v1-box" inputMode="decimal" maxLength={7} value={d.width} onChange={(e) => d.setWidth(e.target.value)} /></label>
              <label>세로<input id="v1-h" className="v1-box" inputMode="decimal" maxLength={7} value={d.height} onChange={(e) => d.setHeight(e.target.value)} /></label>
            </div>
            {d.status === "size" && <p className="v1-14 v1-strong">완성할 가로 또는 세로를 기입해 주시기 바랍니다.</p>}
          </Row>
        )}
        {(d.warnings.length > 0 || d.hasBackground) && (
          <Row label="확인">
            <ul className="v1-checks v1-14">
              {d.warnings.map((w) => <li key={w}>{w}</li>)}
              {d.hasBackground && <li><label><input type="checkbox" checked={d.ignoreBackground} onChange={(e) => d.setIgnoreBackground(e.target.checked)} /><span>배경 네모 빼기</span></label></li>}
            </ul>
          </Row>
        )}
        {d.facts.length > 0 && <Row label="도면 값"><p className="v1-facts">{d.facts.map((f) => <span key={f.label}>{f.label} {f.text}</span>)}</p></Row>}
        {d.problem && <p className="v1-error v1-14" role="alert">{d.problem}</p>}
        {d.status === "error" && d.shape && <p className="v1-error v1-14" role="alert">{d.message}</p>}
        <Total total={d.total} empty={!has ? "도면 첨부 후 계산" : d.status === "size" ? "크기 기입" : d.status === "reading" ? "계산 중" : "별도 견적"} canSend={d.canSend} onSend={d.send} lines={d.lines}>
          {d.files.length > 1 && <p className="v1-14 is-soft">지금 보는 도면의 금액. 견적 문의에는 도면 {d.files.length}개 모두 포함</p>}
        </Total>
      </div>
    </>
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

function Group() {
  const { group: g } = useOrder(), s = g.sum;
  return (
    <>
      <div className="v1-goods-pic">
        <SignDrawing row={acrylic.signs.feeRows[Math.max(0, g.kinds.indexOf(g.form.kind))]} grid />
        <p className="v1-14">아파트, 학교의 동, 층, 호실 표지판 일괄 제작</p>
      </div>
      <div className="v1-goods-form">
        <Head name="단체 주문" price={won(s?.unit ?? g.item.prices[0] ?? 0)} unit="1개" />
        <Select id="v1-spec" label="종류" value={g.form.kind} options={options(g.kinds)} onChange={(k) => g.set("kind", k)} />
        <Quantity id="v1-qty" value={g.qtyText} unit="개" onChange={g.setQty} problem={g.qty == null ? QTY_PROBLEM : undefined} />
        <Tiers tiers={acrylic.signs.tiers.map((label, i) => ({ label, price: g.item.prices[i], on: s?.tier === i }))} />
        <Row label="건물 이름" htmlFor="v1-building"><input id="v1-building" className="v1-box" value={g.form.building} maxLength={60} placeholder="선택 기입" onChange={(e) => g.set("building", e.target.value)} /></Row>
        <Row label="동, 층">
          <div className="v1-size">
            <label>동 수<input className="v1-box" inputMode="numeric" maxLength={10} value={g.form.blocks} onChange={(e) => g.set("blocks", e.target.value)} /></label>
            <label>층수<input className="v1-box" inputMode="numeric" maxLength={10} value={g.form.floors} onChange={(e) => g.set("floors", e.target.value)} /></label>
          </div>
        </Row>
        <Row label="현장 사진">
          <label className="v1-box v1-attach">사진 첨부<input type="file" multiple accept="image/*" onChange={(e) => { g.addPhotos(e.target.files); e.target.value = ""; }} /></label>
          <FileList files={g.photos} onRemove={g.removePhoto} />
          {g.error && <p className="v1-error v1-14" role="alert">{g.error}</p>}
        </Row>
        <Total total={s ? (s.manual ? "별도 견적" : won(s.total)) : ""} empty="기입 확인" canSend={g.canSend} onSend={g.send} lines={signLines(s, g.qty)} />
      </div>
    </>
  );
}
