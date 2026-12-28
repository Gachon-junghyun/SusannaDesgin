"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { won } from "../company";
import type { Part } from "../inquiry";
import { load, save } from "../saved";
import { useDrawing } from "../useDrawing";
import { groupKinds, useGroupOrder } from "../useGroupOrder";
import { useLetters } from "../useLetters";
import { signRows, useSigns } from "../useSigns";
import { isItem, items } from "./items";

/**
 * 주문 구역의 상태. 첫 화면의 칸, 다섯 장의 단추, 휴대폰 아래 막대, 주문 구역이 같은 것을 봅니다.
 * 고른 품목은 주소의 `?item=` 에, 고른 규격은 sessionStorage 에 남습니다. 파일은 남기지 않습니다.
 */
type Saved = {
  item: Part; picked: boolean;
  letters: { text: string; thickness: string; height: number; qty: string };
  signs: { row: number; qty: string };
  drawing: { thickness: string; qty: string };
  group: { form: Record<"building" | "blocks" | "floors" | "kind", string>; qty: string };
};
const text = (v: unknown, max: number): v is string => typeof v === "string" && v.length <= max;

function useOrderState(initial: Part | null) {
  const letters = useLetters(), signs = useSigns(), drawing = useDrawing(), group = useGroupOrder();
  const [item, setItem] = useState<Part>(initial ?? "letters");
  const [picked, setPicked] = useState(Boolean(initial));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const s = load<Partial<Saved>>("order");
    /* eslint-disable react-hooks/set-state-in-effect -- 브라우저 저장소는 첫 그림 뒤에만 읽힙니다 */
    if (s?.letters) {
      const { text: word, thickness, height, qty } = s.letters, t = letters.thicknesses.find((x) => x === thickness);
      if (text(word, 30)) letters.setText(word);
      if (t) letters.setThickness(t);
      if (letters.heights.some((h) => h === height)) letters.setHeight(height);
      if (text(qty, 6)) letters.setQty(qty);
    }
    if (s?.signs) {
      if (signRows[s.signs.row]) signs.setRow(s.signs.row);
      if (text(s.signs.qty, 6)) signs.setQty(s.signs.qty);
    }
    if (s?.drawing) {
      const t = drawing.thicknesses.find((x) => x === s.drawing!.thickness);
      if (t) drawing.setThickness(t);
      if (text(s.drawing.qty, 6)) drawing.setQty(s.drawing.qty);
    }
    if (s?.group) {
      const { form, qty } = s.group;
      if (form && Object.values(form).every((v) => text(v, 80)) && groupKinds.includes(form.kind)) group.setForm(form);
      if (text(qty, 6)) group.setQty(qty);
    }
    if (!initial && isItem(s?.item)) setItem(s.item);
    if (s?.picked) setPicked(true);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    // 광고 링크(?item=)로 처음 들어온 손님은 바로 주문 구역으로. 새로 고침과 뒤로 가기는 보던 자리를 지킵니다
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (initial && !location.hash && nav?.type === "navigate") document.getElementById("order")?.scrollIntoView({ behavior: "instant" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 한 번만
  }, []);

  const stored: Saved = {
    item, picked,
    letters: { text: letters.text, thickness: letters.thickness, height: letters.height, qty: letters.qtyText },
    signs: { row: signs.row, qty: signs.qtyText },
    drawing: { thickness: drawing.thickness, qty: drawing.qtyText },
    group: { form: group.form, qty: group.qtyText },
  };
  const json = JSON.stringify(stored);
  useEffect(() => { if (ready) save("order", JSON.parse(json)); }, [ready, json]);

  const select = (id: Part) => {
    setItem(id);
    setPicked(true);
    const url = new URL(location.href);
    url.searchParams.set("item", id);
    history.replaceState(null, "", url.pathname + url.search);
  };
  const signTotal = (sum: typeof signs.sum) => (sum ? (sum.manual ? "별도 견적" : won(sum.total)) : "");
  /** 지금 품목의 합계 글과 담기. 빈 글이면 아직 금액이 없습니다 */
  const now = {
    letters: { total: letters.sum ? won(letters.sum.total) : letters.canSend ? "별도 견적" : "", canSend: letters.canSend, send: () => letters.send() },
    signs: { total: signTotal(signs.sum), canSend: signs.canSend, send: signs.send },
    drawing: { total: drawing.total, canSend: drawing.canSend, send: drawing.send },
    group: { total: signTotal(group.sum), canSend: group.canSend, send: group.send },
  }[item];

  return {
    letters, signs, drawing, group, item, picked, select, now,
    name: items.find((i) => i.id === item)!.name,
    /** 주문 칸을 한 번이라도 만졌음 */
    touch: () => setPicked(true),
    /** 품목을 열고 주문 구역으로 갑니다. 초점도 그 품목의 탭으로 옮깁니다 */
    go: (id: Part) => {
      select(id);
      document.getElementById("order")?.scrollIntoView({ behavior: "instant" });
      document.getElementById(`v1-tab-${id}`)?.focus({ preventScroll: true });
    },
  };
}

const Context = createContext<ReturnType<typeof useOrderState> | null>(null);

export function OrderProvider({ initial, children }: { initial: Part | null; children: React.ReactNode }) {
  return <Context.Provider value={useOrderState(initial)}>{children}</Context.Provider>;
}

export function useOrder() {
  const v = useContext(Context);
  if (!v) throw new Error("OrderProvider 안에서만 씁니다");
  return v;
}

/** 주문 구역의 한 품목으로 가는 링크. 스크립트가 붙기 전에는 주소로 갑니다 */
export function ItemLink({ item, onClick, ...rest }: { item: Part } & Omit<React.ComponentProps<"a">, "href">) {
  const { go } = useOrder();
  return (
    <a {...rest} href={`?item=${item}#order`} onClick={(e) => {
      onClick?.(e);
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      go(item);
    }} />
  );
}
