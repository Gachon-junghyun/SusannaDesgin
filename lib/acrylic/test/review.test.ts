import { test } from "node:test";
import assert from "node:assert/strict";
import { letterQuote, quoteFromFile, requote, vectorFromFile } from "../index.ts";
import { svg, tinyXml } from "./helper.ts";

const batch = { thickness: "5T", qty: 100 } as const;
const square = '<rect width="10" height="10"/>';
const readers = { xml: tinyXml };

function pdf(body: string, box = "/MediaBox [0 0 100 100]", name = "sample.pdf", second = "") {
  const content = (id: number, data: string) =>
    id + " 0 obj <</Length " + data.length + ">>stream\n" + data + "\nendstream\nendobj\n";
  const page = (id: number) => id + " 0 obj <</Type/Page/Parent 2 0 R/UserUnit " + 72 / 25.4 + " /Contents " + (id + 1) + " 0 R>>endobj\n";
  return new File(["%PDF-1.7\n1 0 obj <</Type/Catalog/Pages 2 0 R>>endobj\n" +
    "2 0 obj <</Type/Pages" + box + "/Kids[3 0 R " + (second ? "5 0 R" : "") + "]/Count " + (second ? 2 : 1) + ">>endobj\n" +
    page(3) + content(4, body) + (second ? page(5) + content(6, second) : "")], name);
}

