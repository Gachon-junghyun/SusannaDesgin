import { acrylic } from "@/config/acrylic";
import { letterQuote } from "@/lib/acrylic/pricing";

export { countLetters } from "@/lib/acrylic/pricing";

export type LetterThickness = "5T" | "10T";

/**
 * 글자 총액. `qty` 는 같은 글자를 몇 벌 만드는가입니다. 글자 값은 `letterQuote` 가 정하고, 주문당 기본 작업비와 최소 주문, 부가세는 여기서 더합니다.
 * 글자 세기도 `letterQuote` 가 합니다: 한글은 한글 단가, 영문과 숫자, 흔한 문장부호는 영문 단가, 띄어쓰기와 안 보이는 글자는 빼고.
 * `letterQuote` 의 합계에는 기본 작업비가 없어 그 합계를 그대로 쓰면 단가표 문구와 어긋납니다.
 */
export function letterTotal(text: string, thickness: LetterThickness, heightMm: number, qty = 1) {
  const quote = letterQuote({ text, thickness, heightMm });
  // 단가표로 셀 수 없는 글자(그림 글자, 한자 등)가 하나라도 있으면 금액을 내지 않습니다
  if (!quote.ok || !quote.quotable) return null;
  const letters = quote.lines.filter((l) => l.unit === "자").reduce((n, l) => n + l.amount, 0) * qty;
  const subtotal = letters + acrylic.baseFee;
  const supply = Math.max(subtotal, acrylic.minOrder);
  const vat = Math.round(supply * acrylic.vat);
  return { hangul: quote.hangul, latin: quote.latin, letters, baseFee: acrylic.baseFee, gap: supply - subtotal, supply, vat, total: supply + vat, minApplied: supply > subtotal };
}
