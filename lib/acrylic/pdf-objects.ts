import type { Budget } from "./curves.ts";
import { failure } from "./pricing.ts";

export type Value = number | string | Value[] | Dict | undefined;
export interface Dict { [key: string]: Value }
export const dict = (v: Value): Dict => typeof v === "object" && !Array.isArray(v) ? v : {};
export const array = (v: Value): Value[] => Array.isArray(v) ? v : v == null ? [] : [v];
type Entry = { value: Value; raw?: Uint8Array; decoded?: Promise<Uint8Array> };
const invalid = () => failure("invalid-file");

// Keep byte offsets intact, including the C1 range mapped differently by Windows-1252.
export function binary(data: Uint8Array) {
  const chunks: string[] = [];
  for (let i = 0; i < data.length; i += 8192) chunks.push(String.fromCharCode(...data.subarray(i, i + 8192)));
  return chunks.join("");
}

export class Reader {
  source: string;
  pos: number;
  budget: Budget;
  constructor(source: string, pos: number, budget: Budget) { this.source = source; this.pos = pos; this.budget = budget; }
  skip() {
    const gap = /(?:[\s\0]|%[^\r\n]*)*/y;
    gap.lastIndex = this.pos;
    gap.exec(this.source);
    this.pos = gap.lastIndex;
  }
  read(depth = 0): Value {
    this.budget.work(16);
    if (depth > 64) throw failure("too-complex");
    this.skip();
    const s = this.source, start = this.pos;
    if (start >= s.length) return;
    const c = s[this.pos++];
    if (c === "<" && s[this.pos] === "<") {
      this.pos++;
      const values: Dict = Object.create(null);
      for (; ;) {
        this.skip();
        if (s.startsWith(">>", this.pos)) { this.pos += 2; return values; }
        const name = this.read(depth + 1);
        if (typeof name !== "string" || !name.startsWith("/")) throw invalid();
        values[name.slice(1)] = this.read(depth + 1);
      }
    }
    if (c === "[") {
      const values: Value[] = [];
      for (; ;) {
        this.skip();
        if (s[this.pos] === "]") { this.pos++; return values; }
        if (this.pos >= s.length) throw invalid();
        values.push(this.read(depth + 1));
      }
    }
    if (c === "(") {
      let nesting = 1;
      while (nesting && this.pos < s.length) {
        const ch = s[this.pos++];
        if (ch === "\\") this.pos++;
        else if (ch === "(") nesting++;
        else if (ch === ")") nesting--;
      }
      return "(" + s.slice(start + 1, this.pos - 1).replace(/\\([0-7]{1,3}|\r\n?|\n|.)/g, (_, v: string) =>
        /^[0-7]/.test(v) ? String.fromCharCode(parseInt(v, 8)) :
          ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", "\r": "", "\n": "", "\r\n": "" } as Record<string, string>)[v] ?? v);
    }
    if (c === "<") {
      const end = s.indexOf(">", this.pos);
      if (end < 0) throw invalid();
      this.pos = end + 1;
      const hex = s.slice(start + 1, end).replace(/\s/g, "");
      return "(" + (hex + "0").replace(/(..)/g, (_, v) => String.fromCharCode(parseInt(v, 16))).slice(0, Math.ceil(hex.length / 2));
    }
    const word = /[^\s\0()[\]<>/%]+/y;
    word.lastIndex = c === "/" ? this.pos : start;
    const match = word.exec(s);
    if (!match) throw invalid();
    this.pos = word.lastIndex;
    if (c === "/") return "/" + match[0].replace(/#([\da-f]{2})/gi, (_, v) => String.fromCharCode(parseInt(v, 16)));
    const n = Number(match[0]);
    if (!Number.isFinite(n)) return match[0];
    const ref = /\s+\d+\s+R\b/y;
    ref.lastIndex = this.pos;
    if (ref.test(s)) { this.pos = ref.lastIndex; return "@" + n; }
    return n;
  }
}

function png(data: Uint8Array, params: Dict) {
  const predictor = Number(params.Predictor ?? 1);
  if (predictor === 1) return data;
  if (predictor < 10 || predictor > 15) throw invalid();
  const bits = Number(params.BitsPerComponent ?? 8) * Number(params.Colors ?? 1);
  const stride = Math.ceil(bits * Number(params.Columns ?? 1) / 8), bpp = Math.ceil(bits / 8);
  if (!(stride > 0 && bpp > 0) || data.length % (stride + 1)) throw invalid();
  const out = new Uint8Array(data.length / (stride + 1) * stride);
  let i = 0, j = 0;
  while (i < data.length) {
    const mode = data[i++];
    if (mode > 4) throw invalid();
    for (let x = 0; x < stride; x++, j++) {
      const a = x >= bpp ? out[j - bpp] : 0, b = out[j - stride] || 0, c = x >= bpp ? out[j - stride - bpp] || 0 : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      out[j] = data[i++] + [0, a, b, Math.floor((a + b) / 2), paeth][mode];
    }
  }
  return out;
}

export async function objects(data: Uint8Array, budget: Budget) {
  const source = binary(data);
  const entries = new Map<number, Entry>();
  const header = /(\d+)\s+\d+\s+obj\b|\btrailer\b/g;
  let root: Value;
  for (let match; (match = header.exec(source));) {
    const reader = new Reader(source, header.lastIndex, budget);
    const value = reader.read(), meta = dict(value);
    if (meta.Encrypt && meta.Encrypt !== "null") throw failure("encrypted");
    if (!match[1] || meta.Type === "/XRef") root = meta.Root ?? root;
    if (!match[1]) { header.lastIndex = reader.pos; continue; }
    const entry: Entry = { value };
    entries.set(+match[1], entry);
    reader.skip();
    if (source.startsWith("stream", reader.pos)) {
      const newline = /stream[ \t]*(?:\r\n?|\n)/y;
      newline.lastIndex = reader.pos;
      if (!newline.test(source)) throw invalid();
      const start = newline.lastIndex;
      let end = start + Number(meta.Length);
      if (!Number.isSafeInteger(end) || end < start || !/^\s*endstream/.test(source.slice(end, end + 30))) {
        end = source.indexOf("endstream", start);
        if (end < 0) throw invalid();
        if (source[end - 1] === "\n") end--;
        if (source[end - 1] === "\r") end--;
      }
      entry.raw = data.subarray(start, end);
      reader.pos = source.indexOf("endstream", end) + 9;
    }
    const end = source.indexOf("endobj", reader.pos);
    if (end < 0) throw invalid();
    header.lastIndex = end + 6;
  }
  const entry = (v: Value) => typeof v === "string" && v.startsWith("@") ? entries.get(+v.slice(1)) : undefined;
  const resolve = (v: Value): Value => entry(v)?.value ?? v;
  const dictionary = (v: Value) => dict(resolve(v));
  let remaining = 64 * 1024 * 1024;
  async function decode(e: Entry) {
    if (!e.raw) throw invalid();
    let bytes = e.raw;
    const meta = dict(e.value);
    const params = array(resolve(meta.DecodeParms));
    for (const [index, filter] of array(resolve(meta.Filter)).entries()) {
      if (filter !== "/FlateDecode" && filter !== "/Fl") throw invalid();
      const stream = new Blob([new Uint8Array(bytes)]).stream().pipeThrough(new DecompressionStream("deflate"));
      const reader = stream.getReader();
      const chunks: Uint8Array[] = [];
      let length = 0;
      for (; ;) {
        const { value, done } = await reader.read();
        if (done) break;
        if ((remaining -= value.length) < 0) { await reader.cancel(); throw failure("too-complex"); }
        chunks.push(value); length += value.length;
      }
      bytes = new Uint8Array(length);
      let pos = 0;
      for (const chunk of chunks) { bytes.set(chunk, pos); pos += chunk.length; }
      bytes = png(bytes, dictionary(params[index]));
    }
    return bytes;
  }
  const stream = (e: Entry) => e.decoded ??= decode(e);
  // Sequential scanning also accepts traditional xref tables and repaired files.
  // For compressed objects, use the xref stream's owner and index when present.
  const compressed = new Map<number, [number, number]>();
  for (const e of entries.values()) {
    const d = dict(e.value);
    if (d.Type !== "/XRef") continue;
    const bytes = await stream(e), widths = array(d.W).map(Number);
    const ranges = array(d.Index ?? [0, d.Size]).map(Number);
    if (widths.length !== 3 || widths.some(w => !Number.isInteger(w) || w < 0 || w > 8)) throw invalid();
    let pos = 0;
    const field = (width: number) => {
      let n = 0;
      for (let i = 0; i < width; i++) n = n * 256 + bytes[pos++];
      if (pos > bytes.length) throw invalid();
      return n;
    };
    for (let i = 0; i < ranges.length; i += 2) {
      if (!Number.isSafeInteger(ranges[i + 1]) || ranges[i + 1] < 0) throw invalid();
      budget.work(ranges[i + 1]);
      if (ranges[i + 1] > 1000000) throw failure("too-complex");
      for (let j = 0; j < ranges[i + 1]; j++) {
        const type = widths[0] ? field(widths[0]) : 1, a = field(widths[1]), b = field(widths[2]);
        if (type === 2) compressed.set(ranges[i] + j, [a, b]);
      }
    }
  }
  for (const [id, e] of [...entries]) {
    const d = dict(e.value);
    if (d.Type !== "/ObjStm") continue;
    const s = binary(await stream(e)), first = Number(d.First);
    const pairs = s.slice(0, first).trim().split(/\s+/).map(Number);
    if (pairs.length < 2 * Number(d.N)) throw invalid();
    for (let i = 0; i < Number(d.N); i++) {
      const key = pairs[i * 2], location = compressed.get(key);
      if (location ? location[0] !== id || location[1] !== i : entries.has(key)) continue;
      entries.set(key, { value: new Reader(s, first + pairs[i * 2 + 1], budget).read() });
    }
  }
  function find(type: string) {
    for (const e of entries.values()) if (dict(e.value).Type === type) return dict(e.value);
    return {};
  }
  async function content(v: Value) {
    const e = entry(v);
    if (!e) throw invalid();
    return binary(await stream(e));
  }
  return { catalog: root ? dictionary(root) : find("/Catalog"), find, resolve, dictionary, content, entry };
}