test("1 symbol use takes the viewport of the instance", async () => {
  const q = await svg('<defs><symbol id="s" viewBox="0 0 10 10">' + square +
    '</symbol></defs><use href="#s" width="100mm" height="100mm"/>', batch);
  assert.equal(q.price.total, 170797);
  assert.equal(q.measure.cutLengthMm, 400);
});
test("1 nested svg uses local percentages and nonuniform aspect ratio", async () => {
  const q = await svg('<svg x="5" y="7" width="80%" height="40" viewBox="2 3 10 10" preserveAspectRatio="none">' +
    '<rect x="2" y="3" width="100%" height="100%"/></svg>');
  assert.deepEqual(q.measure.bbox, { x: 5, y: 7, width: 80, height: 40 });
});
test("1 use on svg overrides its dimensions with centred meet", async () => {
  const q = await svg('<defs><svg id="s" width="20" height="10" viewBox="0 0 10 10">' + square +
    '</svg></defs><use href="#s" width="100" height="60"/>');
  assert.deepEqual(q.measure.bbox, { x: 20, y: 0, width: 60, height: 60 });
});
for (const box of ["/MediaBox [0 0 100 100]", "/MediaBox [0 0 400 400]/CropBox [0 0 100 100]"]) {
  test("2 board " + box, async () => {
    const q = await quoteFromFile(pdf("0 0 100 100 re S 120 0 100 100 re S", box), batch);
    assert.ok(q.ok);
    assert.equal(q.price.total, 170797);
    assert.equal(q.quotable, true);
  });
}
test("2 page boundary tolerance in mm after UserUnit", async () => {
  const q = await quoteFromFile(pdf("-0.09 -0.09 100.18 100.18 re S -0.11 0 m -0.11 100 l S"), batch);
  assert.ok(q.ok);
  assert.ok(Math.abs(q.measure.cutLengthMm - 400.72) < 1e-6);
  assert.equal(q.quotable, true);
});
test("3 off and frozen DXF layers do not contribute to warnings or price", async () => {
  const file = new File([("0 SECTION 2 HEADER 9 $INSUNITS 70 4 0 ENDSEC " +
    "0 SECTION 2 TABLES 0 TABLE 2 LAYER 0 LAYER 2 Off 62 -7 0 LAYER 2 Frozen 70 5 0 ENDTAB 0 ENDSEC " +
    "0 SECTION 2 ENTITIES 0 CIRCLE 8 Main 10 50 20 50 40 50 0 LINE 8 OFF 10 0 20 0 11 200 21 200 " +
    "0 CIRCLE 8 Frozen 10 0 20 0 40 10 0 TEXT 8 Off 0 ENDSEC 0 EOF").split(" ").join("\n")], "layers.dxf");
  const q = await quoteFromFile(file, batch);
  assert.ok(q.ok);
  assert.equal(q.price.total, 157577);
  assert.deepEqual(q.warnings, ["layers-skipped"]);
});
for (const op of ["S", "s", "B", "b", "f", "B*", "b*", "f*"]) {
  test("4 paint before clipping " + op, async () => {
    const q = await quoteFromFile(pdf("0 0 20 20 re W " + op + " 5 5 5 5 re S 30 30 10 10 re S"), batch);
    assert.ok(q.ok);
    assert.ok(Math.abs(q.measure.cutLengthMm - 100) < 1e-6);
  });
}
test("5 hidden paint and ancestor opacity, visible fill or stroke retained", async () => {
  const q = await svg('<style>.zero{opacity:0}</style><g opacity="0"><rect width="80" height="80" opacity="1"/></g>' +
    '<g class="zero"><text/><path d="M0 0H45"/></g><path display="none" d="M0 0H46"/>' +
    '<path visibility="hidden" d="M0 0H47"/><path style="stroke:red;stroke-opacity:0;fill:none" d="M0 0H48"/>' +
    '<path opacity="0%" d="M0 0H49"/><path fill-opacity="0" d="M0 0H50"/>' +
    '<rect width="10" height="10" stroke-opacity="0"/><path fill="none" stroke="red" d="M20 20H30"/>');
  assert.equal(q.measure.cutLengthMm, 50);
  assert.deepEqual(q.warnings, []);
});
test("6 count repeated paths before deduplication", async () => {
  const file = new File(['<svg width="100mm"><defs><path id="s" d="M0 0H1"/></defs>' +
    '<use href="#s"/>'.repeat(5001) + '</svg>'], "many.svg");
  await assert.rejects(vectorFromFile(file, readers), { code: "too-complex" });
});
test("6 shared point budget across clipped SVG uses", async () => {
  const file = new File(['<svg width="100mm"><defs><clipPath id="c">' + square +
    '</clipPath><circle id="s" cx="500" r="50"/></defs><g clip-path="url(#c)">' +
    '<use href="#s"/>'.repeat(2000) + '</g></svg>'], "many.svg");
  const q = await quoteFromFile(file, batch, readers);
  assert.ok(!q.ok && q.code === "too-complex");
});
test("6 unpainted PDF operators still use the drawing budget", async () => {
  const q = await quoteFromFile(pdf("n ".repeat(100001) + "0 0 10 10 re S"), batch);
  assert.ok(!q.ok && q.code === "too-complex");
});
for (const name of ["pages.pdf", "pages.ai"]) test("7 first page and page count " + name, async () => {
  const f = pdf("0 0 10 10 re S", "/MediaBox [0 0 100 100]", name, "0 0 50 50 re S");
  const q = await quoteFromFile(f, batch);
  assert.ok(q.ok);
  assert.ok(Math.abs(q.measure.cutLengthMm - 40) < 1e-6);
  assert.ok(q.warnings.includes("other-pages"));
  assert.equal(q.pageCount, 2);
  assert.equal(q.warnings.pageCount, 2);
});
test("8 crossing contour is preview only, excluded layer restores quoting", async () => {
  const file = new File(['<svg width="100mm" viewBox="0 0 100 100"><clipPath id="c">' + square +
    '</clipPath><g id="a" clip-path="url(#c)"><path d="M2 2H14"/></g><g id="b">' + square + '</g></svg>'], "partial.svg");
  const d = await vectorFromFile(file, readers);
  const q = requote(d, batch);
  assert.ok(q.ok);
  assert.equal(q.quotable, false);
  assert.equal(q.reason, "clipped-partial");
  const r = requote(d, { ...batch, includeLayers: ["b"] });
  assert.ok(r.ok && r.quotable);
  assert.equal(requote(d, { ...batch, qty: 0 }).quotable, false);
});
test("8 partial PDF board crossing is not a firm quote", async () => {
  const q = await quoteFromFile(pdf("90 20 20 20 re S"), batch);
  assert.ok(q.ok && !q.quotable);
  assert.equal(q.reason, "clipped-partial");
});
for (const [line, dimension] of [["V50", "widthMm"], ["H50", "heightMm"]] as const) {
  test("9 unitless preview on nonzero axis " + line, async () => {
    const f = new File(['<svg><path d="M0 0' + line + '"/></svg>'], "line.svg");
    const d = await vectorFromFile(f, readers);
    for (const size of [{}, { [dimension]: 100 }]) {
      const q = requote(d, { ...batch, ...size });
      assert.ok(q.ok);
      assert.equal(q.measure.cutLengthMm, 100);
      assert.equal(q.quotable, false);
      assert.equal(q.reason, "size-required");
    }
    const real = requote(d, { ...batch, [dimension === "widthMm" ? "heightMm" : "widthMm"]: 80 });
    assert.ok(real.ok && real.quotable);
    assert.equal(real.measure.cutLengthMm, 80);
  });
}
test("10 normalized text, ignorable characters, punctuation, unsupported characters", () => {
  const q = letterQuote({ thickness: "5T", heightMm: 100, text: "가\u200B\u200D\u200C\uFE0F\u{E0100}\u0001 A2! 中🙂中" });
  assert.ok(q.ok);
  assert.deepEqual(q.lines.slice(0, 2).map(l => l.qty), [1, 3]);
  assert.deepEqual(q.unsupported, ["中", "🙂"]);
  assert.equal(q.quotable, false);
  const r = letterQuote({ thickness: "5T", heightMm: 100, text: "\u200b\u200d  " });
  assert.ok(!r.ok && !r.quotable);
  const text = letterQuote({ thickness: "5T", heightMm: 100, text: "한A." });
  const counts = letterQuote({ thickness: "5T", heightMm: 100, hangul: 1, latin: 2 });
  assert.ok(text.ok && counts.ok && text.quotable);
  assert.deepEqual(text.lines, counts.lines);
});


