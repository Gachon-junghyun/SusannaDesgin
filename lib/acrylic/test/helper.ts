import assert from "node:assert/strict";
import type { XmlNode } from "../svg.ts";
import { quoteFromFile, type QuoteOptions } from "../index.ts";

export function tinyXml(source: string) {
  const stack: XmlNode[] = [];
  let root: XmlNode | undefined;
  for (const token of source.match(/<[^>]+>|[^<]+/g) ?? []) {
    if (token.startsWith("</")) { stack.pop(); continue; }
    const tag = token.match(/^<(\w+)/)?.[1];
    if (!tag) { stack.at(-1)!.textContent += token; continue; }
    const attrs = new Map(Array.from(token.matchAll(/([\w:-]+)="([^"]*)"/g), m => [m[1], m[2]]));
    const node: XmlNode = { localName: tag, children: [], getAttribute: k => attrs.get(k) ?? null, textContent: "" };
    if (stack.length) (stack.at(-1)!.children as XmlNode[]).push(node);
    else root = node;
    if (!token.endsWith("/>")) stack.push(node);
  }
  return root!;
}

export const opts = { thickness: "3T", qty: 1 } as const;
export async function svg(body: string, options: Partial<QuoteOptions> = {}, attrs = 'width="100mm" height="100mm" viewBox="0 0 100 100"') {
  const file = new File(["<svg " + attrs + ">" + body + "</svg>"], "drawing.svg");
  const result = await quoteFromFile(file, { ...opts, ...options }, { xml: tinyXml });
  assert.ok(result.ok, JSON.stringify(result.ok ? null : result));
  return result;
}
export function check(title: string, actual: number, expected: number, percent = 0.1) {
  const error = Math.abs(actual - expected) / expected * 100;
  console.log(title, expected.toFixed(6), actual.toFixed(6), error.toFixed(6) + "%");
  assert.ok(error <= percent, title + " " + actual);
}
