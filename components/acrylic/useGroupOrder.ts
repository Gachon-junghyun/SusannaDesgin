"use client";

import { useState } from "react";
import { acrylic } from "@/config/acrylic";
import { won } from "./company";
import { fileProblem, useInquiry } from "./inquiry";
import { qtyOf } from "./qty";
import { pauseRecording } from "./recording";
import { signRows, signSum } from "./useSigns";

const { feeRows } = acrylic.signs;
/** 단체 주문에서 고르는 표지판 종류. 단가표의 표지판 줄에서 옵니다 */
export const groupKinds = feeRows.map((i) => `${signRows[i].name} ${signRows[i].spec}`);

/** 단체 주문의 상태. 처음 값은 호실 표지판 100개입니다. `send` 를 부르면 문의에 담습니다. */
export function useGroupOrder() {
  const { add } = useInquiry();
  const [form, setForm] = useState({ building: "", blocks: "", floors: "", kind: groupKinds[0] });
  const [qtyText, setQty] = useState("100");
  const [photos, setPhotos] = useState<File[]>([]);
  const [error, setError] = useState("");
  const qty = qtyOf(qtyText), at = Math.max(0, groupKinds.indexOf(form.kind)), row = feeRows[at], sum = signSum(row, qty);

  return {
    form, setForm,
    set: (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v })),
    kinds: groupKinds, item: signRows[row], qtyText, setQty, qty, sum,
    photos, error,
    addPhotos: (list: FileList | null) => {
      pauseRecording();
      const next = [...photos, ...(list ?? [])], problem = fileProblem(next);
      setError(problem);
      if (!problem) setPhotos(next);
    },
    removePhoto: (f: File) => setPhotos((p) => p.filter((x) => x !== f)),
    canSend: sum != null,
    send: () => {
      if (!sum) return;
      const amount = sum.manual ? "별도 견적" : won(sum.total);
      const place = [form.building, form.blocks && `${form.blocks}개 동`, form.floors && `${form.floors}개 층`].filter(Boolean).join(", ");
      add([{
        id: "group", part: "group", name: "단체 주문", amount, files: photos,
        spec: [`${signRows[row].name} ${signRows[row].spec}, ${qty}개`, place].filter(Boolean).join(", "),
        text: [
          "단체 주문",
          form.building && `건물 이름: ${form.building}`,
          form.blocks && `동 수: ${form.blocks}`,
          form.floors && `층수: ${form.floors}`,
          `표지판 종류: ${form.kind}`,
          `수량 ${qty}개${sum.unit == null ? "" : `, 개당 ${won(sum.unit)}`}`,
          photos.length > 0 && `현장 사진 ${photos.length}장`,
          sum.manual ? amount : `합계 ${amount}(부가세 포함)`,
        ].filter(Boolean).join("\n"),
      }]);
    },
  };
}