test("5 a hidden cut group cannot disable the visible artwork", async () => {
  const q = await svg('<g id="cut" visibility="hidden">' + square + '</g><g id="part">' + square + '</g>');
  assert.equal(q.measure.cutLengthMm, 40);
});
test("6 repeated DXF inserts share the path budget", async () => {
  const input = "9 $INSUNITS 70 4 0 SECTION 2 BLOCKS 0 BLOCK 2 a 0 LINE 10 0 20 0 11 1 21 0 0 ENDBLK 0 ENDSEC " +
    "0 SECTION 2 ENTITIES 0 INSERT 2 a 70 5001 44 0 0 ENDSEC 0 EOF";
  const r = await quoteFromFile(new File([input.split(" ").join("\n")], "huge.dxf"), batch);
  assert.ok(!r.ok && r.code === "too-complex");
});
test("7 page count survives missing dimensions and size errors", async () => {
  const f = pdf("10 10 10 10 re S", "/MediaBox [0 0 100 100]", "two.pdf", "0 0 40 40 re S");
  const r = await quoteFromFile(f, { ...batch, widthMm: -1 });
  assert.ok(!r.ok && r.code === "invalid-size");
  assert.equal(r.pageCount, 2);
  assert.ok(r.warnings.includes("other-pages"));
});
test("8 visibility of partial clipping is reported at vector import", async () => {
  const drawing = await vectorFromFile(pdf("90 20 20 20 re S"));
  assert.equal(drawing.quotable, false);
  assert.equal(drawing.reason, "clipped-partial");
});


test("9 a right-angle turn still has a zero-width preview axis", async () => {
  const f = new File(['<svg><path transform="rotate(90)" d="M0 0H50"/></svg>'], "rotated.svg");
  const drawing = await vectorFromFile(f, readers);
  const q = requote(drawing, { ...batch, widthMm: 100 });
  assert.ok(q.ok && !q.quotable);
  assert.equal(q.measure.cutLengthMm, 100);
  const scaled = drawing.scaleTo({ heightMm: 80 });
  assert.equal(scaled.quotable, true);
});

test("9 a scaled unitless drawing clears its temporary sizing state", async () => {
  const f = new File(['<svg><path d="M0 0V50"/></svg>'], "vertical.svg");
  const drawing = await vectorFromFile(f, readers);
  const scaled = drawing.scaleTo({ heightMm: 80 });
  assert.equal(scaled.quotable, true);
  assert.equal(scaled.reason, undefined);
});
