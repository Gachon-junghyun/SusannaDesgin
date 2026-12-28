import { collector } from "./layers.ts";
import { apply, mul, rotateAt, scaleXYAt, translate } from "../maker/geom.ts";
import { arc, bezier, Budget, rad, sample, tau, type Affine, type Drawing, type Pt } from "./curves.ts";
import { failure } from "./pricing.ts";

type Pair = [number, string];
type Entity = { kind: string; data: Pair[]; vertices?: Entity[] };
const get = (e: Entity, k: number) => e.data.find(([code]) => code === k)?.[1];
const num = (e: Entity, k: number, fallback = 0) => Number(get(e, k) ?? fallback);
const xy = (e: Entity, k = 10): Pt => [num(e, k), num(e, k + 10)];

function vertices(e: Entity, code = 10) {
  const list: Entity[] = [];
  for (const pair of e.data) {
    if (pair[0] === code) list.push({ kind: "VERTEX", data: [] });
    list.at(-1)?.data.push(pair);
  }
  return list;
}

// Rational de Boor evaluation in homogeneous coordinates for each nonempty knot span.
function spline(budget: Budget, e: Entity, m: Affine) {
  const values = (k: number) => e.data.filter(([code]) => code === k).map(([, v]) => Number(v));
  const weights = values(41), knots = values(40);
  const pts = vertices(e).map(v => apply(m, xy(v)));
  if (!pts.length) {
    // Fit-only DXF lacks the original knots. Interpolate with continuous
    // tangents, honouring the optional endpoint derivative vectors.
    const fit = vertices(e, 11).map(v => xy(v, 11));
    if (fit.length < 2) return [];
    const path = budget.start(apply(m, fit[0]));
    const handle = (i: number, sign: number) => {
      const a = fit[Math.max(0, i - 1)], b = fit[Math.min(fit.length - 1, i + 1)];
      const endpoint = i === 0 ? 12 : i === fit.length - 1 ? 13 : 0;
      const factor = endpoint ? 1 : 0.5;
      const d = endpoint && get(e, endpoint) != null ? xy(e, endpoint) :
        [(b[0] - a[0]) * factor, (b[1] - a[1]) * factor];
      return apply(m, [fit[i][0] + sign * d[0] / 3, fit[i][1] + sign * d[1] / 3]);
    };
    for (let i = 1; i < fit.length; i++) bezier(budget, path, handle(i - 1, 1), handle(i, -1), apply(m, fit[i]));
    return path;
  }
  const n = pts.length, degree = num(e, 71, Math.min(3, n - 1));
  if (!Number.isInteger(degree) || degree < 1 || degree >= n || degree > 32) throw failure("invalid-file");
  if (!knots.length)
    for (let i = 0; i <= n + degree; i++) knots.push(Math.max(0, Math.min(n - degree, i - degree)));
  if (knots.length !== n + degree + 1) throw failure("invalid-file");
  const path: Pt[] = [];
  for (let i = degree; i < n; i++) {
    if (knots[i] >= knots[i + 1]) continue;
    const at = (t: number): Pt => {
      budget.work(degree * degree);
      const p = Array.from({ length: degree + 1 }, (_, j) => {
        const k = i - degree + j, w = weights[k] ?? 1;
        return [pts[k][0] * w, pts[k][1] * w, w];
      });
      for (let r = 1; r <= degree; r++) for (let j = degree; j >= r; j--) {
        const k = i - degree + j;
        const a = (t - knots[k]) / (knots[k + degree + 1 - r] - knots[k]);
        for (let d = 0; d < 3; d++) p[j][d] = p[j - 1][d] * (1 - a) + p[j][d] * a;
      }
      const [x, y, w] = p[degree];
      return [x / w, y / w];
    };
    const step = (knots[i + 1] - knots[i]) / degree;
    for (let j = 0; j < degree; j++) sample(budget, path, at, knots[i] + step * j, knots[i] + step * (j + 1));
  }
  return path;
}

function polyline(budget: Budget, e: Entity, m: Affine) {
  const verts = e.vertices ?? vertices(e);
  if (!verts.length) return [];
  const path = budget.start(apply(m, xy(verts[0])));
  const closed = num(e, 70) & 1;
  for (let i = 0; i < verts.length - 1 + closed; i++) {
    const a = xy(verts[i]), b = xy(verts[(i + 1) % verts.length]), bulge = num(verts[i], 42);
    if (Math.abs(bulge) < 1e-10) budget.push(path, apply(m, b));
    else {
      const k = (1 / bulge - bulge) / 4;
      const x = (a[0] + b[0]) / 2 - (b[1] - a[1]) * k, y = (a[1] + b[1]) / 2 + (b[0] - a[0]) * k;
      const r = Math.hypot(a[0] - x, a[1] - y);
      arc(budget, path, m, [x, y], r, r, 0, Math.atan2(a[1] - y, a[0] - x), 4 * Math.atan(bulge));
      path[path.length - 1] = apply(m, b);
    }
  }
  return path;
}

