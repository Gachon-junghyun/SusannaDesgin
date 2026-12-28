import localFont from "next/font/local";

/**
 * 2안 글꼴. Wanted Sans 400, 500, 700 을 추리고 안쪽 이름을 바꿨습니다(OFL 1.1).
 * 만든 법은 orchestra E2/fonts.py, 라이선스 전문은 fonts/OFL-WantedSans.txt.
 * core 는 화면에 쓰인 글자, rest 는 손님이 기입할 수 있는 나머지 한글이라 필요할 때만 받습니다.
 * 두 안 가운데 하나만 보일 때가 많아 미리 받지 않습니다.
 */
const core = localFont({
  src: [
    { path: "./fonts/400-core.woff2", weight: "400" },
    { path: "./fonts/500-core.woff2", weight: "500" },
    { path: "./fonts/700-core.woff2", weight: "700" },
  ],
  variable: "--v2-core", display: "swap", adjustFontFallback: false, preload: false,
});
const rest = localFont({
  src: [
    { path: "./fonts/400-rest.woff2", weight: "400" },
    { path: "./fonts/700-rest.woff2", weight: "700" },
  ],
  variable: "--v2-rest", display: "swap", adjustFontFallback: false, preload: false,
});

export const fontVariables = `${core.variable} ${rest.variable}`;
