/**
 * 도면 계산 일꾼. 읽기, 벡터화, 측정이 무거워 전부 화면 밖에서 돌립니다. 파일은 이 브라우저 밖으로 나가지 않습니다.
 * 파일은 한 번만 읽고, 값이 연달아 바뀌면 가운데 것은 건너뛰고 마지막 것만 계산합니다.
 */
import { requote, vectorFromFile, type Drawing, type Failure, type Layer, type PageInfo, type Price, type QuoteOptions, type Warning } from "@/lib/acrylic";
import { failure } from "@/lib/acrylic/pricing";
import { readXml } from "./xml";

export type Request = { seq: number; file?: File; options: QuoteOptions };
export type Shape = {
  /** 화면에 그릴 윤곽. 눈에 안 보이는 점을 뺀 것이라 치수를 재는 데 쓰지 않습니다 */
  outer: string; holes: string; open: string;
  box: { x: number; y: number; width: number; height: number };
  /** 윤곽이 많아 그어지는 움직임을 뺄 것 */
  heavy?: boolean;
};
/** 여러 쪽 파일에서 지금 계산한 쪽과 읽은 쪽들. 쪽이 하나면 pages 도 하나입니다 */
export type Pages = { page: number; pages: PageInfo[]; pageCount: number; pagesTruncated: boolean };
export type Result = Partial<Pages> & (
  | { seq: number; ok: false; code: string; message: string; layers: Layer[] }
  | {
      seq: number; ok: true;
      /** 크기를 알 수 없는 파일은 false. 모양만 있고 금액은 없습니다 */
      sized: boolean;
      layers: Layer[];
      shape: Shape;
      cutLengthMm: number; outerCount: number; holes: number;
      warnings: Warning[];
      /** 금액을 내도 되는 도면이면 그 금액. 크기를 모르거나 재단선이 경계에 걸리면(`quotable` 아님) null */
      price: Price | null;
    });

async function pixels(file: File, max: number) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = new OffscreenCanvas(Math.max(1, Math.round(bmp.width * s)), Math.max(1, Math.round(bmp.height * s)));
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
  return ctx.getImageData(0, 0, cv.width, cv.height);
}

/**
 * 화면에서 티가 안 나는 점을 뺍니다. 남긴 점에서 다음 점까지 곧게 그었을 때 사이의 점들이 `tol` 넘게 벗어나면 그 앞에서 끊습니다.
 * 꺾인 모서리는 벗어남이 커서 그대로 남습니다.
 */
function thin(d: string, tol: number, digits: number) {
  let out = "";
  for (const part of d.split("M")) {
    if (!part) continue;
    const closed = part.endsWith("Z"), xy = (closed ? part.slice(0, -1) : part).split("L").map((p) => p.split(",").map(Number));
    const put = (i: number) => { out += (i ? "L" : "M") + xy[i][0].toFixed(digits) + "," + xy[i][1].toFixed(digits); };
    const strays = (a: number, b: number) => {
      const [ax, ay] = xy[a], dx = xy[b][0] - ax, dy = xy[b][1] - ay, len = Math.hypot(dx, dy);
      for (let k = a + 1; k < b; k++) {
        const ex = xy[k][0] - ax, ey = xy[k][1] - ay;
        // 되돌아오는 선도 잡게, 이은 선분 밖으로 나간 점은 끝점까지의 거리로 잽니다
        const t = len ? (ex * dx + ey * dy) / (len * len) : 0;
        const off = len && t >= 0 && t <= 1 ? Math.abs(ex * dy - ey * dx) / len : Math.min(Math.hypot(ex, ey), Math.hypot(ex - dx, ey - dy));
        if (off > tol) return true;
      }
      return false;
    };
    put(0);
    for (let a = 0, b = 1; b < xy.length; b++) {
      if (b === xy.length - 1) { put(b); break; }
      if (b + 1 - a > 80 || strays(a, b + 1)) { put(b); a = b; }
    }
    if (closed) out += "Z";
  }
  return out;
}
const HEAVY = 120000;

