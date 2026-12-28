import { test } from "node:test";
import assert from "node:assert/strict";
import { quoteFromFile } from "../index.ts";
import { opts, check } from "./helper.ts";

async function dxf(entities: string, blocks = "", unit = 4) {
  const source = "0 SECTION 2 HEADER 9 $INSUNITS 70 " + unit + " 0 ENDSEC " +
    "0 SECTION 2 BLOCKS " + blocks + " 0 ENDSEC 0 SECTION 2 ENTITIES " + entities + " 0 ENDSEC 0 EOF";
  const q = await quoteFromFile(new File([source.split(/\s+/).join("\r\n")], "a.dxf"), opts);
  assert.ok(q.ok);
  return q.measure;
}

test("bulge semicircle, either direction", async () => {
  for (const b of [1, -1]) {
    const r = await dxf("0 LWPOLYLINE 90 2 70 0 10 0 20 0 42 " + b + " 10 100 20 0");
    check("bulge " + b, r.openLengthMm, 50 * Math.PI);
  }
});

test("legacy polyline, scaled block with base point, cm", async () => {
  const r = await dxf("0 INSERT 2 logo 10 3 20 2 41 2 42 2 50 90",
    "0 BLOCK 2 logo 10 1 20 1 0 POLYLINE 70 1 0 VERTEX 10 1 20 1 0 VERTEX 10 4 20 1 " +
    "0 VERTEX 10 4 20 5 0 SEQEND 0 ENDBLK", 5);
  check("insert", r.cutLengthMm, 240);
  assert.equal(r.pieces, 1);
});

test("line, arc, circle and ellipse", async () => {
  const r = await dxf("0 LINE 10 0 20 0 11 3 21 4 0 ARC 10 30 20 30 40 10 50 270 51 90 " +
    "0 CIRCLE 10 70 20 30 40 10 0 ELLIPSE 10 130 20 30 11 20 21 0 40 0.5");
  check("DXF open", r.openLengthMm, 5 + 10 * Math.PI);
  check("DXF total", r.cutLengthMm, 5 + 30 * Math.PI + 96.8844822);
});

test("rational quadratic spline quarter circle", async () => {
  const r = await dxf("0 SPLINE 71 2 40 0 40 0 40 0 40 1 40 1 40 1 " +
    "41 1 41 0.7071067811865476 41 1 10 100 20 0 10 100 20 100 10 0 20 100");
  check("spline", r.openLengthMm, 50 * Math.PI);
});
