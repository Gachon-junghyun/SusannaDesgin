import localFont from "next/font/local";

/**
 * 1안 글꼴: Pretendard(SIL OFL 1.1). 국내 쇼핑몰이 가장 많이 쓰는 글꼴이라 주문 칸이 낯설지 않습니다.
 * 본문 400, 제목 600, 금액과 단추 700. 글자만 추리고 안쪽 이름을 `Susanna Acrylic One` 으로 바꿨습니다(Pretendard 는 예약 이름).
 * core 는 화면에 쓰인 글자, rest 는 손님이 기입할 나머지 한글이라 필요할 때만 받습니다. 문구를 바꾸면 다시 추립니다.
 */
const core = localFont({
  src: [
    { path: "./fonts/pretendard-400-core.woff2", weight: "400" },
    { path: "./fonts/pretendard-600-core.woff2", weight: "600" },
    { path: "./fonts/pretendard-700-core.woff2", weight: "700" },
  ],
  variable: "--v1-core", display: "swap", adjustFontFallback: false, preload: false,
});
const rest = localFont({
  src: [
    { path: "./fonts/pretendard-400-rest.woff2", weight: "400" },
    { path: "./fonts/pretendard-600-rest.woff2", weight: "600" },
    { path: "./fonts/pretendard-700-rest.woff2", weight: "700" },
  ],
  variable: "--v1-rest", display: "swap", adjustFontFallback: false, preload: false,
});

export const v1Fonts = `${core.variable} ${rest.variable}`;
