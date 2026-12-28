import { site } from "@/config/site";

/** 화면에 쓰는 회사 이름. 원본은 `config/site.ts` 의 법인명이고 띄어쓰기만 뺍니다. */
export const COMPANY = site.legalName.replace(/\s/g, "");

export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
