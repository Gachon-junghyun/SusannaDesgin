import { assemblePages, maxPages } from "./pages.ts";
import { collector, type Clip } from "./layers.ts";
import { apply, I, mul, rotateAt } from "../maker/geom.ts";
import { bezier, bounds, Budget, type Affine, type Drawing, type Pt } from "./curves.ts";
import { array, dict, objects, Reader, type Dict, type Value } from "./pdf-objects.ts";
import { failure } from "./pricing.ts";

// Applied in physical coordinates, after the page rotation and UserUnit.
const pageToleranceMm = 0.1;

export async function readPdf(data: Uint8Array): Promise<Drawing> {
  const budget = new Budget();
  const { catalog, find, resolve, dictionary, content } = await objects(data, budget);
  function layer(ref: Value): [string, string] {
    if (!ref) return ["", ""];
    const group = dictionary(ref);
    if (group.Type === "/OCMD") ref = array(group.OCGs)[0];
    const raw = String(resolve(dictionary(ref).Name) ?? "(").slice(1);
    const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
    const name = new TextDecoder(raw.startsWith("\xfe\xff") ? "utf-16be" : raw.startsWith("\xff\xfe") ? "utf-16le" : "utf-8").decode(bytes);
    return [name, typeof ref === "string" ? ref : name];
  }
  const list = (v: Value) => array(resolve(v));
  const config = dictionary(dictionary(catalog.OCProperties).D);
  const off = new Set(list(config.OFF)), on = new Set(list(config.ON));
  function hidden(v: Value): boolean {
    if (!v) return false;
    const d = dictionary(v);
    if (d.Type === "/OCMD") {
      const states = array(d.OCGs).map(g => off.has(g) || config.BaseState === "/OFF" && !on.has(g));
      if (d.P === "/AllOn") return states.some(Boolean);
      if (d.P === "/AllOff") return !states.every(Boolean);
      if (d.P === "/AnyOff") return !states.some(Boolean);
      return states.every(Boolean);
    }
    return off.has(v) || config.BaseState === "/OFF" && !on.has(v);
  }
  // Walk the page tree in Kids order. Count leaves even if Count is missing.
  // Count the remaining leaves, but never expand their content streams.
  const leaves: Dict[] = [];
  let pageCount = 0;
  function walk(node: Dict, parent: Dict, depth: number) {
    budget.op();
    if (depth > 48) throw failure("too-complex");
    if (node.Type === "/Page" || !node.Kids) {
      pageCount++;
      if (pageCount <= maxPages) leaves.push({ ...parent, ...node });
      return;
    }
    const inherited = leaves.length < maxPages ? { ...parent, ...node } : {};
    for (const kid of list(node.Kids)) walk(dictionary(kid), inherited, depth + 1);
  }
  walk(catalog.Pages ? dictionary(catalog.Pages) : find("/Page"), {}, 0);
  if (!leaves.length) throw failure("invalid-file");

  // Expansion, decompression and geometry budgets belong to the entire file.
  let remaining = 64 * 1024 * 1024, calls = 10000;
  async function readPage(page: Dict): Promise<Drawing> {
    const result: Drawing = { unit: "mm", paths: [], warnings: [], pageCount };
    const add = collector(result, budget);
    const unit = Number(resolve(page.UserUnit) ?? 1) * 25.4 / 72;
    if (!(unit > 0)) throw failure("invalid-file");
    const pageMatrix = mul(rotateAt(Number(resolve(page.Rotate) ?? 0), 0, 0), [unit, 0, 0, -unit, 0, 0]);
    const [x, y, u, v] = list(page.CropBox ?? page.MediaBox).map(Number);
    const initialClips: Clip[] = [];
    if (u > x && v > y) {
      result.board = bounds([[apply(pageMatrix, [x, y]), apply(pageMatrix, [u, v])]]);
      const b = result.board;
      const left = b.x - pageToleranceMm, top = b.y - pageToleranceMm;
      const right = b.x + b.width + pageToleranceMm, bottom = b.y + b.height + pageToleranceMm;
      initialClips.push([[[left, top], [right, top], [right, bottom], [left, bottom]]]);
    }

    async function paint(source: string, resources: Dict, initial: Affine, depth: number, inherited: Value = undefined, clips: Clip[] = []) {
      if (depth > 32 || --calls < 0 || (remaining -= source.length) < 0) throw failure("too-complex");
      const reader = new Reader(source, 0, budget);
      const groups: Value[] = [], saved: Clip[][] = [];
      const current = () => groups.length ? groups.at(-1) : inherited;
      const matrices: Affine[] = [], layers: boolean[] = [];
      const baseClips = clips;
      let m = initial, args: Value[] = [], clipping = false;
      let path: Pt[] = [], pending: Pt[][] = [];
      const end = (close = false) => { budget.finish(pending, path, close); path = []; };
      while (reader.pos < source.length) {
        const token = reader.read();
        if (token === undefined) break;
        if (typeof token !== "string" || token.startsWith("/") || token.startsWith("(")) {
          args.push(token); continue;
        }
        budget.op();
        const op = token, values = args; args = [];
        if (op === "BDC" || op === "BMC") {
          const prop = values[1];
          const ref = typeof prop === "string" && prop.startsWith("/")
            ? dictionary(resources.Properties)[prop.slice(1)] : prop;
          groups.push(values[0] === "/OC" && ref ? ref : current());
          layers.push(!!layers.at(-1) || values[0] === "/OC" && hidden(ref));
          if (values[0] === "/OC" && ref && !layers.at(-1)) add(...layer(ref));
          continue;
        }
        if (op === "EMC") { layers.pop(); groups.pop(); continue; }
        if (op === "BI") {
          if (!layers.at(-1)) add(...layer(current()), [], ["embedded-image"]);
          const endImage = /\sEI(?=\s|$)/g;
          endImage.lastIndex = reader.pos;
          if (!endImage.test(source)) throw failure("invalid-file");
          reader.pos = endImage.lastIndex;
          continue;
        }
        if (layers.at(-1)) continue;
        const point = (i: number) => apply(m, [Number(values[i]), Number(values[i + 1])]);
        switch (op) {
          case "q": saved.push(clips); matrices.push(m); break;
          case "Q": clips = saved.pop() ?? baseClips; m = matrices.pop() ?? initial; break;
          case "cm": m = mul(m, values.map(Number) as Affine); break;
          case "m": end(); path = budget.start(point(0)); break;
          case "l": budget.push(path, point(0)); break;
          case "c": bezier(budget, path, point(0), point(2), point(4)); break;
          case "v": bezier(budget, path, path.at(-1)!, point(0), point(2)); break;
          case "y": bezier(budget, path, point(0), point(2), point(2)); break;
          case "h": if (path.length) budget.push(path, path[0]); break;
          case "re": {
            end();
            const [x, y, w, h] = values.map(Number);
            budget.push(path, apply(m, [x, y]), apply(m, [x + w, y]), apply(m, [x + w, y + h]), apply(m, [x, y + h]), apply(m, [x, y]));
            break;
          }
          case "W": case "W*": clipping = true; break;
          case "f": case "F": case "f*": case "B": case "B*": case "b": case "b*":
          case "S": case "s": case "n":
            end(["b", "b*", "s"].includes(op));
            // W and W* become effective only after the current paint operation.
            if (op !== "n") {
              for (const p of pending) {
                if (/^[fFbB]/.test(op) && p.at(-1) !== p[0]) budget.push(p, p[0]);
                add(...layer(current()), [p], [], clips);
              }
            }
            if (clipping) {
              budget.work(clips.length);
              clips = [...clips, pending];
            }
            pending = []; clipping = false; break;
          case "Tj": case "TJ": case "'": case '"': add(...layer(current()), [], ["text-not-outlined"]); break;
          case "Do": {
            const ref = dictionary(resources.XObject)[String(values[0]).slice(1)];
            const form = dictionary(ref);
            if (hidden(form.OC)) break;
            if (form.Subtype === "/Image") add(...layer(form.OC ?? current()), [], ["embedded-image"]);
            else if (form.Subtype === "/Form") {
              const matrix = form.Matrix ? list(form.Matrix).map(Number) as Affine : I;
              await paint(await content(ref), form.Resources ? dictionary(form.Resources) : resources, mul(m, matrix), depth + 1, form.OC ?? current(), clips);
            } else throw failure("invalid-file");
            break;
          }
        }
      }
    }
    const refs = Array.isArray(resolve(page.Contents)) ? list(page.Contents) : array(page.Contents);
    const parts: string[] = [];
    let size = 0;
    for (const ref of refs) {
      const part = await content(ref);
      if ((size += part.length) > remaining) throw failure("too-complex");
      parts.push(part);
    }
    await paint(parts.join("\n"), dict(resolve(page.Resources)), pageMatrix, 0, undefined, initialClips);
    return result;
  }

  const sheets: Drawing[] = [];
  for (const leaf of leaves) sheets.push(await readPage(leaf));
  return assemblePages(sheets, pageCount);
}
