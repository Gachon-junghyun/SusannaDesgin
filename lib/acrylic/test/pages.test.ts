import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { test } from "node:test";
import { quoteFromFile, requote, vectorFromFile } from "../index.ts";

const order = { thickness: "5T", qty: 1 } as const;

function documentFile(bodies: string[], name = "sheets.pdf", attributes: string[] = []) {
  const kids = bodies.map((_, i) => (3 + 3 * i) + " 0 R").join(" ");
  const objects = bodies.map((body, i) => {
    const id = 3 + 3 * i;
    return [
      id + " 0 obj <</Type/Page/Parent 2 0 R/Resources<</Properties<</L " + (id + 1) +
        " 0 R>>>>" + (attributes[i] ?? "") + "/Contents " + (id + 2) + " 0 R>>endobj",
      (id + 1) + " 0 obj <</Type/OCG/Name (cut" + (i + 1) + ")>>endobj",
      (id + 2) + " 0 obj <</Length " + body.length + ">>stream\n" + body + "\nendstream\nendobj",
    ].join("\n");
  });
  return new File(["%PDF-1.7\n1 0 obj <</Type/Catalog/Pages 2 0 R>>endobj\n" +
    "2 0 obj <</Type/Pages/Kids[" + kids + "]/Count " + bodies.length + "/MediaBox [0 0 720 360]>>endobj\n" +
    objects.join("\n") + "\n%%EOF"], name);
}

const small = "/OC /L BDC 0 0 72 72 re S EMC";
const large = "/OC /L BDC 0 0 144 72 re S EMC";

for (const ext of ["pdf", "ai"]) {
  test(ext + " skips a first sheet with only text and off-board paths", async () => {
    const f = documentFile(["BT (title) Tj ET 800 400 10 10 re S", small], "sheets." + ext);
    const d = await vectorFromFile(f);
    assert.equal(d.page, 2);
    assert.deepEqual(d.pages.map(p => [p.index, p.hasContours]), [[1, false], [2, true]]);
    assert.equal(d.pagesTruncated, false);
    assert.equal(d.layers[0].name, "cut2");
    const q = requote(d, order);
    assert.ok(q.ok && q.quotable);
    assert.equal(q.page, 2);
    assert.ok(Math.abs(q.measure.cutLengthMm - 101.6) < 1e-6);
    assert.deepEqual([...q.warnings], ["other-pages"]);
    const first = requote(d, { ...order, page: 1 });
    assert.ok(!first.ok && first.code === "no-contours");
    assert.equal(first.page, 1);
    assert.deepEqual(first.pages, d.pages);
    assert.ok(first.warnings.includes("text-not-outlined"));
    assert.ok(first.warnings.includes("other-pages"));
  });

  test(ext + " changes page, size and layers without rereading or summing", async () => {
    const f = documentFile([small, large], "sheets." + ext, ["", "/CropBox [0 0 216 144]/Rotate 90/UserUnit 2"]);
    const d = await vectorFromFile(f);
    const direct = await quoteFromFile(f, { ...order, page: 2 });
    Object.defineProperty(f, "arrayBuffer", { value: () => assert.fail("file was read again") });
    const first = requote(d, order);
    const second = requote(d, { ...order, page: 2 });
    assert.ok(first.ok && second.ok);
    assert.equal(first.page, 1);
    assert.equal(second.page, 2);
    assert.deepEqual(first.layers.map(l => l.name), ["cut1"]);
    assert.deepEqual(second.layers.map(l => l.name), ["cut2"]);
    assert.deepEqual(second, direct);
    assert.ok(Math.abs(first.measure.cutLengthMm - 101.6) < 1e-6);
    assert.ok(Math.abs(second.measure.cutLengthMm - 304.8) < 1e-6);
    const dimensions = d.pages.map(p => [p.index, p.hasContours, +p.widthMm.toFixed(2), +p.heightMm.toFixed(2)]);
    assert.deepEqual(dimensions, [[1, true, 254, 127], [2, true, 101.6, 152.4]]);
    const resized = requote(d, { ...order, page: 2, heightMm: 200, includeLayers: [second.layers[0].id] });
    assert.ok(resized.ok);
    assert.ok(Math.abs(resized.measure.cutLengthMm - 600) < 1e-6);
    assert.deepEqual(requote(d, { ...order, page: 1 }), first);
    assert.equal(d.page, 1);
  });
}

test("20 page limit reports true total and never paints sheet 21", async () => {
  const d = await vectorFromFile(documentFile([...Array<string>(19).fill(""), small, "n ".repeat(100001)]));
  assert.equal(d.page, 20);
  assert.equal(d.pageCount, 21);
  assert.equal(d.pages.length, 20);
  assert.equal(d.pagesTruncated, true);
  const q = requote(d, order);
  assert.ok(q.ok && q.pagesTruncated);
  assert.equal(q.warnings.pageCount, 21);
  for (const page of [0, 1.5, 21, NaN]) {
    const invalid = requote(d, { ...order, page });
    assert.ok(!invalid.ok && invalid.code === "invalid-input");
    assert.equal(invalid.pages.length, 20);
  }
});

test("no usable sheets retains page list for manual selection", async () => {
  const q = await quoteFromFile(documentFile(["", "0 0 m 0 0 l S"]), order);
  assert.ok(!q.ok && q.code === "no-contours");
  assert.equal(q.page, 1);
  assert.deepEqual(q.pages.map(p => p.hasContours), [false, false]);
  assert.ok(q.warnings.includes("other-pages"));
});

for (const [limit, body] of [
  ["operators", "n ".repeat(51000)],
  ["paths", "0 0 10 10 re n ".repeat(2501)],
  ["points", "0 0 m 0 100 100 100 100 0 c n ".repeat(2100)],
]) {
  test("shared " + limit + " limit across sheets", async () => {
    const q = await quoteFromFile(documentFile([small + " " + body, body]), order);
    assert.ok(!q.ok && q.code === "too-complex");
  });
}

const local = join(tmpdir(), "acr_real", "아크릴명패_높이70mm_육면체받침.ai");
test("local nameplate AI, 5T one piece", { skip: !existsSync(local) }, async () => {
  const file = new File([Uint8Array.from(readFileSync(local))], basename(local));
  const q = await quoteFromFile(file, order);
  assert.ok(q.ok && q.quotable);
  assert.equal(q.page, 2);
  assert.deepEqual(q.pages.map(p => p.hasContours), [false, true]);
  assert.deepEqual(q.layers.filter(l => l.included).map(l => l.name), ["재단"]);
  assert.equal(q.measure.cutLengthMm.toFixed(1), "18167.5");
  assert.equal(q.price.total, 87734);
});
