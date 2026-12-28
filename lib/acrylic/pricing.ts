import { acrylic, messages, type Thickness } from "../../config/acrylic.ts";

export type Failure = { ok: false; quotable: false; code: keyof typeof messages; message: string };
export function failure(code: Failure["code"]): Failure {
  return { ok: false, quotable: false, code, message: messages[code] };
}

export type Line = { label: string; qty: number; unit: string; unitPrice: number; amount: number };
export type Price = {
  ok: true; quotable: boolean; lines: Line[]; supply: number; vat: number; total: number;
  minApplied: boolean; notes: string[];
};

function line(label: string, qty: number, unit: string, unitPrice: number): Line {
  return { label, qty, unit, unitPrice, amount: Math.round(qty * unitPrice + 1e-9) };
}

function invoice(lines: Line[], notes: string[] = []): Price | Failure {
  const subtotal = lines.reduce((n, item) => n + item.amount, 0);
  const supply = Math.max(subtotal, acrylic.minOrder);
  const minApplied = supply > subtotal;
  if (minApplied) lines.push(line("최소 주문 차액", 1, "건", supply - subtotal));
  const vat = Math.round(supply * acrylic.vat);
  const total = supply + vat;
  if (!Number.isSafeInteger(total)) return failure("invalid-input");
  return { ok: true, quotable: true, lines, supply, vat, total, minApplied, notes };
}

export function validQty(qty: number) {
  return Number.isSafeInteger(qty) && qty > 0;
}

export function countLetters(text: string) {
  let hangul = 0, latin = 0;
  const unsupported = new Set<string>();
  // Remove invisible separators before NFC so split jamo still form a syllable.
  const visible = text.replace(/[\p{Default_Ignorable_Code_Point}\p{Cc}\p{Cf}]/gu, "").normalize("NFC");
  for (const c of visible) {
    if (/\s/u.test(c)) continue;
    if (/\p{Script=Hangul}/u.test(c)) hangul++;
    else if (/^[a-zA-Z0-9.,!?:;'“”‘’"()[\]{}…·&%#@/\\_+\-]$/u.test(c)) latin++;
    else unsupported.add(c);
  }
  return { hangul, latin, unsupported: [...unsupported] };
}

export type LetterOptions = {
  thickness: Exclude<Thickness, "3T">; heightMm: number;
} & ({ text: string } | { hangul: number; latin: number });

export function letterQuote(input: LetterOptions) {
  const { thickness, heightMm } = input;
  const { hangul, latin, unsupported } = "text" in input
    ? countLetters(input.text)
    : { hangul: input.hangul, latin: input.latin, unsupported: [] };
  const result = priceLetters({ thickness, heightMm, hangul, latin });
  const counts = { hangul, latin, unsupported };
  if (!result.ok) return { ...result, ...counts };
  return { ...result, ...counts, quotable: unsupported.length === 0 };
}

function priceLetters({ thickness, heightMm, hangul, latin }: {
  thickness: Exclude<Thickness, "3T">; heightMm: number; hangul: number; latin: number;
}) {
  const { heights, rounding, latinRatio, unit } = acrylic.letters;
  const prices = acrylic.letters[thickness];
  if (!Array.isArray(prices) || !Number.isFinite(heightMm) || heightMm <= 0 ||
    ![hangul, latin].every(n => n === 0 || validQty(n)) || !validQty(hangul + latin))
    return failure("invalid-input");
  const i = heights.findIndex(h => h >= heightMm);
  if (i < 0) return failure("manual-quote");
  const raw = !i ? prices[0] : prices[i - 1] +
    (prices[i] - prices[i - 1]) * (heightMm - heights[i - 1]) / (heights[i] - heights[i - 1]);
  const price = Math.ceil(raw / rounding) * rounding;
  const lines = [];
  if (hangul) lines.push(line("한글", hangul, "자", price));
  if (latin) lines.push(line("영문 및 숫자", latin, "자", Math.round(price * latinRatio / rounding) * rounding));
  return invoice(lines, [unit]);
}

export function signQuote({ rowIndex, qty }: { rowIndex: number; qty: number }) {
  const { rows, minimums, tiers, feeRows } = acrylic.signs;
  const row = rows[rowIndex];
  if (!Number.isInteger(rowIndex) || !row || !validQty(qty) || qty < minimums[rowIndex])
    return failure("invalid-input");
  const [name, spec, ...rates] = row;
  const rate = rates[tiers.findLastIndex(t => qty >= parseInt(t))];
  if (rate == null) return failure("manual-quote");
  const lines = [line(name + " " + spec, qty, "개", rate)];
  if (feeRows.includes(rowIndex)) lines.push(line("기본비", 1, "건", acrylic.baseFee));
  return invoice(lines);
}

export function cuttingQuote({ thickness, cutLengthMmPerPiece, plateWmm, plateHmm, qty }: {
  thickness: Thickness; cutLengthMmPerPiece: number; plateWmm: number; plateHmm: number; qty: number;
}) {
  const c = acrylic.cutting;
  if (!validQty(qty) || !Object.hasOwn(c.perMeter, thickness) || cutLengthMmPerPiece <= 0 ||
    ![cutLengthMmPerPiece, plateWmm, plateHmm].every(n => Number.isFinite(n) && n >= 0))
    return failure("invalid-input");
  const margin = 2 * c.marginMm;
  const area = (plateWmm + margin) * (plateHmm + margin) * qty / 1e6;
  return invoice([
    line("기본비", 1, "건", c.baseFee),
    line("레이저 절단", cutLengthMmPerPiece * qty / 1000, "m", c.perMeter[thickness][+(qty >= c.bulkQty)]),
    line("아크릴 판재", area, "m²", c.platePerM2[thickness]),
  ], [c.plateRule]);
}
