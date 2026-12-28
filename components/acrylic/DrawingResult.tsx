"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { acrylic, type Thickness } from "@/config/acrylic";
import type { Warning } from "@/lib/acrylic";
import { won } from "./company";
import type { Request, Result } from "./drawing.worker";

const [sheetW, sheetH] = acrylic.machine.maxSheetMm;
const margin = 2 * acrylic.cutting.marginMm;
const warningText: Record<Warning, string> = {
  "text-not-outlined": "글자 윤곽선 변환 필요, 변환 전 글자는 계산 제외",
  "thin-feature": "두께보다 좁은 살 또는 틈",
  "shared-edge": "겹친 변, 절단 길이 두 번 계산",
  "background-rect": "배경 네모 있음",
  "embedded-image": "파일 안의 사진은 계산 제외",
  "layers-skipped": "일부 레이어 제외",
  clipped: "클리핑 경계 확인",
  "other-pages": "첫 쪽만 계산",
  "too-large": `최대 판 크기 ${sheetW} x ${sheetH}mm 초과`,
};
/** 계산기의 줄 이름을 단가표와 같은 말로 바꾸고, 이 순서로 보입니다. */
const lineName: Record<string, string> = { "레이저 절단": "절단", "아크릴 판재": "판값", 기본비: "기본 작업비", "최소 주문 차액": "최소 주문 차액" };
const lineOrder = Object.keys(lineName);
const mm = (n: number) => (Math.round(n * 10) / 10).toLocaleString("ko-KR");

