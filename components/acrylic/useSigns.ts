"use client";

import { useState } from "react";
import { acrylic } from "@/config/acrylic";
import { signQuote } from "@/lib/acrylic/pricing";
import { won } from "./company";
import { useInquiry } from "./inquiry";
import { qtyOf } from "./qty";

const { rows, tiers, minimums } = acrylic.signs;
const starts = tiers.map((t) => parseInt(t));

export const signRows = rows.map(([name, spec, ...prices], i) => ({ name, spec, prices, min: minimums[i] }));

/** 표지판 한 줄의 셈. 화면의 줄 이름은 단가표와 같은 말로 바꿉니다 */
export function signSum(row: number, qty: number | null) {
  if (qty == null || qty < minimums[row]) return null;
  const tier = starts.findLastIndex((n) => qty >= n), unit = signRows[row].prices[tier];
  const quote = signQuote({ rowIndex: row, qty });
  const pick = (label: string) => (quote.ok ? quote.lines.find((l) => l.label === label)?.amount ?? 0 : 0);
  return {
    tier, unit,
    /** 이 수량 구간은 단가가 없어 사람이 견적합니다 */
    manual: !quote.ok,
    goods: unit == null ? 0 : unit * qty, baseFee: pick("기본비"), gap: pick("최소 주문 차액"),
    vat: quote.ok ? quote.vat : 0, total: quote.ok ? quote.total : 0, minApplied: quote.ok && quote.minApplied,
  };
}

/** 표지판, 현판, 명패 주문의 상태. 처음 값은 호실 표지판 10개입니다. */
export function useSigns() {
  const { add } = useInquiry();
  const [row, setRow] = useState(0);
  const [qtyText, setQty] = useState("10");
  const qty = qtyOf(qtyText), item = signRows[row], sum = signSum(row, qty);

  return {
    row, setRow, rows: signRows, item, qtyText, setQty, qty,
    /** 수량 구간별 단가. 지금 구간은 on */
    tiers: tiers.map((label, i) => ({ label, price: item.prices[i], on: sum?.tier === i })),
    /** 수량이 잘못됐거나 최소 수량보다 적으면 null */
    sum,
    canSend: sum != null,
    send: () => {
      if (!sum) return;
      const amount = sum.manual ? "별도 견적" : won(sum.total);
      add([{
        id: `signs:${row}`, part: "signs", name: item.name, spec: `${item.spec}, ${qty}개`, amount, files: [],
        text: [item.name, `규격 ${item.spec}`, `수량 ${qty}개${sum.unit == null ? "" : `, 개당 ${won(sum.unit)}`}`, sum.manual ? amount : `합계 ${amount}(부가세 포함)`].join("\n"),
      }]);
    },
  };
}
