import { test } from "node:test";
import assert from "node:assert/strict";
import { quoteFromFile, vectorFromFile, measure } from "../index.ts";
import { svg, check, opts, tinyXml } from "./helper.ts";

const square = '<rect width="100" height="100"/>';
const circle = '<circle cx="50" cy="50" r="50"/>';

test("square, time, preview", async () => {
  const q = await svg(square);
  check("square", q.measure.cutLengthMm, 400);
  assert.equal(q.measure.openLengthMm, 0);
  assert.equal(q.measure.cutTimeSec, 400 / 30);
  assert.equal(q.geometry.viewBox, "0 0 100 100");
  assert.match(q.geometry.d, /^M.*Z$/);
  assert.deepEqual(q.warnings, []);
});

test("circle and elliptical arc commands", async () => {
  const q = await svg(circle);
  check("circle", q.measure.cutLengthMm, 100 * Math.PI);
  assert.deepEqual(q.warnings, []);
  const a = await svg('<path d="M0 50a50 50 0 01100 0A50 50 0 0 1 0 50z"/>');
  check("arcs", a.measure.cutLengthMm, 100 * Math.PI);
});

test("tangent hole and optional board", async () => {
  const q = await svg(square + circle);
  check("square with hole", q.measure.cutLengthMm, 400 + 100 * Math.PI);
  assert.equal(q.measure.holes, 1);
  assert.equal(q.measure.pieces, 1);
  assert.equal(q.measure.minHoleMm, 100);
  assert.ok(q.warnings.includes("background-rect"));
  const r = await svg(square + '<circle cx="50" cy="50" r="25"/>', { ignoreBackground: true, widthMm: 100 });
  check("without board", r.measure.cutLengthMm, 100 * Math.PI);
  assert.equal(r.measure.holes, 0);
  assert.ok(r.warnings.includes("background-rect"));
});

test("transforms, use, styles, invisible definitions", async () => {
  const q = await svg('<style>.off { display:none } .blank {fill:none;stroke:none}</style>' +
    '<defs><g id="a">' + square + '</g></defs><clipPath>' + circle + '</clipPath><mask>' + circle + '</mask>' +
    '<g class="off">' + square + '</g><g visibility="hidden">' + circle + '</g>' +
    '<path class="blank" d="M1 2L3 4"/><g style="display: none">' + square + '</g>' +
    '<g transform="translate(20 10) scale(2)"><g transform="rotate(37)"><use href="#a" x="1"/></g></g>');
  check("nested", q.measure.cutLengthMm, 800);
  assert.equal(q.measure.pieces, 1);
});

test("paint, duplicate, reversed, shifted start, 0.05 mm", async () => {
  const q = await svg('<rect width="100" height="100" fill="red" stroke="black"/>' + square +
    '<path stroke="blue" fill="none" d="M100 50V0H0V100H100Z"/>' +
    '<g transform="translate(.04)">' + square + '</g>');
  check("duplicate", q.measure.cutLengthMm, 400);
  assert.equal(q.measure.pieces, 1);
});

test("shared side counted twice, thin gap and island parity", async () => {
  const q = await svg(square + '<g transform="translate(100)">' + square + '</g>');
  check("shared", q.measure.cutLengthMm, 800);
  assert.ok(q.warnings.includes("shared-edge"));
  assert.equal(q.measure.pieces, 2);
  const r = await svg(square + '<g transform="translate(101)">' + square + '</g>');
  assert.ok(r.warnings.includes("thin-feature"));
  const s = await svg(square + '<rect x="1" y="1" width="98" height="98"/><circle cx="50" cy="50" r="10"/>');
  assert.equal(s.measure.holes, 1);
  assert.equal(s.measure.pieces, 2);
  assert.ok(s.warnings.includes("thin-feature"));
});

test("open paths, bezier, auto close", async () => {
  const q = await svg('<path d="M0 0 C0 100 100 100 100 0" fill="none" stroke="red"/>');
  check("cubic", q.measure.openLengthMm, 200);
  const r = await svg('<polyline points="0,0 100,0 100,100 0,100 0,0.1"/>');
  check("auto close", r.measure.cutLengthMm, 400);
  assert.equal(r.measure.openLengthMm, 0);
  const s = await svg('<line x2="3" y2="4" stroke="red"/><polygon points="10 0 13 0 10 4"/>');
  assert.equal(s.measure.openLengthMm, 5);
  assert.equal(s.measure.cutLengthMm, 17);
});

test("rounded rect, ellipse, units and sheet", async () => {
  const r = await svg('<rect width="100" height="100" rx="10"/>');
  check("round", r.measure.cutLengthMm, 320 + 20 * Math.PI);
  const e = await svg('<ellipse cx="50" cy="50" rx="50" ry="25"/>');
  check("ellipse", e.measure.cutLengthMm, 242.2112055);
  for (const w of ["25.4mm", "2.54cm", "1in", "72pt", "96px"]) {
    const q = await svg(square, {}, 'width="' + w + '" viewBox="0 0 100 100"');
    assert.ok(Math.abs(q.measure.cutLengthMm - 101.6) < 1e-8);
  }
  assert.ok((await svg(square, { heightMm: 1300 })).warnings.includes("too-large"));
});

test("600px black disk on white, scaled to 100 mm", async () => {
  const width = 640, data = new Uint8ClampedArray(width * width * 4).fill(255);
  for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
    const i = 4 * (y * width + x);
    if (Math.hypot(x - 319.5, y - 319.5) <= 300) data.fill(0, i, i + 3);
  }
  const file = new File([], "circle.png");
  const q = await quoteFromFile(file, { ...opts, widthMm: 100 }, { image: async () => ({ data, width, height: width } as ImageData) });
  assert.ok(q.ok);
  check("raster", q.measure.cutLengthMm, 100 * Math.PI, 1);
  assert.equal(q.measure.pieces, 1);
});

test("short partial shared edge between raster rows", async () => {
  const q = await svg('<path d="M0 0H100V100H0Z M100 .01h10v.2h-10z"/>');
  assert.ok(q.warnings.includes("shared-edge"));
  check("partial shared", q.measure.cutLengthMm, 420.4);
});

test("rescale without reading the file again, reject conflicting dimensions", async () => {
  const file = new File(['<svg viewBox="0 0 100 100">' + square + '</svg>'], "scale.svg");
  const drawing = await vectorFromFile(file, { xml: tinyXml });
  assert.equal(drawing.unit, null);
  const scaled = drawing.scaleTo({ heightMm: 50 });
  check("height", measure(scaled, opts).cutLengthMm, 200);
  assert.equal(drawing.unit, null);
  const r = await quoteFromFile(file, { ...opts, widthMm: 100, heightMm: 90 }, { xml: tinyXml });
  assert.ok(!r.ok && r.code === "invalid-size");
  const s = await svg('<rect width="10cm" height="100mm"/>', {}, "");
  check("shape units", s.measure.cutLengthMm, 400);
});

test("structured size and input errors", async () => {
  for (const name of ["a.webp", "b.jpg", "c.png", "d.svg"]) {
    const q = await quoteFromFile(new File(["<svg>" + circle + "</svg>"], name), opts, { xml: tinyXml });
    assert.ok(!q.ok);
    assert.equal(q.code, "size-required");
  }
  const r = await quoteFromFile(new File(["<svg>" + square + "</svg>"], "a.svg"), { ...opts, widthMm: -1 }, { xml: tinyXml });
  assert.ok(!r.ok);
  assert.equal(r.code, "invalid-size");
});
