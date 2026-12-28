import { acrylic } from "@/config/acrylic";
import { site } from "@/config/site";

/** 화면에 쓰는 회사 이름. 원본은 `config/site.ts` 의 법인명이고 띄어쓰기만 뺍니다. */
export const COMPANY = site.legalName.replace(/\s/g, "");

/** 페이지 이름. 머리말, 첫 화면, 문의 제목에 씁니다. */
export const BRAND = acrylic.brand;

export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
