import { collector, type Clip } from "./layers.ts";
import { apply, I, mul, rotateAt, scaleXYAt, translate } from "../maker/geom.ts";
import { arc, bezier, Budget, numbers, rad, tau, type Affine, type Drawing, type Pt } from "./curves.ts";
import { failure } from "./pricing.ts";

export interface XmlNode {
  localName: string;
  children: ArrayLike<XmlNode>;
  textContent: string | null;
  getAttribute(name: string): string | null;
}
export type XmlReader = (xml: string) => XmlNode;
const dom: XmlReader = xml => new DOMParser().parseFromString(xml, "image/svg+xml").documentElement;
const px = 25.4 / 96;
const units: Record<string, number> = { mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, px };
function size(s: string | null, scale = px) {
  if (!s || s.endsWith("%")) return 0;
  const suffix = s.trim().match(/[a-z]+$/i)?.[0].toLowerCase();
  return parseFloat(s) * (suffix ? units[suffix] / scale : 1);
}

function transform(budget: Budget, s: string) {
  let m = I;
  for (const [, op, params] of s.matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    budget.op();
    const v = numbers(params), [x, y, z] = v;
    let next: Affine;
    switch (op) {
      case "matrix": next = v as Affine; break;
      case "translate": next = translate(x, y ?? 0); break;
      case "scale": next = scaleXYAt(x, y ?? x, 0, 0); break;
      case "rotate": next = rotateAt(x, y ?? 0, z ?? 0); break;
      case "skewX": next = [1, 0, Math.tan(rad(x)), 1, 0, 0]; break;
      case "skewY": next = [1, Math.tan(rad(x)), 0, 1, 0, 0]; break;
      default: throw failure("invalid-file");
    }
    m = mul(m, next);
  }
  return m;
}

// SVG endpoint notation to a rotated ellipse in the original user space.
function endpointArc(budget: Budget, path: Pt[], m: Affine, a: Pt, b: Pt, rx: number, ry: number,
  angle: number, large: number, sweep: number) {
  if (!rx || !ry) { budget.push(path, apply(m, b)); return; }
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const dx = (a[0] - b[0]) / 2, dy = (a[1] - b[1]) / 2;
  const x = (cos * dx + sin * dy) / rx, y = (cos * dy - sin * dx) / ry;
  const r = x * x + y * y;
  if (!r) return;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, 1 / r - 1));
  const cx = k * y, cy = -k * x;
  const center: Pt = [(a[0] + b[0]) / 2 + cos * rx * cx - sin * ry * cy, (a[1] + b[1]) / 2 + sin * rx * cx + cos * ry * cy];
  const start = Math.atan2(y - cy, x - cx);
  let delta = Math.atan2(-y - cy, -x - cx) - start;
  if (sweep && delta < 0) delta += tau;
  if (!sweep && delta > 0) delta -= tau;
  const scale = Math.max(1, Math.sqrt(r));
  arc(budget, path, m, center, rx * scale, ry * scale, angle, start, delta);
  path[path.length - 1] = apply(m, b);
}

function readPath(budget: Budget, d: string, m: Affine, paths: Pt[][]) {
  // Consume one token at a time so a huge path cannot allocate an unbounded
  // match array before the shared operation limit gets a chance to run.
  const tokens = d.matchAll(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z]/gi);
  const next = () => tokens.next().value?.[0] as string | undefined;
  let token = next();
  let cmd = "", last = "";
  let p: Pt = [0, 0], start = p, ctrl = p;
  let path: Pt[] = [];
  const num = () => {
    const n = Number(token);
    token = next();
    if (!Number.isFinite(n)) throw failure("invalid-file");
    return n;
  };
  const flag = () => {
    const s = token;
    if (!s || !/^[01]/.test(s)) throw failure("invalid-file");
    token = s.length > 1 ? s.slice(1) : next();
    return +s[0];
  };
  while (token !== undefined) {
    budget.op();
    if (/^[a-z]$/i.test(token)) { cmd = token; token = next(); }
    const op = cmd.toUpperCase(), rel = cmd !== op;
    const point = (): Pt => [num() + (rel ? p[0] : 0), num() + (rel ? p[1] : 0)];
    const reflect = (): Pt => [2 * p[0] - ctrl[0], 2 * p[1] - ctrl[1]];
    if (!path.length && op !== "M") budget.push(path, apply(m, p));
    switch (op) {
      case "M":
        budget.finish(paths, path);
        start = p = point(); path = budget.start(apply(m, p));
        cmd = rel ? "l" : "L"; break;
      case "Z":
        budget.finish(paths, path, true); path = []; p = start; cmd = ""; break;
      case "H": case "V": case "L":
        p = op === "H" ? [num() + (rel ? p[0] : 0), p[1]] :
          op === "V" ? [p[0], num() + (rel ? p[1] : 0)] : point();
        budget.push(path, apply(m, p)); break;
      case "C": case "S": {
        const a = op === "C" ? point() : /[CS]/.test(last) ? reflect() : p;
        ctrl = point(); p = point();
        bezier(budget, path, apply(m, a), apply(m, ctrl), apply(m, p)); break;
      }
      case "Q": case "T": {
        ctrl = op === "Q" ? point() : /[QT]/.test(last) ? reflect() : p;
        const handle = (q: Pt) => apply(m, [(q[0] + 2 * ctrl[0]) / 3, (q[1] + 2 * ctrl[1]) / 3]);
        const a = handle(p); p = point();
        bezier(budget, path, a, handle(p), apply(m, p)); break;
      }
      case "A": {
        const rx = Math.abs(num()), ry = Math.abs(num()), angle = rad(num());
        const large = flag(), sweep = flag(), end = point();
        endpointArc(budget, path, m, p, end, rx, ry, angle, large, sweep); p = end; break;
      }
      default: throw failure("invalid-file");
    }
    last = op;
  }
  budget.finish(paths, path);
}

