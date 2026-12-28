import { acrylic, type Thickness } from "../../config/acrylic.ts";
import { bounds, quoteStatus, warningList, dist, type Box, type Drawing, type Pt, type Warning } from "./curves.ts";
import { failure } from "./pricing.ts";

export type Size = { widthMm?: number; heightMm?: number };
type Options = Size & { thickness: Thickness; ignoreBackground?: boolean };
const tolerance = 0.05;
const close = (a: number, b: number) => Math.abs(a - b) <= tolerance + 1e-9;
const sameBox = (a: Box, b: Box) => close(a.x, b.x) && close(a.y, b.y) &&
  close(a.x + a.width, b.x + b.width) && close(a.y + a.height, b.y + b.height);

function included(d: Drawing) {
  const ids = d.pathIds;
  if (!ids || !d.layers) return d;
  const active = new Set(d.layers.filter(l => l.included).map(l => l.id));
  if (ids.every(id => active.has(id))) return d;
  return { ...d, paths: d.paths.filter((_, i) => active.has(ids[i])), pathIds: ids.filter(id => active.has(id)) };
}

// A zero-width or zero-height line can be previewed but cannot be
// priced until its nonzero dimension is supplied.
function resolveSize(drawing: Drawing, { widthMm, heightMm }: Size) {
  const box = bounds(included(drawing).paths);
  // cos(90°) leaves a tiny nonzero span after rotation.
  const zero = Math.max(box.width, box.height) * Number.EPSILON * 16;
  let temporary = false;
  if (!drawing.unit && (widthMm == null || heightMm == null)) {
    if (box.width <= zero && box.height > zero && heightMm == null) {
      heightMm = widthMm ?? 100;
      widthMm = undefined;
      temporary = true;
    } else if (box.height <= zero && box.width > zero && widthMm == null) {
      widthMm = heightMm ?? 100;
      heightMm = undefined;
      temporary = true;
    }
  }
  if (widthMm == null && heightMm == null) {
    if (!drawing.unit) throw failure("size-required");
    return { factor: 1, temporary };
  }
  const factor = widthMm != null ? widthMm / box.width : heightMm! / box.height;
  if (!(factor > 0) || !Number.isFinite(factor) ||
    (heightMm != null && (!(heightMm > 0) || !close(heightMm, box.height * factor))))
    throw failure("invalid-size");
  return { factor, temporary };
}

export function scaleTo(drawing: Drawing, size: Size): Drawing {
  return scaledDrawing(drawing, resolveSize(drawing, size));
}

function scaledDrawing(drawing: Drawing, { factor, temporary }: ReturnType<typeof resolveSize>): Drawing {
  const status = quoteStatus(drawing.paths.length > 0, drawing.warnings, !temporary);
  if (factor === 1 && drawing.unit) return { ...drawing, ...status };
  const b = drawing.board;
  return {
    ...drawing, ...status, unit: temporary ? null : "mm",
    layers: drawing.layers?.map(l => ({ ...l, cutLengthMm: l.cutLengthMm * factor })),
    board: b && { x: b.x * factor, y: b.y * factor, width: b.width * factor, height: b.height * factor },
    paths: drawing.paths.map(path => path.map(([x, y]): Pt => [x * factor, y * factor])),
  };
}

function contour(points: Pt[], layerId: string) {
  const path = points.filter((p, i) => !i || dist(p, points[i - 1]) > 1e-10);
  const closed = path.length > 2 && dist(path[0], path.at(-1)!) <= 0.1 + 1e-9;
  if (closed && dist(path[0], path.at(-1)!) > 0) path.push(path[0]);
  const offsets = [0];
  let area = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    offsets.push(offsets[i - 1] + dist(a, b));
    area += a[0] * b[1] - a[1] * b[0];
  }
  return { path, closed, layerId, box: bounds([path]), length: offsets.at(-1)!, offsets, area: Math.abs(area) / 2 };
}
type Contour = ReturnType<typeof contour>;

// Match by distance along both paths, including every vertex, even when one
// exporter splits a straight side or starts a closed loop in the middle of it.
function at(c: Contour, s: number): Pt {
  if (c.closed) s = ((s % c.length) + c.length) % c.length;
  let lo = 0, hi = c.path.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (c.offsets[m] <= s) lo = m; else hi = m;
  }
  const t = (s - c.offsets[lo]) / (c.offsets[hi] - c.offsets[lo]);
  const a = c.path[lo], b = c.path[hi];
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
}

