"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import { acrylic, type Thickness } from "@/config/acrylic";
import { MAX_FILES, MAX_TOTAL_BYTES } from "@/lib/validate";
import { fileProblem, useInquiry } from "./inquiry";
import { pauseRecording } from "./recording";

/** 계산기는 파일을 고른 뒤에야 내려받습니다. */
const DrawingResult = dynamic(() => import("./DrawingResult"), {
  ssr: false,
  loading: () => <div className="acr-preview" aria-busy="true" />,
});

const thicknesses = Object.keys(acrylic.cutting.perMeter) as Thickness[];
const accept = ".ai,.pdf,.svg,.dxf,.dwg,.png,.jpg,.jpeg,.webp";

const line = (part: "letters" | "drawing" | "group", name: string, text: string, files: File[] = []) => ({ id: part, part, name, spec: "", amount: "", text, files });

export default function DrawingQuote() {
  const { add } = useInquiry();
  const [files, setFiles] = useState<File[]>([]);
  const [current, setCurrent] = useState(0);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [thickness, setThickness] = useState<Thickness>("5T");
  const [qty, setQty] = useState("1");
  const summary = useRef("");
  const picker = useRef<HTMLInputElement>(null);
  const file = files[current];
  const onSummary = useCallback((s: string) => { summary.current = s; }, []);

  function take(list: FileList | null) {
    const next = [...(list ?? [])];
    if (!next.length) return;
    pauseRecording();
    const problem = fileProblem(next);
    setError(problem);
    if (problem) return;
    summary.current = "";
    setFiles(next);
    setCurrent(0);
  }

  function send() {
    const plain = ["도면 커팅", file && `파일: ${file.name}`, `두께 ${thickness}, 수량 ${qty || "미기입"}`].filter(Boolean).join("\n");
    add([line("drawing", "도면 커팅", (file && summary.current) || plain, files)]);
  }

  return (
    <section id="upload" className="acr-section has-rule" data-rise>
      <div className="acr-wrap acr-grid">
        <div className="acr-left">
          <h2 className="t-h2" data-spec="upload.title">도면 견적</h2>
          <p className="acr-upload-body t-lead" data-spec="upload.body">도면 또는 일러스트 파일을 첨부해 주시기 바랍니다.</p>
          <p className="acr-upload-types t-body" data-spec="upload.types">
            자동 견적 AI, PDF, SVG, DXF, 사진<br />
            DWG 첨부 가능. {MAX_FILES}개, 합계 {Math.round(MAX_TOTAL_BYTES / 1024 / 1024)}MB 이내.
          </p>
        </div>
        <div className={`acr-right acr-upload-tool ${over ? "is-over" : ""}`} data-clarity-mask="true"
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}>
          <input ref={picker} id="acr-drawing" className="acr-file-input" type="file" multiple accept={accept} aria-label="도면 파일 첨부"
            onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
          {file ? (
            <DrawingResult key={`${current}-${file.name}-${file.size}-${file.lastModified}`} file={file} thickness={thickness}
              qty={Number(qty) || 0} onSummary={onSummary}>
              <div className="acr-preview-bar t-table">
                {files.map((f, i) => (
                  <button key={f.name + i} type="button" aria-pressed={i === current}
                    onClick={() => { summary.current = ""; setCurrent(i); }}>{f.name}</button>
                ))}
                <button type="button" className="acr-change" onClick={() => picker.current?.click()}>파일 변경</button>
              </div>
            </DrawingResult>
          ) : (
            <label htmlFor="acr-drawing" className="acr-drop t-button" data-spec="upload.area">파일 첨부</label>
          )}
          {error && <p className="acr-error t-body" role="alert">{error}</p>}
          <div className="acr-upload-inputs is-settings">
            <div>
              <label htmlFor="acr-cut-thickness" className="t-label" data-spec="upload.thickness">두께</label>
              <select id="acr-cut-thickness" className="acr-input t-table" value={thickness} onChange={(e) => setThickness(e.target.value as Thickness)}>
                {thicknesses.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="acr-cut-qty" className="t-label" data-spec="upload.count">수량</label>
              <input id="acr-cut-qty" className="acr-input t-table" inputMode="numeric" value={qty} maxLength={5}
                onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} />
            </div>
          </div>
          <div id="acr-upload-amount" className="acr-upload-amount" />
          <div className="acr-upload-send">
            <button type="button" className="acr-button" data-spec="upload.cta" onClick={send}>견적 문의</button>
            <p className="t-body" data-spec="upload.local">계산은 화면 안에서 처리, 파일은 문의 접수 시에만 전송</p>
          </div>
        </div>
      </div>
    </section>
  );
}
