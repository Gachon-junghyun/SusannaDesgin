import { acrylic } from "@/config/acrylic";
import { won } from "../company";
import type { Part } from "../inquiry";
import type { IconName } from "./Icon";

const { letters, signs, cutting } = acrylic;

/**
 * 주문 구역의 품목 넷. id 는 주소의 `?item=` 값입니다(광고 링크로 바로 열림).
 * from 은 첫 화면 칸의 금액입니다. 낮은 단가에 조건(수량)이 있으면 그 조건을 같이 적습니다.
 */
export const items: { id: Part; name: string; tab: string; icon: IconName; from: string }[] = [
  { id: "letters", name: "아크릴 글자", tab: "아크릴 글자", icon: "letters", from: `한글 1자 ${won(Math.min(...letters["5T"], ...letters["10T"]))}부터` },
  { id: "signs", name: "표지판, 현판, 명패", tab: "표지판, 명패", icon: "signs", from: `1개 주문 ${won(Math.min(...signs.rows.map((r) => r[2])))}부터` },
  { id: "drawing", name: "도면 커팅", tab: "도면 커팅", icon: "cutting", from: `절단 1m ${won(Math.min(...Object.values(cutting.perMeter).map((p) => p[0])))}부터` },
  { id: "group", name: "단체 주문", tab: "단체 주문", icon: "group", from: `${parseInt(signs.tiers[3])}개 이상 1개 ${won(signs.rows[0][5])}` },
];

export const isItem = (v: unknown): v is Part => items.some((i) => i.id === v);
export const fees = `기본 작업비 ${won(acrylic.baseFee)}, 최소 주문 ${won(acrylic.minOrder)}, 부가세 별도`;
