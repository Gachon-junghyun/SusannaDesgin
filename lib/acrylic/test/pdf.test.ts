import { test } from "node:test";
import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";
import { quoteFromFile } from "../index.ts";
import { check, opts } from "./helper.ts";

// Build an actual PDF 1.7 page tree with a compressed page, Form, and xref.
// The page is the second member of the object stream and the second page
// object in file order. Its Contents split a graphics-state pair across streams.
function fixture(shape: string, name = "a.pdf", extra = "") {
  let pdf = "%PDF-1.7\n";
  const offsets: number[] = [];
  function obj(id: number, body: string) {
    offsets[id] = pdf.length;
    pdf += id + " 0 obj\n" + body + "\nendobj\n";
  }
  function stream(id: number, dict: string, text: string) {
    const data = deflateSync(Buffer.from(text, "latin1")).toString("latin1");
    obj(id, "<< " + dict + " /Length " + data.length + " /Filter /FlateDecode >>\nstream\n" + data + "\nendstream");
  }
  obj(1, "<</Type/Catalog/Pages 2 0 R/OCProperties <</OCGs [8 0 R]/D <</OFF [8 0 R]>>>>>>");
  obj(2, "<</Type/Pages/Count 2/Kids[3 0 R 9 0 R]/MediaBox [0 0 500 500]>>");
  obj(9, "<</Type/Page/Parent 2 0 R/Contents 10 0 R>>");
  stream(10, "", "0 0 123 456 re S");
  const layer = "<</Type/OCG/Name (hidden)>> ";
  const header = "8 0 3 " + layer.length + " ";
  const page = "<</Type/Page/Parent 2 0 R/UserUnit 2/Contents[4 0 R 5 0 R]" +
    "/Resources<</XObject<</Logo 6 0 R/Pic 11 0 R>>/Properties<</Hidden 8 0 R>>>>>>";
  stream(7, "/Type/ObjStm/N 2/First " + header.length, header + layer + page);
  const s = 72 / 25.4 / 4;
  stream(4, "", "q " + s + " 0 0 " + s + " 15 20 cm\n0 0 200 200 re W n");
  stream(5, "", "/OC /Hidden BDC 0 0 60 70 re f /Pic Do EMC /Logo Do Q " + extra);
  stream(6, "/Type/XObject/Subtype/Form/BBox[0 0 100 100]/Matrix[2 0 0 2 0 0]", shape);
  obj(11, "<</Type/XObject/Subtype/Image/Width 1/Height 1/BitsPerComponent 8/ColorSpace/DeviceGray/Length 1>>\nstream\nA\nendstream");
  const start = offsets[12] = pdf.length;
  let xref = "", previous = Buffer.alloc(7);
  for (let id = 0; id < 13; id++) {
    const row = Buffer.alloc(7), compressed = id === 3 || id === 8;
    row[0] = compressed ? 2 : id ? 1 : 0;
    row.writeUInt32BE(compressed ? 7 : offsets[id] || 0, 1);
    row.writeUInt16BE(id === 3 ? 1 : id ? 0 : 65535, 5);
    xref += "\x02";
    for (let i = 0; i < 7; i++) xref += String.fromCharCode((row[i] - previous[i]) & 255);
    previous = row;
  }
  stream(12, "/Type/XRef/Root 1 0 R/Size 13/W[1 4 2]/Index[0 13]/DecodeParms<</Columns 7/Predictor 12>>", xref);
  pdf += "startxref\n" + start + "\n%%EOF";
  return new File([Uint8Array.from(Buffer.from(pdf, "latin1"))], name);
}

const square = "0 0 100 100 re B*";
const circle = "100 50 m 100 77.614237 77.614237 100 50 100 c 22.385763 100 0 77.614237 0 50 c " +
  "0 22.385763 22.385763 0 50 0 c 77.614237 0 100 22.385763 100 50 c h f*";

test("compressed PDF, Form matrix, clip, hidden OCG, first page", async () => {
  const q = await quoteFromFile(fixture(square), opts);
  assert.ok(q.ok);
  check("PDF square", q.measure.cutLengthMm, 400);
  assert.equal(q.measure.outerCount, 1);
  assert.deepEqual([...q.warnings], ["other-pages"]);
  assert.equal(q.pageCount, 2);
});

test("compatible AI, circle, compound contour, text and image", async () => {
  const q = await quoteFromFile(fixture(square + " " + circle, "a.ai", "BT (text) Tj [(A) 1 <42>] TJ ET /Pic Do"), opts);
  assert.ok(q.ok);
  check("AI square and hole", q.measure.cutLengthMm, 400 + 100 * Math.PI);
  assert.equal(q.measure.holes, 1);
  assert.deepEqual([...q.warnings].sort(), ["embedded-image", "other-pages", "text-not-outlined", "thin-feature"]);
  const c = await quoteFromFile(fixture(circle), opts);
  assert.ok(c.ok);
  check("PDF circle", c.measure.cutLengthMm, 100 * Math.PI);
});

test("PDF path painting and clipping", async () => {
  const q = await quoteFromFile(fixture("1 2 40 50 re W* S 0 0 m 3 4 l S 20 20 m 30 20 40 20 v 50 20 60 20 y S"), opts);
  assert.ok(q.ok);
  check("PDF open", q.measure.openLengthMm, 45);
  // W* S strokes the 40 x 50 rectangle before establishing its clip.
  check("PDF painted", q.measure.cutLengthMm, 45 + 180);
  assert.equal(q.reason, "clipped-partial");
});

test("AI without PDF, encrypted PDF and damaged input return Korean errors", async () => {
  for (const [name, data, code] of [
    ["a.ai", "%!PS-Adobe-3.0\n%PDF-1.7", "ai-not-pdf-compatible"],
    ["b.ai", "not a pdf", "ai-not-pdf-compatible"],
    ["c.pdf", "%PDF-1.7\ntrailer << /Encrypt 12 0 R >>", "encrypted"],
    ["d.pdf", "%PDF-1.7\n1 0 obj <<", "invalid-file"],
  ]) {
    const q = await quoteFromFile(new File([data], name), opts);
    assert.ok(!q.ok);
    assert.equal(q.code, code);
    assert.doesNotMatch(q.message, /[·—–→-]/);
    if (code === "ai-not-pdf-compatible") assert.match(q.message, /PDF 호환 파일 만들기를 켜고 다시 저장/);
  }
});

test("PDF clip stack excludes outside contours, keeps crossings and restores on Q", async () => {
  const q = await quoteFromFile(fixture("q 0 0 10 10 re W n 20 20 10 10 re S 1 5 m 21 5 l S Q 30 30 10 10 re S"), opts);
  assert.ok(q.ok);
  assert.deepEqual([...q.warnings].sort(), ["clipped", "other-pages"]);
  check("PDF clip", q.measure.cutLengthMm, 60);
});
