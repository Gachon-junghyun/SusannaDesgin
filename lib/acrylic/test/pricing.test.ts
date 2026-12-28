import { test } from "node:test";
import assert from "node:assert/strict";
import { acrylic } from "../../../config/acrylic.ts";
import { cuttingQuote, letterQuote, signQuote } from "../index.ts";
import { svg } from "./helper.ts";

test("100 squares, aggregate area and distance, VAT rounded to won", async () => {
  const result = await svg('<rect width="100" height="100"/>', { qty: 100 });
  const p = result.price;
  // Hand calculation: 40 m and 106 × 106 × 100 mm², plus one setup.
  const { baseFee, perMeter, platePerM2 } = acrylic.cutting;
  const cut = 40 * perMeter["3T"][1], plate = Math.round(1.1236 * platePerM2["3T"]);
  const supply = baseFee + cut + plate, vat = Math.round(supply * acrylic.vat);
  assert.deepEqual(p.lines.map(l => l.amount), [baseFee, cut, plate]);
  assert.deepEqual([p.supply, p.vat, p.total, p.minApplied], [supply, vat, supply + vat, false]);
  assert.deepEqual(p, cuttingQuote({ thickness: "3T", qty: 100, plateWmm: 100, plateHmm: 100, cutLengthMmPerPiece: 400 }));
});

test("minimum is applied before VAT, lines add up, 49 vs 50", () => {
  const spec = { thickness: "5T", plateWmm: 10, plateHmm: 10, cutLengthMmPerPiece: 40 } as const;
  const p = cuttingQuote({ ...spec, qty: 1 });
  assert.ok(p.ok && p.minApplied);
  assert.equal(p.supply, acrylic.minOrder);
  assert.equal(p.total, p.supply + Math.round(p.supply * acrylic.vat));
  assert.equal(p.lines.reduce((s, l) => s + l.amount, 0), p.supply);
  for (const qty of [49, 50]) {
    const p = cuttingQuote({ ...spec, qty });
    assert.ok(p.ok);
    assert.equal(p.lines[1].unitPrice, acrylic.cutting.perMeter["5T"][+(qty === 50)]);
  }
});

test("letter interpolation before Latin discount, minimum height, manual quote", () => {
  const spec = { thickness: "5T", hangul: 1, latin: 1 } as const;
  const p = letterQuote({ ...spec, heightMm: 125 });
  assert.ok(p.ok);
  const step = acrylic.letters.rounding;
  assert.deepEqual(p.lines.map(l => l.unitPrice), [33 * step, 26 * step, acrylic.minOrder - 59 * step]);
  const low = letterQuote({ ...spec, heightMm: 45 });
  assert.ok(low.ok);
  assert.equal(low.lines[0].unitPrice, acrylic.letters["5T"][0]);
  const high = letterQuote({ ...spec, heightMm: 401 });
  assert.ok(!high.ok && high.code === "manual-quote");
  const exact = letterQuote({ ...spec, thickness: "10T", heightMm: 400 });
  assert.ok(exact.ok);
  assert.equal(exact.lines[0].unitPrice, acrylic.letters["10T"][4]);
});

test("sign tiers, no setup on plaques, unavailable tier, minimum quantity", () => {
  for (const [i, qty] of [1, 10, 50, 100].entries()) {
    const p = signQuote({ rowIndex: 0, qty });
    assert.ok(p.ok);
    assert.equal(p.lines[0].unitPrice, acrylic.signs.rows[0][i + 2]);
    assert.equal(p.lines[1].amount, acrylic.baseFee);
  }
  const plaque = signQuote({ rowIndex: 4, qty: 50 });
  assert.ok(plaque.ok && plaque.lines.length === 1);
  const missing = signQuote({ rowIndex: 5, qty: 100 });
  assert.ok(!missing.ok && missing.code === "manual-quote");
  assert.ok(!signQuote({ rowIndex: 6, qty: 1 }).ok);
  assert.ok(!signQuote({ rowIndex: 0, qty: 2.5 }).ok);
});
