import { uniqueContours } from "./measure.ts";
import { bounds, warningList, type Budget, type Drawing, type Pt, type Source, type Warning } from "./curves.ts";

export type Clip = Pt[][];

// Partition each segment at boundary intersections, including concave clips.
function classify(budget: Budget, path: Pt[], clip: Clip) {
  const edges = clip.reduce((n, ring) => n + ring.length, 0);
  budget.work(edges + path.length);
  const b = bounds(clip), a = bounds([path]);
  if (a.x > b.x + b.width || a.y > b.y + b.height || a.x + a.width < b.x || a.y + a.height < b.y) return 0;
  const cross = (x: number, y: number, u: number, v: number) => x * v - y * u;
  let visible = false, outside = false;
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i - 1], dx = path[i][0] - x, dy = path[i][1] - y;
    budget.work(edges);
    const cuts = [0, 1];
    for (const ring of clip) for (let j = 0; j < ring.length; j++) {
      const [u, v] = ring[j], [r, s] = ring[(j + 1) % ring.length];
      const det = cross(dx, dy, r - u, s - v);
      if (!det) continue;
      const t = cross(u - x, v - y, r - u, s - v) / det, k = cross(u - x, v - y, dx, dy) / det;
      if (t > 1e-9 && t < 1 - 1e-9 && k >= 0 && k <= 1) cuts.push(t);
    }
    cuts.sort((a, b) => a - b);
    for (let k = 1; k < cuts.length; k++) {
      if (cuts[k] - cuts[k - 1] < 1e-9) continue;
      budget.work(edges);
      const t = (cuts[k] + cuts[k - 1]) / 2, X = x + t * dx, Y = y + t * dy;
      let inside = false, edge = false;
      for (const ring of clip) for (let j = 0; j < ring.length; j++) {
        const [u, v] = ring[j], [r, s] = ring[(j + 1) % ring.length];
        if ((Y > v) !== (Y > s) && X < u + (Y - v) * (r - u) / (s - v)) inside = !inside;
        if (Math.abs(cross(X - u, Y - v, r - u, s - v)) < 1e-8 && (X - u) * (X - r) + (Y - v) * (Y - s) <= 1e-8) edge = true;
      }
      if (inside || edge) visible = true; else outside = true;
      if (visible && outside) return 2;
    }
  }
  return visible ? 1 : 0;
}

export function collector(d: Drawing, budget: Budget) {
  const map = new Map<string, Source>();
  d.sources = []; d.pathIds = [];
  return (name: string, id = name, paths: Pt[][] = [], warnings: Warning[] = [], clips: Clip[] = []) => {

    let source = map.get(id);
    if (!source) {
      source = { name, id, warnings: [] }; map.set(id, source); d.sources!.push(source);
    }
    for (const p of paths) {
      const states = clips.map(c => classify(budget, p, c));
      if (states.includes(0)) continue;
      if (states.includes(2)) warnings.push("clipped");
      d.paths.push(p); d.pathIds!.push(id);
    }
    for (const w of warnings) if (!source.warnings.includes(w)) source.warnings.push(w);
  };
}

export function select(d: Drawing, ids?: string[]) {
  const sources = d.sources?.length ? d.sources : [{ id: "", name: "", warnings: d.warnings }];
  const cuts = sources.filter(s => /재단|커팅|컷|칼선|도무송|cut|laser/i.test(s.name));
  const preferred = cuts.length ? cuts : sources.filter(s => !/치수|안내|가이드|설명|주석|조립|완성|참고|접착|dim|guide|note/i.test(s.name));
  const chosen = new Set(ids ?? (preferred.length ? preferred : sources).map(s => s.id));
  const layers = sources.map(({ id, name }) => ({ id, name, contours: 0, cutLengthMm: 0, included: chosen.has(id) }));
  const cached = new Map(d.layers?.map(l => [l.id, l]));
  const grouped = new Map<string, Pt[][]>();
  const byId = new Map(layers.map(l => [l.id, l]));
  const warnings = new Set(sources.filter(s => chosen.has(s.id)).flatMap(s => s.warnings));
  if (d.skippedLayers || layers.some(l => !l.included)) warnings.add("layers-skipped");
  const paths: Pt[][] = [], pathIds: string[] = [];
  d.paths.forEach((p, i) => {
    const id = d.pathIds?.[i] ?? "", layer = byId.get(id)!;
    if (!cached.has(id)) {
      const group = grouped.get(id) ?? [];
      group.push(p); grouped.set(id, group);
    }
    if (layer.included) { paths.push(p); pathIds.push(id); }
  });
  for (const layer of layers) {
    const previous = cached.get(layer.id);
    if (previous) {
      layer.contours = previous.contours;
      layer.cutLengthMm = previous.cutLengthMm;
      continue;
    }
    const group = grouped.get(layer.id) ?? [];
    const contours = uniqueContours({ paths: group, unit: d.unit, warnings: [] });
    layer.contours = contours.length;
    layer.cutLengthMm = contours.reduce((sum, c) => sum + c.length, 0);
  }
  return { layers, paths, pathIds, warnings: warningList(warnings, d.pageCount) };
}