function shapeOf(contours: { kind: string; d: string }[], box: Shape["box"]): Shape {
  const span = Math.max(box.width, box.height) || 1;
  const tol = span / 3600, digits = Math.max(0, Math.min(6, 4 - Math.floor(Math.log10(span))));
  const join = (kind: string) => contours.filter((c) => c.kind === kind).map((c) => thin(c.d, tol, digits)).join("");
  const outer = join("outer"), holes = join("hole"), open = join("open");
  return { outer, holes, open, box, heavy: outer.length + holes.length + open.length > HEAVY };
}

/** 단위 없는 도면을 미리 그릴 임시 크기. 길이가 있는 축을 100mm 로 봅니다(세로선 하나인 도면은 가로가 0) */
function provisional(d: Drawing): Pick<QuoteOptions, "widthMm" | "heightMm"> {
  let x0 = Infinity, x1 = -Infinity;
  for (const path of d.paths) for (const [x] of path) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  return x1 - x0 > 1e-9 ? { widthMm: 100 } : { heightMm: 100 };
}

let drawing: Drawing | null = null;
let broken: Failure | null = null;
let source: File | null = null;
let latest: Request | null = null;
let busy = false;

const asFailure = (e: unknown): Failure => {
  const f = e as Partial<Failure> | null;
  return f?.code && f.message ? (f as Failure) : failure("invalid-file");
};

async function read() {
  const file = source!;
  source = null;
  try {
    if (/\.svg$/i.test(file.name) || file.type === "image/svg+xml") {
      // 라이브러리는 개체 선언(<!ENTITY)이 든 글을 통째로 거절합니다. 일러스트레이터가 저장한 SVG 에 흔해서, 한도를 두고
      // 여기서 먼저 읽은 뼈대를 넘깁니다. 읽을 글이 이미 없으니 빈 SVG 를 껍데기로 보냅니다
      const root = readXml(await file.text());
      drawing = await vectorFromFile(new File(["<svg/>"], "drawing.svg"), { xml: () => root });
    } else drawing = await vectorFromFile(file, { image: pixels });
  }
  catch (e) { broken = asFailure(e); }
}

function run({ seq, options }: Request): Result {
  try {
    if (broken || !drawing) throw broken ?? failure("invalid-file");
    const sized = Boolean(drawing.unit || options.widthMm || options.heightMm);
    const quote = requote(drawing, sized ? options : { ...options, ...provisional(drawing) });
    const { page, pages, pageCount, pagesTruncated } = quote, sheet = { page, pages, pageCount, pagesTruncated };
    if (!quote.ok) return { seq, ok: false, code: quote.code, message: quote.message, layers: quote.layers, ...sheet };
    const { geometry, measure: m, warnings } = quote;
    return {
      seq, ok: true, sized, layers: quote.layers, price: sized && quote.quotable ? quote.price : null, ...sheet, shape: shapeOf(geometry.contours, m.bbox),
      cutLengthMm: m.cutLengthMm, outerCount: m.outerCount, holes: m.holes,
      warnings: sized ? warnings : warnings.filter((v) => v !== "thin-feature" && v !== "too-large"),
    };
  } catch (e) {
    const { code, message } = asFailure(e);
    return { seq, ok: false, code, message, layers: [] };
  }
}

const scope = self as unknown as { onmessage: (e: MessageEvent<Request>) => void; postMessage: (r: Result) => void };

async function drain() {
  if (busy) return;
  busy = true;
  while (latest) {
    if (source) await read();
    // 계산 사이에 도착한 새 값을 먼저 받아 오래된 계산을 건너뜁니다
    await new Promise((r) => setTimeout(r));
    const now: Request = latest;
    latest = null;
    scope.postMessage(run(now));
    await new Promise((r) => setTimeout(r));
  }
  busy = false;
}

scope.onmessage = ({ data }) => {
  if (data.file) source = data.file;
  latest = data;
  void drain();
};
