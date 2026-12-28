import { drawingAt, pageInfo } from "./pages.ts";
import { select } from "./layers.ts";
import type { Drawing, Layer, Warnings } from "./curves.ts";
import { acrylic, messages, type Thickness } from "../../config/acrylic.ts";
import { measure, type Size } from "./measure.ts";
import { cuttingQuote, failure, validQty, type Failure } from "./pricing.ts";
import { isImage, vectorFromFile, type Readers } from "./vector.ts";

export { cuttingQuote, countLetters, letterQuote, signQuote, type LetterOptions, type Price, type Failure, type Line } from "./pricing.ts";
export { type Thickness };
export type { Drawing, Layer, PageInfo, Warning, Warnings, QuoteReason, Box } from "./curves.ts";
export { measure, scaleTo, type Size } from "./measure.ts";
export { vectorFromFile, traceImage, type Readers } from "./vector.ts";
export type QuoteOptions = Size & {
  thickness: Thickness; qty: number; includeLayers?: string[]; ignoreBackground?: boolean;
  /** One-based page index. Omit to use the first sheet with cut contours. */
  page?: number;
};

function quoteFailure(code: Failure["code"], layers: Layer[] = [], warnings: Warnings = [], info = pageInfo()) {
  return { ...failure(code), layers, warnings, ...info };
}

export async function quoteFromFile(file: File, options: QuoteOptions, readers: Readers = {}) {
  try {
    const { thickness, qty, widthMm, heightMm } = options;
    if (!validQty(qty) || !Object.hasOwn(acrylic.cutting.perMeter, thickness)) return quoteFailure("invalid-input");
    if (isImage(file) && widthMm == null && heightMm == null) return quoteFailure("size-required");
    return requote(await vectorFromFile(file, readers), options);
  } catch (error) { return errorResult(error); }
}

export function requote(source: Drawing, options: QuoteOptions) {
  const info = pageInfo(source, options.page);
  const sheet = drawingAt(source, info.page);
  if (!sheet) return quoteFailure("invalid-input", [], source.warnings, pageInfo(source));
  let selected: ReturnType<typeof select> | undefined;
  try {
    const { thickness, qty } = options;
    if (!validQty(qty) || !Object.hasOwn(acrylic.cutting.perMeter, thickness)) return quoteFailure("invalid-input", [], sheet.warnings, info);
    selected = select(sheet, options.includeLayers);
    const { layers } = selected;
    if (!selected.paths.length) return quoteFailure("no-contours", layers, selected.warnings, info);
    const drawing = { ...sheet, ...selected };
    const { geometry, warnings, ...metrics } = measure(drawing, options);
    const price = cuttingQuote({
      thickness, qty, cutLengthMmPerPiece: metrics.cutLengthMm,
      plateWmm: metrics.bbox.width, plateHmm: metrics.bbox.height,
    });
    if (!price.ok) return quoteFailure(price.code, layers, warnings, info);
    const byId = new Map(layers.map(l => [l.id, l]));
    for (const l of layers) {
      if (l.included) { l.contours = 0; l.cutLengthMm = 0; }
      else l.cutLengthMm *= geometry.scaleFactor;
    }
    for (const line of geometry.contours) {
      const layer = byId.get(line.layerId)!;
      layer.contours++;
      layer.cutLengthMm += line.lengthMm;
    }
    const { quotable, reason } = metrics;
    return {
      ok: true as const, quotable, reason, ...info, layers, geometry, measure: metrics,
      price: { ...price, quotable }, warnings
    };
  } catch (error) {
    return errorResult(error, selected?.layers, selected?.warnings ?? sheet.warnings, info);
  }
}
function errorResult(error: unknown, layers?: Layer[], warnings?: Warnings, info?: ReturnType<typeof pageInfo>) {
  const code = (error as Failure | null)?.code;
  return quoteFailure(code && Object.hasOwn(messages, code) ? code : "invalid-file", layers, warnings, info);
}