type Style = Record<string, string>;
function declarations(s: string): Style {
  const out: Style = {};
  for (const item of s.toLowerCase().split(";")) {
    const [key, value] = item.split(":");
    if (value) out[key.trim()] = value.replace(/!important/g, "").trim();
  }
  return out;
}
function matches(el: XmlNode, selector: string) {
  const parts = selector.match(/[#.]?[\w-]+/g) ?? [];
  return parts.length && parts.every(s => s.startsWith(".")
    ? el.getAttribute("class")?.split(/\s+/).includes(s.slice(1))
    : s.startsWith("#") ? el.getAttribute("id") === s.slice(1) : el.localName === s);
}

type View = { width: number; height: number; sx: number; sy: number };
type Instance = { width?: number; height?: number };

// Map the local viewBox to its viewport in parent user units.
function viewport(el: XmlNode, width: number, height: number): Affine {
  const [x, y, w, h] = numbers(el.getAttribute("viewBox") ?? "");
  if (!(w > 0 && h > 0)) return I;
  let sx = width / w, sy = height / h, tx = 0, ty = 0;
  const align = el.getAttribute("preserveAspectRatio") ?? "xMidYMid meet";
  if (!align.includes("none")) {
    sx = sy = align.includes("slice") ? Math.max(sx, sy) : Math.min(sx, sy);
    tx = (width - sx * w) * (align.includes("xMin") ? 0 : align.includes("xMax") ? 1 : 0.5);
    ty = (height - sy * h) * (align.includes("YMin") ? 0 : align.includes("YMax") ? 1 : 0.5);
  }
  return [sx, 0, 0, sy, tx - sx * x, ty - sy * y];
}

export function readSvg(xml: string, reader: XmlReader = dom): Drawing {
  if (/<!ENTITY/i.test(xml)) throw failure("invalid-file");
  const budget = new Budget();
  const root = reader(xml);
  if (root.localName !== "svg") throw failure("invalid-file");
  const ids = new Map<string, XmlNode>();
  const rules: [string, Style][] = [];
  function collect(el: XmlNode, depth = 0) {
    if (depth > 100) throw failure("too-complex");
    budget.work();
    const id = el.getAttribute("id");
    if (id) ids.set(id, el);
    if (el.localName === "style") {
      const css = (el.textContent ?? "").replace(/\/\*[\s\S]*?\*\//g, "");
      for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
        for (const selector of selectors.split(",")) rules.push([selector.trim(), declarations(body)]);
    }
    for (const child of Array.from(el.children)) collect(child, depth + 1);
  }
  collect(root);
  const [, , w, h] = numbers(root.getAttribute("viewBox") ?? "");
  const width = size(root.getAttribute("width")) * px, height = size(root.getAttribute("height")) * px;
  const known = !!(width || height) || (!w &&
    /\b(?:x|y|x1|y1|x2|y2|width|height|r|rx|ry|cx|cy)\s*=\s*["'][^"']*\d(?:mm|cm|in|pt|px)["']/i.test(xml));
  const result: Drawing = { paths: [], warnings: [], unit: known ? "mm" : null };
  const base = known ? px : 1;
  const W = width || (height && h ? height * w / h : w);
  const H = height || (W && w ? W * h / w : h);
  const matrix: Affine = w > 0 && h > 0 ? viewport(root, W, H) : [base, 0, 0, base, 0, 0];
  if (W && H) result.board = { x: 0, y: 0, width: W, height: H };
  const rootView = { width: W / matrix[0], height: H / matrix[3], sx: matrix[0], sy: matrix[3] };
  const add = collector(result, budget);
  function visit(el: XmlNode, parent: Affine, inherited: Style, depth: number, used = false,
    name = "", id = "", clips: Clip[] = [], capture?: Clip, view: View = rootView, instance?: Instance) {
    budget.op();
    budget.work(rules.length);
    if (depth > 100) throw failure("too-complex");
    const tag = el.localName, attr = (k: string) => el.getAttribute(k) ?? "";
    if (["defs", "clipPath", "mask", "style", "pattern", "marker", "metadata"].includes(tag) ||
      tag === "symbol" && !used) return;
    if (depth === 1 && tag === "g") {
      id = attr("id") || attr("inkscape:label");
      name = (attr("inkscape:label") || id).replace(/_x([0-9a-f]{2,4})_/gi, (_, v) => String.fromCharCode(parseInt(v, 16)));
    }
    const style: Style = { ...inherited, display: "inline", "clip-path": "" };
    for (const key of ["display", "visibility", "fill", "stroke", "opacity", "fill-opacity", "stroke-opacity"])
      if (attr(key)) style[key] = attr(key).trim().toLowerCase();
    for (const [sel, props] of rules) if (matches(el, sel)) Object.assign(style, props);
    Object.assign(style, declarations(attr("style")));
    if (style.display === "none" || parseFloat(style.opacity) <= 0) return;
    let m = mul(parent, transform(budget, attr("transform")));
    const n = (k: string) => {
      const s = attr(k), vertical = ["y", "height", "ry", "cy", "y1", "y2"].includes(k);
      if (s.endsWith("%")) return parseFloat(s) / 100 * (vertical ? view.height : view.width);
      return size(s, known ? vertical ? view.sy : view.sx : px);
    };
    if (depth && (tag === "svg" || tag === "symbol")) {
      const width = instance?.width ?? (attr("width") ? n("width") : view.width);
      const height = instance?.height ?? (attr("height") ? n("height") : view.height);
      if (width <= 0 || height <= 0) return;
      const local = viewport(el, width, height);
      m = mul(m, mul(translate(n("x"), n("y")), local));
      view = { width: width / local[0], height: height / local[3], sx: view.sx * local[0], sy: view.sy * local[3] };
    }
    const refId = (style["clip-path"] || attr("clip-path")).match(/url\(\s*['"]?#([^'") ]+)/)?.[1];
    const clip = refId && ids.get(refId);
    if (clip && !capture) {
      const ring: Clip = [];
      for (const child of Array.from(clip.children)) visit(child, mul(m, transform(budget, clip.getAttribute("transform") ?? "")), {}, depth + 1, false, name, id, [], ring, view);
      clips = [...clips, ring];
    }
    if (tag === "use") {
      const ref = attr("href") || attr("xlink:href");
      const target = ref.startsWith("#") && ids.get(ref.slice(1));
      if (target) visit(target, mul(m, translate(n("x"), n("y"))), style, depth + 1, true, name, id, clips, capture, view, {
        width: attr("width") ? n("width") : undefined,
        height: attr("height") ? n("height") : undefined,
      });
      return;
    }
    if (["svg", "g", "symbol", "a", "switch"].includes(tag)) {
      for (const child of Array.from(el.children)) visit(child, m, style, depth + 1, false, name, id, clips, capture, view);
      return;
    }
    if (["hidden", "collapse"].includes(style.visibility) ||
      (style.fill === "none" || tag === "line" || parseFloat(style["fill-opacity"]) <= 0) &&
      (style.stroke === "none" || parseFloat(style["stroke-opacity"]) <= 0)) return;
    const paths: Pt[][] = [], path: Pt[] = [];
    if (tag === "path") readPath(budget, attr("d"), m, paths);
    else if (tag === "rect") {
      const x = n("x"), y = n("y"), w = n("width"), h = n("height");
      if (w <= 0 || h <= 0) return;
      const a = Math.min(w / 2, attr("rx") ? n("rx") : n("ry"));
      const b = Math.min(h / 2, attr("ry") ? n("ry") : n("rx"));
      if (a > 0 && b > 0) {
        const centers: Pt[] = [[x + w - a, y + b], [x + w - a, y + h - b], [x + a, y + h - b], [x + a, y + b]];
        centers.forEach((c, i) => {
          const corner: Pt[] = [];
          arc(budget, corner, m, c, a, b, 0, (i - 1) * tau / 4, tau / 4);
          for (const p of corner) path.push(p);
        });
      } else for (const [u, v] of [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]) budget.push(path, apply(m, [u, v]));
      budget.finish(paths, path, true);
    } else if (tag === "circle" || tag === "ellipse") {
      const a = n(tag === "circle" ? "r" : "rx"), b = tag === "circle" ? a : n("ry");
      if (a > 0 && b > 0) arc(budget, path, m, [n("cx"), n("cy")], a, b);
      budget.finish(paths, path, true);
    } else if (["line", "polyline", "polygon"].includes(tag)) {
      if (tag === "line") {
        budget.push(path, apply(m, [n("x1"), n("y1")]), apply(m, [n("x2"), n("y2")]));
      } else {
        const coords = attr("points").matchAll(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi);
        for (const [x] of coords) {
          const y = coords.next();
          if (y.done) throw failure("invalid-file");
          budget.push(path, apply(m, [Number(x), Number(y.value[0])]));
        }
      }
      budget.finish(paths, path, tag === "polygon");
    } else if (tag === "text") add(name, id, [], ["text-not-outlined"]);
    else if (tag === "image") add(name, id, [], ["embedded-image"]);
    if (capture) capture.push(...paths); else if (paths.length) add(name, id, paths, [], clips);
  }
  visit(root, matrix, { fill: "black", stroke: "none" }, 0);
  return result;
}