function duplicate(a: Contour, b: Contour) {
  if (a.closed !== b.closed || !sameBox(a.box, b.box)) return false;
  let origin = 0;
  if (a.closed) {
    let best = Infinity;
    // Align box centres only for choosing the starting offset. The final
    // distance test below still compares the original coordinates.
    const x = a.path[0][0] + b.box.x - a.box.x + (b.box.width - a.box.width) / 2;
    const y = a.path[0][1] + b.box.y - a.box.y + (b.box.height - a.box.height) / 2;
    for (let i = 1; i < b.path.length; i++) {
      const [u, v] = b.path[i - 1], dx = b.path[i][0] - u, dy = b.path[i][1] - v;
      const t = Math.min(1, Math.max(0, ((x - u) * dx + (y - v) * dy) / (dx * dx + dy * dy)));
      const distance = Math.hypot(x - u - t * dx, y - v - t * dy);
      if (distance < best) { best = distance; origin = b.offsets[i - 1] + t * Math.hypot(dx, dy); }
    }
    if (best > 3 * tolerance) return false;
  }
  return [1, -1].some(dir => {
    const start = a.closed ? origin : dir === 1 ? 0 : b.length;
    const ratio = dir * b.length / a.length;
    return a.path.every((p, i) => dist(p, at(b, start + ratio * a.offsets[i])) <= tolerance + 1e-8) &&
      b.path.every((p, i) => dist(p, at(a, (b.offsets[i] - start) / ratio)) <= tolerance + 1e-8);
  });
}

function inside([x, y]: Pt, path: Pt[]) {
  let odd = false;
  for (let i = 1; i < path.length; i++) {
    const [u, v] = path[i - 1], [a, b] = path[i];
    if ((v > y) !== (b > y) && x < u + (y - v) * (a - u) / (b - v)) odd = !odd;
  }
  return odd;
}

function contains(a: Contour, b: Contour) {
  const A = a.box, B = b.box, e = 1e-6;
  if (a.area <= b.area || B.x < A.x - e || B.y < A.y - e ||
    B.x + B.width > A.x + A.width + e || B.y + B.height > A.y + A.height + e) return false;
  // Tangent holes may start exactly on the outer contour.
  return [0.137, 0.423, 0.743].filter(t => inside(at(b, t * b.length), a.path)).length >= 2;
}

// Detect even a short partial overlap between scan lines. Project onto the
// dominant axis so vertical sides and reversed paths use the same key.
function sharedEdge(contours: Contour[]) {
  type Span = { low: number; high: number; owner: Contour };
  const groups = new Map<string, Span[]>();
  for (const owner of contours) {
    for (let i = 1; i < owner.path.length; i++) {
      const a = owner.path[i - 1], b = owner.path[i];
      const axis = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 0 : 1;
      const slope = (b[1 - axis] - a[1 - axis]) / (b[axis] - a[axis]);
      const intercept = a[1 - axis] - slope * a[axis];
      const key = [axis, Math.round(slope * 1e9), Math.round(intercept * 1e6)].join("/");
      const spans = groups.get(key) ?? [];
      spans.push({ low: Math.min(a[axis], b[axis]), high: Math.max(a[axis], b[axis]), owner });
      groups.set(key, spans);
    }
  }
  for (const spans of groups.values()) {
    if (spans.length < 2) continue;
    spans.sort((a, b) => a.low - b.low);
    let far = spans[0];
    for (const next of spans) {
      if (next.owner !== far.owner && next.low < far.high - 1e-7) return true;
      if (next.high > far.high) far = next;
    }
  }
  return false;
}

// Raster scan along both axes. Opposing, nearly parallel edges distinguish a
// narrow neck or gap from the short chord at a corner or the tip of a circle.
function inspect(contours: Contour[], box: Box, thickness: number, warnings: Set<Warning>) {
  if (contours.length > 1 && sharedEdge(contours)) warnings.add("shared-edge");
  for (const axis of [0, 1]) {
    const dim = 1 - axis;
    const min = axis ? box.y : box.x, extent = axis ? box.height : box.width;
    const count = Math.min(2048, Math.ceil(extent * 4 / thickness));
    if (!count) continue;
    const step = extent / count;
    type Hit = { pos: number; slope: number };
    const rows: Hit[][] = Array.from({ length: count }, () => []);
    let budget = 2000000;
    for (const owner of contours) {
      const { path } = owner;
      for (let i = 1; i < path.length; i++) {
        const p = path[i - 1], q = path[i];
        const delta = q[axis] - p[axis];
        if (!delta) continue;
        const slope = (q[dim] - p[dim]) / delta;
        if (Math.abs(slope) > 1.5) continue;
        const start = (Math.min(p[axis], q[axis]) - min) / step - 0.5;
        const end = (Math.max(p[axis], q[axis]) - min) / step - 0.5;
        for (let k = Math.max(0, Math.ceil(start)); k < end && k < count; k++) {
          if (--budget < 0) throw failure("too-complex");
          rows[k].push({ pos: p[dim] + (min + (k + 0.5) * step - p[axis]) * slope, slope });
        }
      }
    }
    for (const row of rows) {
      row.sort((a, b) => a.pos - b.pos);
      for (let i = 1; i < row.length; i++) {
        const a = row[i - 1], b = row[i];
        const gap = (b.pos - a.pos) / Math.hypot(1, (a.slope + b.slope) / 2);
        const angle = Math.abs(a.slope - b.slope);
        if (gap > 1e-7 && gap < thickness - 1e-6 && angle < 0.24) warnings.add("thin-feature");
      }
    }
  }
}