export default function DrawingResult({ file, thickness, qty, onSummary, children }: {
  file: File;
  thickness: Thickness;
  qty: number;
  onSummary: (s: string) => void;
  children: React.ReactNode;
}) {
  const [size, setSize] = useState<{ axis: "w" | "h"; text: string } | null>(null);
  const [ignoreBackground, setIgnoreBackground] = useState(false);
  const [hasBackground, setHasBackground] = useState(false);
  const [include, setInclude] = useState<string[] | undefined>(undefined);
  const [result, setResult] = useState<Result | null>(null);
  const worker = useRef<Worker | null>(null);
  const loaded = useRef<Worker | null>(null);
  const seq = useRef(0);

  const value = size ? Number(size.text) : 0;
  const widthMm = size?.axis === "w" && value > 0 ? value : undefined;
  const heightMm = size?.axis === "h" && value > 0 ? value : undefined;

  // 파일 하나에 일꾼 하나. 파일을 바꾸면 이 부품이 새로 서면서 앞 계산은 그 자리에서 끝납니다.
  useEffect(() => {
    const w = new Worker(new URL("./drawing.worker.ts", import.meta.url), { type: "module" });
    worker.current = w;
    w.onmessage = ({ data }: MessageEvent<Result>) => {
      if (data.seq !== seq.current) return;
      setResult(data);
      if (data.ok && data.warnings.includes("background-rect")) setHasBackground(true);
    };
    w.onerror = () => setResult({ seq: seq.current, ok: false, code: "worker", message: "파일 읽기 실패, 문의 첨부 가능", layers: [] });
    return () => { w.terminate(); worker.current = null; };
  }, []);

  useEffect(() => {
    const w = worker.current;
    if (!w) return;
    const id = ++seq.current;
    const options = { widthMm, heightMm, thickness, qty: Math.max(1, qty), ignoreBackground, includeLayers: include };
    const post = (r: Request) => { if (worker.current === w) w.postMessage(r); };
    if (loaded.current === w) { post({ seq: id, options }); return; }
    loaded.current = w;
    post({ seq: id, file, options });
  }, [file, widthMm, heightMm, thickness, qty, ignoreBackground, include]);

  const layers = result?.layers ?? [];
  const pickLayers = layers.length > 1;
  const noneOn = pickLayers && layers.every((l) => !l.included);
  const usedLayers = pickLayers ? layers.filter((l) => l.included).map((l) => l.name).join(", ") : "";
  const ok = result?.ok ? result : null;
  const box = ok?.shape.box;
  const tooLarge = ok?.warnings.includes("too-large") ?? false;
  const price = qty > 0 && !tooLarge ? ok?.price ?? null : null;

  useEffect(() => {
    onSummary([
      "도면 커팅",
      `파일: ${file.name}`,
      ok?.sized && box && `크기 ${mm(box.width)} x ${mm(box.height)}mm`,
      `두께 ${thickness}, 수량 ${qty ? `${qty}개` : "미기입"}`,
      ok?.sized && `절단 길이 ${mm(ok.cutLengthMm)}mm, 윤곽 ${ok.outerCount}개, 구멍 ${ok.holes}개`,
      usedLayers && `레이어: ${usedLayers}`,
      hasBackground && ignoreBackground && "배경 네모 제외",
      price ? `예상 견적 ${won(price.total)}(부가세 포함)` : tooLarge && "별도 견적",
    ].filter(Boolean).join("\n"));
  }, [onSummary, file, ok, box, thickness, qty, hasBackground, ignoreBackground, usedLayers, price, tooLarge]);

  const shown = (axis: "w" | "h") => {
    if (size?.axis === axis) return size.text;
    if (!ok?.sized || !box) return "";
    return String(Math.round((axis === "w" ? box.width : box.height) * 10) / 10);
  };
  const onSize = (axis: "w" | "h") => (e: React.ChangeEvent<HTMLInputElement>) => {
    setSize({ axis, text: e.target.value.replace(/[^\d.]/g, "") });
  };

  // 선 굵기는 화면에서 약 1.6px 이 되게 도면 크기에 맞춥니다.
  const unit = box ? Math.max(box.width / 540, box.height / 320) : 1;
  const pad = unit * 20;
  const amount = document.getElementById("acr-upload-amount");

  return (
    <>
      <div className="acr-preview" aria-busy={!result} data-spec="upload.preview">
        {ok && box && (
          <svg role="img" aria-label="윤곽선 미리보기" strokeWidth={unit * 1.6}
            viewBox={`${box.x - pad} ${box.y - pad} ${box.width + 2 * pad} ${box.height + 2 * pad}`}>
            <path className="acr-fill" d={ok.shape.outer + ok.shape.holes} fillRule="evenodd" stroke="none" />
            <path className="acr-outer" d={ok.shape.outer + ok.shape.open} pathLength={1} />
            {ok.shape.holes && <path className="acr-hole" d={ok.shape.holes} pathLength={1} />}
          </svg>
        )}
        {!result && <p className="t-body">윤곽선 추출 중</p>}
        {result && !result.ok && !noneOn && (
          <p className="t-body acr-preview-error" role="alert">
            {result.code === "unsupported-format" ? "자동 계산 제외 형식, 문의 첨부 가능" : result.message}
          </p>
        )}
      </div>
      {children}
      {ok && (
        <>
          <p className="acr-legend t-label" data-spec="upload.legend">
            <span className="is-outer">바깥 윤곽</span>{ok.holes > 0 && <span className="is-hole">구멍</span>}
          </p>
          <div className="acr-upload-inputs">
            <div>
              <label htmlFor="acr-w" className="t-label" data-spec="upload.width">가로 mm</label>
              <input id="acr-w" className="acr-input t-table" inputMode="decimal" value={shown("w")} maxLength={7} onChange={onSize("w")} />
            </div>
            <div>
              <label htmlFor="acr-h" className="t-label" data-spec="upload.height">세로 mm</label>
              <input id="acr-h" className="acr-input t-table" inputMode="decimal" value={shown("h")} maxLength={7} onChange={onSize("h")} />
            </div>
          </div>
        </>
      )}
      {(ok || pickLayers) && amount && createPortal(
        <>
          {pickLayers && (
            <fieldset className="acr-layers t-table" data-spec="upload.layers">
              <legend className="t-label">레이어</legend>
              {layers.map((l) => (
                <label key={l.id}>
                  <input type="checkbox" checked={l.included}
                    onChange={() => setInclude(layers.filter((x) => (x.id === l.id ? !x.included : x.included)).map((x) => x.id))} />
                  <span>{l.name}</span>
                  <span>{mm(l.cutLengthMm)}mm</span>
                </label>
              ))}
            </fieldset>
          )}
          {noneOn && (
            <dl className="acr-sums is-upload t-table">
              <div className="is-total" data-line="합계"><dt className="t-h3">예상 견적</dt><dd className="t-total">레이어 선택</dd></div>
            </dl>
          )}
          {ok && !ok.sized && <p className="acr-need t-body" data-spec="upload.need">완성할 가로 또는 세로를 기입해 주시기 바랍니다.</p>}
          {ok && (ok.warnings.length > 0 || hasBackground) && (
            <ul className="acr-warnings t-body" data-spec="upload.warnings">
              {ok.warnings.filter((w) => w !== "background-rect").map((w) => <li key={w}>{warningText[w]}</li>)}
              {hasBackground && (
                <li>
                  <span>{warningText["background-rect"]}</span>
                  <label>
                    <input type="checkbox" checked={ignoreBackground} onChange={(e) => setIgnoreBackground(e.target.checked)} />
                    <span>배경 네모 빼기</span>
                  </label>
                </li>
              )}
            </ul>
          )}
          {ok?.sized && box && (
            <dl className="acr-sums is-upload t-table" aria-live="polite">
              <div data-spec="upload.fact"><dt>절단 길이</dt><dd>{mm(ok.cutLengthMm)}mm</dd></div>
              <div><dt>윤곽 수</dt><dd>{ok.outerCount}개</dd></div>
              <div><dt>구멍 수</dt><dd>{ok.holes}개</dd></div>
              <div><dt>판 크기</dt><dd>{mm(box.width + margin)} x {mm(box.height + margin)}mm</dd></div>
              {price && [...price.lines].sort((a, b) => lineOrder.indexOf(a.label) - lineOrder.indexOf(b.label)).map((l) => (
                <div key={l.label} data-line={l.label} data-spec="upload.line"><dt>{lineName[l.label] ?? l.label}</dt><dd className="t-price">{won(l.amount)}</dd></div>
              ))}
              {price && <div data-line="부가세"><dt>부가세</dt><dd className="t-price">{won(price.vat)}</dd></div>}
              <div className="is-total" data-line="합계">
                <dt className="t-h3">예상 견적</dt>
                <dd className="t-total" data-spec="upload.total">{price ? won(price.total) : tooLarge ? "별도 견적" : "수량 기입"}</dd>
              </div>
            </dl>
          )}
          {price?.minApplied && <p className="acr-upload-min t-body is-accent">최소 주문 금액 {won(acrylic.minOrder)} 적용</p>}
        </>,
        amount,
      )}
    </>
  );
}