// DXF $INSUNITS codes in millimetres. Code zero needs a customer dimension.
const units = [0, 25.4, 304.8, 1609344, 1, 10, 1000, 1e6, 0.0000254, 0.0254, 914.4, 1e-7,
  1e-6, 0.001, 100, 10000, 1e5, 1e12, 1.495978707e14, 9.46073e18, 3.08568e19,
  1200000 / 3937, 100000 / 3937, 3600000 / 3937, 6336000000 / 3937];

export function readDxf(text: string): Drawing {
  const budget = new Budget();
  const entities: Entity[] = [];
  const hidden = new Set<string>();
  let unit = 0, readUnit = false;
  const lines = text.trim().matchAll(/([^\r\n]*)(?:\r\n?|\n|$)/g);
  let pairs = 0;
  for (const line of lines) {
    const next = lines.next();
    if (next.done) break;
    if (++pairs > 1_000_000) throw failure("too-complex");
    const code = Number(line[1]), value = next.value[1].trim();
    if (readUnit) unit = units[Number(value)] ?? 0;
    readUnit = code === 9 && value === "$INSUNITS";
    if (code === 0) entities.push({ kind: value.toUpperCase(), data: [] });
    else entities.at(-1)?.data.push([code, value]);
  }
  const blocks = new Map<string, { base: Pt; items: Entity[] }>();
  const items: Entity[] = [];
  let section = "", block: Entity[] | undefined;
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i];
    if (e.kind === "LAYER") {
      if (num(e, 62) < 0 || (num(e, 70) & 1)) hidden.add((get(e, 2) ?? "").toUpperCase());
      continue;
    }
    if (e.kind === "SECTION") { section = get(e, 2) ?? ""; continue; }
    if (e.kind === "ENDSEC") { section = ""; continue; }
    if (e.kind === "BLOCK") {
      block = []; blocks.set(get(e, 2) ?? "", { base: xy(e), items: block }); continue;
    }
    if (e.kind === "ENDBLK") { block = undefined; continue; }
    if (e.kind === "POLYLINE") {
      e.vertices = [];
      while (entities[i + 1]?.kind === "VERTEX") e.vertices.push(entities[++i]);
    }
    if (block) block.push(e);
    else if (!section || section === "ENTITIES") items.push(e);
  }
  const result: Drawing = { paths: [], warnings: [], unit: unit ? "mm" : null };
  const add = collector(result, budget);
  function draw(e: Entity, m: Affine, depth: number, parent = "") {
    budget.op();
    budget.work(e.data.length);
    if (depth > 40) throw failure("too-complex");
    if (num(e, 60) || num(e, 67)) return;
    const kind = e.kind;
    const own = get(e, 8), name = own && !(depth && own === "0") ? own : parent;
    if (hidden.has((name || "0").toUpperCase())) { result.skippedLayers = true; return; }
    let path: Pt[] = [];
    if (kind === "INSERT") {
      const def = blocks.get(get(e, 2) ?? "");
      if (!def) throw failure("invalid-file");
      const base = mul(m, mul(translate(...xy(e)), rotateAt(num(e, 50), 0, 0)));
      const local = mul(scaleXYAt(num(e, 41, 1), num(e, 42, 1), 0, 0), translate(-def.base[0], -def.base[1]));
      const rows = num(e, 71, 1), columns = num(e, 70, 1);
      if (!Number.isSafeInteger(rows) || !Number.isSafeInteger(columns) || rows < 1 || columns < 1)
        throw failure("invalid-file");
      for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
        budget.op();
        const mat = mul(base, mul(translate(i * num(e, 44), j * num(e, 45)), local));
        for (const item of def.items) draw(item, mat, depth + 1, name);
      }
      return;
    }
    if (kind === "LINE") budget.push(path, apply(m, xy(e)), apply(m, xy(e, 11)));
    else if (kind === "LWPOLYLINE" || kind === "POLYLINE") path = polyline(budget, e, m);
    else if (kind === "CIRCLE" || kind === "ARC" || kind === "ELLIPSE") {
      const ellipse = kind === "ELLIPSE", [dx, dy] = xy(e, 11);
      const r = ellipse ? Math.hypot(dx, dy) : num(e, 40);
      const start = ellipse ? num(e, 41) : rad(num(e, 50));
      const end = ellipse ? num(e, 42, tau) : rad(num(e, 51, 360));
      const sweep = end > start ? end - start : end - start + tau;
      arc(budget, path, m, xy(e), r, ellipse ? r * num(e, 40) : r, ellipse ? Math.atan2(dy, dx) : 0, start, sweep);
    } else if (kind === "SPLINE") path = spline(budget, e, m);
    else if (["TEXT", "MTEXT", "ATTRIB"].includes(kind)) add(name, name, [], ["text-not-outlined"]);
    else if (kind === "IMAGE") add(name, name, [], ["embedded-image"]);
    const paths: Pt[][] = [];
    budget.finish(paths, path, kind === "SPLINE" && !!(num(e, 70) & 1));
    if (paths.length) add(name, name, paths);
  }
  for (const item of items) draw(item, scaleXYAt(unit || 1, -(unit || 1), 0, 0), 0);
  return result;
}
