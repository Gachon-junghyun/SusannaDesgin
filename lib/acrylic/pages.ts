import { bounds, pageData, type Drawing, type PageInfo } from "./curves.ts";
import { select } from "./layers.ts";

export const maxPages = 20;

function describe(drawing: Drawing, index: number, hasContours: boolean): PageInfo {
  const board = drawing.board ?? (drawing.paths.length ? bounds(drawing.paths) : undefined);
  return {
    index, hasContours,
    widthMm: drawing.unit && board ? board.width : 0,
    heightMm: drawing.unit && board ? board.height : 0,
  };
}

// Decide once using the default layer rules and the same deduplication as pricing.
// A sheet containing only annotations or a zero-length path must not win.
export function assemblePages(sheets: Drawing[], pageCount: number): Drawing {
  const pages = sheets.map((sheet, i) => {
    const { layers, warnings } = select(sheet);
    sheet.layers = layers;
    sheet.warnings = warnings;
    return describe(sheet, i + 1, layers.some(l => l.included && l.contours > 0));
  });
  const page = pages.find(p => p.hasContours)?.index ?? 1;
  return {
    ...sheets[page - 1],
    page, pages, pageCount, pagesTruncated: pageCount > pages.length,
    [pageData]: sheets,
  };
}

export function pageInfo(source?: Drawing, page = source?.page ?? (source ? 1 : 0)) {
  const pageCount = source?.pageCount ?? (source ? 1 : 0);
  const pages = source?.pages ?? (source ? [describe(source, 1, !!source.paths.length)] : []);
  return { page, pages, pageCount, pagesTruncated: source?.pagesTruncated ?? false };
}

export function drawingAt(source: Drawing, page: number) {
  if (!Number.isInteger(page) || page < 1) return undefined;
  if (page === (source.page ?? 1)) return source;
  return source[pageData]?.[page - 1];
}
