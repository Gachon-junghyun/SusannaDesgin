"use client";

import { useState } from "react";
import { acrylic } from "@/config/acrylic";
import { site } from "@/config/site";
import { won } from "./company";
import { useInquiry } from "./inquiry";
import { countLetters, letterTotal, type LetterThickness } from "./letters";
import { qtyOf } from "./qty";

export const letterThicknesses: LetterThickness[] = ["5T", "10T"];
export const letterHeights = acrylic.letters.heights;

/** 아크릴 글자 주문의 상태. 처음 값은 회사 이름 여섯 자, 10T, 200mm, 1벌입니다. */
export function useLetters() {
  const { add } = useInquiry();
  const [text, setText] = useState<string>(site.name);
  const [thickness, setThickness] = useState<LetterThickness>("10T");
  const [height, setHeight] = useState<number>(200);
  const [qtyText, setQty] = useState("1");
  const qty = qtyOf(qtyText), word = text.trim(), count = countLetters(text);
  /** 두께만 바꾼 값을 나란히 보일 때: `totalOf("5T")` */
  const totalOf = (t: LetterThickness) => (qty == null || !word ? null : letterTotal(text, t, height, qty));
  const sum = totalOf(thickness), canSend = Boolean(word) && qty != null;

  return {
    text, setText, thickness, setThickness, height, setHeight, qtyText, setQty, qty,
    thicknesses: letterThicknesses, heights: letterHeights,
    hangul: count.hangul, latin: count.latin,
    /** 단가표로 셀 수 없는 글자(그림 글자, 한자 등). 있으면 금액이 없습니다 */
    unsupported: count.unsupported,
    /** 고른 두께와 높이의 한글 1자 단가 */
    unit: acrylic.letters[thickness][letterHeights.findIndex((h) => h === height)],
    /** 글자가 비었거나 수량이 잘못됐거나 단가표에 없는 글자가 있으면 null */
    sum, totalOf, canSend,
    /** 두께를 넘기면 그 두께로 담습니다 */
    send: (t: LetterThickness = thickness) => {
      if (!canSend) return;
      const s = totalOf(t), amount = s ? won(s.total) : "별도 견적";
      add([{
        id: `letters:${word}|${t}|${height}`, part: "letters", name: "아크릴 글자", files: [], amount,
        spec: `${word}, ${t}, 높이 ${height}mm, ${qty}벌`,
        text: [
          "아크릴 글자", `글자: ${word}`, `두께 ${t}, 글자 높이 ${height}mm, 수량 ${qty}벌`,
          s && `한글 ${s.hangul}자, 영문 및 숫자 ${s.latin}자`,
          s ? `합계 ${amount}(부가세 포함)` : amount,
        ].filter(Boolean).join("\n"),
      }]);
    },
  };
}
