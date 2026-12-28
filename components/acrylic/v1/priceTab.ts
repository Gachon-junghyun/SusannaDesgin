/** 다른 구역의 단추가 단가표의 어느 칸을 열지 알리는 작은 통로. 스크롤은 링크(#prices)가 합니다. */
export type PriceTab = "letters" | "signs" | "cutting" | "group";

const EVENT = "v1-price";

export const openPrice = (tab: PriceTab) => dispatchEvent(new CustomEvent(EVENT, { detail: tab }));

export function onOpenPrice(fn: (tab: PriceTab) => void) {
  const h = (e: Event) => fn((e as CustomEvent<PriceTab>).detail);
  addEventListener(EVENT, h);
  return () => removeEventListener(EVENT, h);
}
