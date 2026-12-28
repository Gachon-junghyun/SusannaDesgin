import { apply, type Affine, type Pt } from "../maker/geom.ts";
import { failure } from "./pricing.ts";

export type { Pt, Affine };
export type Warning = "embedded-image" | "text-not-outlined" | "shared-edge" |
  "background-rect" | "thin-feature" | "too-large" | "layers-skipped" | "clipped" | "other-pages";
// Keep the existing code array iterable. Also expose the count on the
// quote itself because JSON serialization drops extra array properties.
export type Warnings = Warning[] & { pageCount?: number };
export function warningList(codes: Iterable<Warning>, pageCount = 1): Warnings {
  const warnings = new Set(codes);
  if (pageCount > 1) {
    warnings.add("other-pages");
    return Object.assign([...warnings], { pageCount });
  }
  return [...warnings];
}
export type Box = { x: number; y: number; width: number; height: number };
export type Layer = { id: string; name: string; contours: number; cutLengthMm: number; included: boolean };
export type Source = { id: string; name: string; warnings: Warning[] };
export type QuoteReason = "size-required" | "clipped-partial" | "no-contours";
export type PageInfo = {
  index: number;
  hasContours: boolean;
  widthMm: number;
  heightMm: number;
};

// Keep full page geometry out of JSON and out of the small page selector data.
// A symbol property survives the library's immutable object spreads.
export const pageData = Symbol("pageData");
export type Drawing = {
  page?: number; pages?: PageInfo[]; pagesTruncated?: boolean;
  [pageData]?: readonly Drawing[];
  pageCount?: number; skippedLayers?: boolean; pathIds?: string[]; sources?: Source[];
  layers?: Layer[]; paths: Pt[][]; unit: "mm" | null; board?: Box; warnings: Warnings;
  quotable?: boolean; reason?: QuoteReason;
};

export function quoteStatus(hasPaths: boolean, warnings: Warning[], sized: boolean) {
  const reason: QuoteReason | undefined = !hasPaths ? "no-contours" :
    warnings.includes("clipped") ? "clipped-partial" : !sized ? "size-required" : undefined;
  return { quotable: !reason, reason };
}
export const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const tau = 2 * Math.PI;
export const rad = (deg: number) => deg * Math.PI / 180;
// Only viewBox and transform argument lists use this small fixed-size reader.
export function numbers(s: string) {
  const values: number[] = [];
  for (const [n] of s.matchAll(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi)) {
    if (values.length >= 6) throw failure("invalid-file");
    values.push(Number(n));
  }
  return values;
}

export function bounds(paths: Pt[][]): Box {
  let x = Infinity, y = Infinity, right = -Infinity, bottom = -Infinity;
  for (const path of paths) for (const [u, v] of path) {
    x = Math.min(x, u); y = Math.min(y, v);
    right = Math.max(right, u); bottom = Math.max(bottom, v);
  }
  return { x, y, width: right - x, height: bottom - y };
}

// Evaluate in transformed coordinates. Quarter points catch inflections whose midpoint
// lies on the chord. Test relative length so later scaling preserves precision.
export function sample(budget: Budget, path: Pt[], at: (t: number) => Pt, start = 0, end = 1) {
  function split(a: number, b: number, p: Pt, q: Pt, depth: number) {
    const m = (a + b) / 2;
    const l = at((a + m) / 2), c = at(m), r = at((m + b) / 2);
    const length = dist(p, l) + dist(l, c) + dist(c, r) + dist(r, q);
    if (!Number.isFinite(length)) throw failure("invalid-file");
    budget.work();
    if (depth < 19 && length - dist(p, q) > length * 0.000008) {
      split(a, m, p, c, depth + 1); split(m, b, c, q, depth + 1);
    } else budget.push(path, q);
  }
  const p = at(start);
  if (!path.length) budget.push(path, p);
  split(start, end, p, at(end), 0);
}

export function bezier(budget: Budget, path: Pt[], b: Pt, c: Pt, d: Pt) {
  const a = path.at(-1)!;
  sample(budget, path, t => {
    const u = 1 - t;
    const coord = (i: number) => u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i];
    return [coord(0), coord(1)];
  });
}

export function arc(budget: Budget, path: Pt[], m: Affine, center: Pt, rx: number, ry: number,
  angle = 0, start = 0, sweep = tau) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const at = (t: number) => {
    const x = rx * Math.cos(t), y = ry * Math.sin(t);
    return apply(m, [center[0] + x * cos - y * sin, center[1] + x * sin + y * cos]);
  };
  if (!Number.isFinite(sweep) || Math.abs(sweep) > tau + 1e-6) throw failure("invalid-file");
  const count = Math.ceil(Math.abs(sweep) * 4 / tau);
  for (let i = 0; i < count; i++) sample(budget, path, at, start + sweep * i / count, start + sweep * (i + 1) / count);
}

// One instance per file, shared by nested groups, clips, Forms and inserts.
// Count before visibility, clipping or deduplication can discard the work.
export class Budget {
  private points = 1_000_000;
  private paths = 5_000;
  private operators = 100_000;
  private steps = 32_000_000;

  op(n = 1) {
    if ((this.operators -= n) < 0) throw failure("too-complex");
  }
  work(n = 1) {
    if ((this.steps -= n) < 0) throw failure("too-complex");
  }
  push(path: Pt[], ...points: Pt[]) {
    if ((this.points -= points.length) < 0) throw failure("too-complex");
    path.push(...points);
  }
  start(p: Pt) {
    const path: Pt[] = [];
    this.push(path, p);
    return path;
  }
  finish(paths: Pt[][], path: Pt[], close = false) {
    if (path.length < 2) return;
    if (--this.paths < 0) throw failure("too-complex");
    if (close && dist(path[0], path.at(-1)!) > 0) this.push(path, path[0]);
    paths.push(path);
  }
}
