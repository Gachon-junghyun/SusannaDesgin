// 상대 주소인 까닭: `node --test` 로 바로 돌려 볼 수 있게(별칭 @/ 는 node 가 모릅니다)
import type { XmlNode } from "../../lib/acrylic/svg.ts";
import { failure } from "../../lib/acrylic/pricing.ts";

/**
 * SVG 를 일꾼(Web Worker) 안에서 읽는 작은 XML 해석기. 일꾼에는 DOMParser 가 없고, 화면에서 읽으면 큰 파일에서 화면이 멈춥니다.
 * 도면에 필요한 것만 합니다: 태그, 속성, CDATA, 주석, 문서 형식 선언 안의 단순한 개체(일러스트레이터가 이름 공간 주소에 씁니다).
 * 바깥 파일은 부르지 않고, 개체 안의 개체는 풀지 않으며, 긴 개체는 거절해 작은 파일이 크게 불어나는 일을 막습니다.
 */
const MAX_NODES = 200000;
/** 뒤 단계가 되부름으로 훑으므로 깊이를 막아 둡니다 */
const MAX_DEPTH = 400;
const MAX_TEXT = 40 * 1024 * 1024;
const MAX_ENTITY = 300;

const basic: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

export function readXml(source: string): XmlNode {
  if (source.length > MAX_TEXT) throw failure("too-complex");
  const entities = new Map(Object.entries(basic));
  const decode = (s: string) => !s.includes("&") ? s : s.replace(/&(#x[\da-f]+|#\d+|[\w:.-]+);/gi, (all, k: string) => {
    if (k[0] !== "#") return entities.get(k) ?? all;
    const code = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });

  type Open = { name: string; children: XmlNode[]; text: string[]; node: XmlNode };
  const stack: Open[] = [];
  let root: XmlNode | null = null, count = 0, i = 0;
  const text = (s: string) => { const top = stack.at(-1); if (top && s) top.text.push(s); };
  const until = (mark: string, from: number) => {
    const end = source.indexOf(mark, from);
    if (end < 0) throw failure("invalid-file");
    return end;
  };

  while (i < source.length) {
    const lt = source.indexOf("<", i);
    if (lt < 0) break;
    if (lt > i) text(decode(source.slice(i, lt)));
    if (source.startsWith("<!--", lt)) { i = until("-->", lt + 4) + 3; continue; }
    if (source.startsWith("<![CDATA[", lt)) { const end = until("]]>", lt); text(source.slice(lt + 9, end)); i = end + 3; continue; }
    if (source.startsWith("<?", lt)) { i = until("?>", lt) + 2; continue; }
    if (source.startsWith("<!", lt)) {
      const sub = source.indexOf("[", lt), close = until(">", lt);
      if (sub > 0 && sub < close) {
        const end = until("]", sub);
        for (const [, k, , v] of source.slice(sub, end).matchAll(/<!ENTITY\s+([\w:.-]+)\s+(["'])([^"']*)\2\s*>/g)) {
          if (v.length > MAX_ENTITY) throw failure("too-complex");
          if (!basic[k]) entities.set(k, v);
        }
        i = until(">", end) + 1;
      } else i = close + 1;
      continue;
    }
    if (source[lt + 1] === "/") {
      const end = until(">", lt), top = stack.pop();
      if (!top || top.name !== source.slice(lt + 2, end).trim()) throw failure("invalid-file");
      top.node.textContent = top.text.join("");
      i = end + 1;
      continue;
    }

    // 여는 태그. 속성 값 안의 > 를 태그 끝으로 보지 않게 따옴표를 따라갑니다
    let end = lt + 1, quote = "";
    for (; end < source.length; end++) {
      const c = source[end];
      if (quote) { if (c === quote) quote = ""; } else if (c === '"' || c === "'") quote = c; else if (c === ">") break;
    }
    if (end >= source.length) throw failure("invalid-file");
    const single = source[end - 1] === "/", body = source.slice(lt + 1, single ? end - 1 : end);
    const name = /^[^\s/>]+/.exec(body)?.[0];
    if (!name) throw failure("invalid-file");
    if (++count > MAX_NODES || stack.length > MAX_DEPTH) throw failure("too-complex");
    const attrs = new Map<string, string>();
    for (const m of body.slice(name.length).matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attrs.set(m[1], decode(m[2] ?? m[3]));
    const children: XmlNode[] = [];
    const node: XmlNode = { localName: name.slice(name.indexOf(":") + 1), children, textContent: "", getAttribute: (k) => attrs.get(k) ?? null };
    const parent = stack.at(-1);
    if (parent) parent.children.push(node); else if (!root) root = node; else throw failure("invalid-file");
    if (!single) stack.push({ name, children, text: [], node });
    i = end + 1;
  }
  if (!root || stack.length) throw failure("invalid-file");
  return root;
}