export function measure(drawing: Drawing, options: Options, priorScale = 1) {
  drawing = included(drawing);
  if (!drawing.paths.length) throw failure("no-contours");
  const warnings = new Set(drawing.warnings);
  const size = resolveSize(drawing, options);
  const scaled = scaledDrawing(drawing, size);
  const { factor } = size;
  const unique = uniqueContours(scaled);
  if (!unique.length) throw failure("no-contours");
  const box = bounds(unique.map(c => c.path));
  const back = unique.length > 1 && scaled.board && sameBox(scaled.board, box) &&
    unique.find(c => c.closed && sameBox(c.box, box) &&
      Math.abs(c.area - box.width * box.height) < 1e-6 * box.width * box.height &&
      close(c.length, 2 * (box.width + box.height)));
  if (back) {
    warnings.add("background-rect");
    if (options.ignoreBackground) {
      const paths = unique.filter(c => c !== back).map(c => c.path);
      return measure({ paths, pageCount: drawing.pageCount, pathIds: unique.filter(c => c !== back).map(c => c.layerId), unit: "mm", warnings: [...warnings] }, options, priorScale * factor);
    }
  }
  const holeSet = new Set<Contour>();
  const closed = unique.filter(c => c.closed);
  let holes = 0, minHoleMm: number | null = null;
  const thickness = parseInt(options.thickness);
  for (const c of closed) {
    const size = Math.min(c.box.width, c.box.height);
    if (size < thickness) warnings.add("thin-feature");
    if (closed.filter(a => contains(a, c)).length % 2) {
      holes++; holeSet.add(c);
      minHoleMm = Math.min(minHoleMm ?? Infinity, size);
    }
  }
  inspect(unique, box, thickness, warnings);
  const [short, long] = acrylic.machine.maxSheetMm;
  if (Math.min(box.width, box.height) > short + 1e-7 || Math.max(box.width, box.height) > long + 1e-7)
    warnings.add("too-large");
  const cutLengthMm = unique.reduce((n, c) => n + c.length, 0);
  const openLengthMm = unique.reduce((n, c) => n + (c.closed ? 0 : c.length), 0);
  const outerCount = closed.length - holes;
  const contours = unique.map(c => ({
    d: "M" + c.path.map(([x, y]) => Number(x.toFixed(6)) + "," + Number(y.toFixed(6))).join("L") + (c.closed ? "Z" : ""),
    kind: (!c.closed ? "open" : holeSet.has(c) ? "hole" : "outer") as "open" | "hole" | "outer",
    layerId: c.layerId, lengthMm: c.length
  }));
  const d = contours.map(c => c.d).join("");
  const viewBox = [box.x, box.y, box.width || 1, box.height || 1].join(" ");
  return {
    ...quoteStatus(true, drawing.warnings, !size.temporary),
    cutLengthMm, openLengthMm, bbox: box, outerCount, holes, pieces: outerCount, minHoleMm,
    cutTimeSec: cutLengthMm / acrylic.machine.speedMmPerSec[options.thickness],
    geometry: { d, viewBox, contours, scaleFactor: priorScale * factor }, warnings: warningList(warnings, drawing.pageCount)
  };
}

export function uniqueContours(scaled: Drawing) {
  const unique: Contour[] = [];
  let budget = 1000000;
  for (const [i, path] of scaled.paths.entries()) {
    if ((budget -= path.length) < 0 || unique.length > 5000) throw failure("too-complex");
    if (path.some(([x, y]) => !Number.isFinite(x + y))) throw failure("invalid-file");
    const c = contour(path, scaled.pathIds?.[i] ?? "");
    if (!Number.isFinite(c.length)) throw failure("invalid-file");
    if (c.length && !unique.some(other => duplicate(c, other))) unique.push(c);
  }
  return unique;
}
