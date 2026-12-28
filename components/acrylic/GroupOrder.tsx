"use client";

import { useState } from "react";
import { acrylic } from "@/config/acrylic";
import { won } from "./company";
import FileField from "./FileField";
import { fileProblem, useInquiry } from "./inquiry";

const { rows, feeRows, tiers } = acrylic.signs;
const kinds = feeRows.map((i) => `${rows[i][0]} ${rows[i][1]}`);
const [, exampleSpec, one, , , hundred] = rows[0];

const line = (part: "letters" | "drawing" | "group", name: string, text: string, files: File[] = []) => ({ id: part, part, name, spec: "", amount: "", text, files });

export default function GroupOrder() {
  const { add } = useInquiry();
  const [form, setForm] = useState({ building: "", blocks: "", floors: "", kind: "" });
  const [photos, setPhotos] = useState<File[]>([]);
  const [error, setError] = useState("");
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  function send() {
    add([line("group", "단체 주문", [
      "단체 주문",
      form.building && `건물 이름: ${form.building}`,
      form.blocks && `동 수: ${form.blocks}`,
      form.floors && `층수: ${form.floors}`,
      form.kind && `표지판 종류: ${form.kind}`,
      photos.length > 0 && `현장 사진 ${photos.length}장`,
    ].filter(Boolean).join("\n"), photos)]);
  }

  return (
    <section id="group" className="acr-section has-rule" data-rise>
      <div className="acr-wrap acr-grid">
        <div className="acr-left">
          <h2 className="t-h2" data-spec="group.title">아파트와 학교<br />단체 주문</h2>
          <p className="acr-group-body t-lead" data-spec="group.body">동, 층, 호실 표지판 일괄 제작</p>
          <p className="acr-group-example t-body" data-spec="group.example">
            {exampleSpec.split(" ")[0]} 호실 표지판 1개 {won(one)}, {parseInt(tiers[3])}개 이상 개당 {won(hundred)}
          </p>
        </div>
        <div className="acr-right acr-fields">
          <div className="acr-field" data-spec="group.field1">
            <label htmlFor="acr-building" className="t-label">건물 이름</label>
            <input id="acr-building" className="acr-input t-table" value={form.building} maxLength={60} onChange={set("building")} />
          </div>
          <div className="acr-field" data-spec="group.field2">
            <label htmlFor="acr-blocks" className="t-label">동 수</label>
            <input id="acr-blocks" className="acr-input t-table" inputMode="numeric" value={form.blocks} maxLength={10} onChange={set("blocks")} />
          </div>
          <div className="acr-field" data-spec="group.field3">
            <label htmlFor="acr-floors" className="t-label">층수</label>
            <input id="acr-floors" className="acr-input t-table" inputMode="numeric" value={form.floors} maxLength={10} onChange={set("floors")} />
          </div>
          <div className="acr-field" data-spec="group.field4">
            <label htmlFor="acr-kind" className="t-label">표지판 종류</label>
            <select id="acr-kind" className="acr-input t-table" value={form.kind} onChange={set("kind")}>
              <option value="">선택</option>
              {kinds.map((k) => <option key={k}>{k}</option>)}
            </select>
          </div>
          <FileField id="acr-photos" label="현장 사진" spec="group.field5" accept="image/*" files={photos}
            onAdd={(list) => {
              const next = [...photos, ...list], problem = fileProblem(next);
              setError(problem);
              if (!problem) setPhotos(next);
            }}
            onRemove={(f) => setPhotos((p) => p.filter((x) => x !== f))} />
          {error && <p className="acr-error t-body" role="alert">{error}</p>}
          <button type="button" className="acr-button is-wide acr-group-cta" data-spec="group.cta" onClick={send}>단체 견적 문의</button>
        </div>
      </div>
    </section>
  );
}
