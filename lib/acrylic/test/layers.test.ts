import { test } from "node:test";
import assert from "node:assert/strict";
import { quoteFromFile, vectorFromFile, requote } from "../index.ts";
import { opts, tinyXml } from "./helper.ts";

const readers = { xml: tinyXml };
function fixture(type: string, names: string[]) {
  const [a, b, c] = names;
  if (type === "svg") return new File(['<svg width="100mm" viewBox="0 0 100 100">' +
    '<g id="' + a + '"><rect width="10" height="10"/></g>' +
    '<g id="dim1" inkscape:label="' + b + '"><path d="M0 0H20"/><text/><text/></g>' +
    '<g id="' + c + '"><path d="M0 0H30"/></g></svg>'], "test.svg");
  if (type === "dxf") return new File([["9", "$INSUNITS", "70", "4", ...names.flatMap((n, i) =>
    ["0", "LINE", "8", n, "10", "0", "20", "0", "11", String([40, 20, 30][i]), "21", "0"]),
    "0", "TEXT", "8", b, "0", "TEXT", "8", b, "0", "EOF"].join("\n")], "test.dxf");
  const s = "/OC /a BDC 0 0 10 10 re S /OC /b BDC 0 0 m 20 0 l S (a) Tj (b) Tj EMC EMC /OC /c BDC 0 0 m 30 0 l S EMC";
  return new File(["%PDF-1.7\n1 0 obj <</Type/Page/UserUnit " + 72 / 25.4 +
    " /Resources<</Properties<</a 2 0 R/b 3 0 R/c 4 0 R>>>>/Contents 5 0 R>>endobj\n" +
    names.map((n, i) => (i + 2) + " 0 obj <</Type/OCG/Name <FEFF" + Array.from(n, ch => ch.charCodeAt(0).toString(16).padStart(4, "0")).join("") + ">>>endobj\n").join("") +
    "5 0 obj <</Length " + s.length + ">>stream\n" + s + "\nendstream\nendobj"], "test.pdf");
}
for (const type of ["pdf", "svg", "dxf"]) {
  test(type + " select, warnings and requote", async () => {
    const file = fixture(type, ["재단", "치수", "조립 그림"]);
    const d = await vectorFromFile(file, readers);
    assert.deepEqual(d.layers.map(l => l.name), ["재단", "치수", "조립 그림"]);
    assert.deepEqual(d.layers.map(l => l.included), [true, false, false]);
    const q = requote(d, opts);
    assert.ok(q.ok);
    assert.equal(Math.round(q.measure.cutLengthMm), 40);
    assert.deepEqual(q.warnings, ["layers-skipped"]);
    assert.equal(q.geometry.contours[0].layerId, d.layers[0].id);
    const options = { ...opts, includeLayers: [d.layers[1].id], qty: 80, thickness: "5T" as const };
    const r = requote(d, options);
    assert.ok(r.ok);
    assert.equal(Math.round(r.measure.cutLengthMm), 20);
    assert.equal(r.geometry.contours[0].kind, "open");
    assert.deepEqual(r.warnings.sort(), ["layers-skipped", "text-not-outlined"]);
    assert.deepEqual(requote(d, { ...options, widthMm: 50 }), await quoteFromFile(file, { ...options, widthMm: 50 }, readers));
  });
  test(type + " no cut and fallback", async () => {
    const q = await quoteFromFile(fixture(type, ["본체", "치수", "새김"]), opts, readers);
    assert.ok(q.ok);
    assert.deepEqual(q.layers.map(l => l.included), [true, false, true]);
    const d = await vectorFromFile(fixture(type, ["안내", "치수", "조립"]), readers);
    assert.ok(d.layers.every(l => l.included));
  });
}

test("illustrator escapes and contour kind after deduplication", async () => {
  const file = new File(['<svg width="100mm" viewBox="0 0 100 100"><g id="_xAC00__x5F_cut"><path d="M0 0H100V100H0Z M0 0H100V100H0Z"/><circle cx="50" cy="50" r="5"/></g></svg>'], "test.svg");
  const q = await quoteFromFile(file, opts, readers);
  assert.ok(q.ok);
  assert.equal(q.layers[0].name, "가_cut");
  assert.deepEqual(q.geometry.contours.map(c => c.kind), ["outer", "hole"]);
});

test("SVG clipping keeps crossing lines and removes outside lines", async () => {
  const file = new File(['<svg width="100mm" viewBox="0 0 100 100"><defs><clipPath id="r"><rect width="10" height="10"/></clipPath></defs><g clip-path="url(#r)"><path d="M20 20H40 M-5 5H15 M1 1H4 M1 2H15"/></g></svg>'], "test.svg");
  const q = await quoteFromFile(file, opts, readers);
  assert.ok(q.ok);
  assert.equal(q.measure.cutLengthMm, 37);
  assert.equal(q.warnings.filter(w => w === "clipped").length, 1);
});

test("Illustrator empty cut group on the first artboard and cut paths on the next", async () => {
  const head = "/Resources<</Properties<</A 4 0 R/B 5 0 R>>>>/MediaBox[0 0 200 200]";
  const pdf = "%PDF-1.7\n1 0 obj <</Type/Catalog/OCProperties<</OCGs[4 0 R 5 0 R]>>/Pages 2 0 R>> endobj\n" +
    "2 0 obj <</Type/Pages/Kids[3 0 R 6 0 R]>> endobj\n" +
    "3 0 obj <</Type/Page " + head + "/Contents 7 0 R>> endobj\n" +
    "4 0 obj <</Type/OCG/Name (guide)>> endobj\n5 0 obj <</Type/OCG/Name (cut)>> endobj\n" +
    "6 0 obj <</Type/Page " + head + "/Contents 8 0 R>> endobj\n" +
    "7 0 obj <<>>stream\n/OC /A BDC 1 2 3 4 re S EMC /OC /B BDC EMC\nendstream\nendobj\n" +
    "8 0 obj <<>>stream\n/OC /B BDC 0 0 72 72 re S EMC\nendstream\nendobj";
  const drawing = await vectorFromFile(new File([pdf], "two.ai"));
  const q = requote(drawing, opts);
  assert.ok(q.ok);
  assert.equal(q.page, 2);
  assert.ok(Math.abs(q.measure.cutLengthMm - 101.6) < 1e-6);
  assert.deepEqual(q.pages.map(p => p.hasContours), [false, true]);
  assert.deepEqual(q.layers.map(l => l.name), ["cut"]);

  // An explicit page overrides the default, even when its cut group is empty.
  const first = requote(drawing, { ...opts, page: 1 });
  assert.ok(!first.ok && first.code === "no-contours");
  assert.equal(first.page, 1);
  assert.equal(first.pageCount, 2);
  assert.ok(first.warnings.includes("other-pages"));
  assert.deepEqual(first.layers.map(l => l.contours), [1, 0]);
  const guide = requote(drawing, { ...opts, page: 1, includeLayers: ["@4"] });
  assert.ok(guide.ok);
  assert.ok(Math.abs(guide.measure.cutLengthMm - 14 * 25.4 / 72) < 1e-6);
});
