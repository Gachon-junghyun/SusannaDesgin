import { pageInfo } from "./pages.ts";
import { select } from "./layers.ts";
import { imageDataOf, layersFromImage, traceGray } from "../maker/trace.ts";
import { bezier, Budget, quoteStatus, type Drawing, type Pt } from "./curves.ts";
import { readDxf } from "./dxf.ts";
import { readPdf } from "./pdf.ts";
import { scaleTo, type Size } from "./measure.ts";
import { failure } from "./pricing.ts";
import { readSvg, type XmlReader } from "./svg.ts";

export type Readers = {
  includeLayers?: string[];
  xml?: XmlReader;
  image?: typeof imageDataOf;
};

export function traceImage(image: ImageData): Drawing {
  const budget = new Budget();
  const result: Drawing = { unit: null, paths: [], warnings: [] };
  // A single foreground mask avoids cutting boundaries between adjacent ink colours.
  for (const { gray } of layersFromImage(image, "colors", { k: 1 })) {
    for (const contour of traceGray(gray)) {
      const path: Pt[] = budget.start(contour[0][0]);
      for (const [, a, b, c] of contour) { budget.op(); bezier(budget, path, a, b, c); }
      budget.finish(result.paths, path, true);
    }
  }
  return result;
}

export const isImage = (file: File) => /\.(png|jpe?g|webp)$/i.test(file.name) ||
  /^image\/(png|jpeg|webp)$/i.test(file.type);

export async function vectorFromFile(file: File, readers: Readers = {}) {
  const drawing = await readFile(file, readers);
  const { layers, warnings, paths } = select(drawing, readers.includeLayers);
  return {
    ...drawing, ...pageInfo(drawing), layers, warnings,
    ...quoteStatus(paths.length > 0 && layers.some(l => l.included && l.contours > 0), warnings, Boolean(drawing.unit)),
    scaleTo(size: Size) { return scaleTo(this, size); },
  };
}

async function readFile(file: File, readers: Readers): Promise<Drawing> {
  if (file.size > 64 * 1024 * 1024) throw failure("too-complex");
  if (isImage(file)) return traceImage(await (readers.image ?? imageDataOf)(file, 1600));
  const ext = file.name.split(".").at(-1)?.toLowerCase();
  if (ext === "ai" || ext === "pdf" || file.type === "application/pdf") {
    const head = await file.slice(0, 1024).text();
    if (!head.includes("%PDF-") || head.trimStart().startsWith("%!PS"))
      throw failure(ext === "ai" ? "ai-not-pdf-compatible" : "invalid-file");
    return readPdf(new Uint8Array(await file.arrayBuffer()));
  }
  if (ext === "svg" || file.type === "image/svg+xml") return readSvg(await file.text(), readers.xml);
  if (ext === "dxf") return readDxf(await file.text());
  throw failure("unsupported-format");
}
