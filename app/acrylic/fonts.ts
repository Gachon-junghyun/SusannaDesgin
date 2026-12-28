import localFont from "next/font/local";

/**
 * 아크릴 페이지 글꼴. 만든 법과 라이선스는 `fonts/README.md`.
 *
 * `core` 는 이 페이지에 쓰인 글자만, `rest` 는 손님이 기입할 수 있는 나머지 한글입니다.
 * 글꼴 순서가 core, rest 라서 rest 는 core 에 없는 글자가 화면에 나올 때만 내려받습니다.
 * 첫 화면에 필요한 어두운 안(기본)의 제목과 core 만 미리 받습니다.
 */
const titleDark = localFont({
  src: "./fonts/title-dark.woff2", weight: "400", variable: "--acr-title-dark", display: "swap", adjustFontFallback: false,
});
const titleLight = localFont({
  src: "./fonts/title-light.woff2", weight: "700", variable: "--acr-title-light", display: "swap", adjustFontFallback: false, preload: false,
});
const bodyDark = localFont({
  src: [
    { path: "./fonts/body-dark-400-core.woff2", weight: "400" },
    { path: "./fonts/body-dark-600-core.woff2", weight: "600" },
    { path: "./fonts/body-dark-700-core.woff2", weight: "700" },
  ],
  variable: "--acr-body-dark", display: "swap", adjustFontFallback: false,
});
const bodyDarkRest = localFont({
  src: [
    { path: "./fonts/body-dark-400-rest.woff2", weight: "400" },
    { path: "./fonts/body-dark-600-rest.woff2", weight: "600" },
    { path: "./fonts/body-dark-700-rest.woff2", weight: "700" },
  ],
  variable: "--acr-body-dark-rest", display: "swap", adjustFontFallback: false, preload: false,
});
const bodyLight = localFont({
  src: [
    { path: "./fonts/body-light-400-core.woff2", weight: "400" },
    { path: "./fonts/body-light-600-core.woff2", weight: "600" },
    { path: "./fonts/body-light-700-core.woff2", weight: "700" },
  ],
  variable: "--acr-body-light", display: "swap", adjustFontFallback: false, preload: false,
});
const bodyLightRest = localFont({
  src: [
    { path: "./fonts/body-light-400-rest.woff2", weight: "400" },
    { path: "./fonts/body-light-600-rest.woff2", weight: "600" },
    { path: "./fonts/body-light-700-rest.woff2", weight: "700" },
  ],
  variable: "--acr-body-light-rest", display: "swap", adjustFontFallback: false, preload: false,
});

export const fontVariables = [titleDark, titleLight, bodyDark, bodyDarkRest, bodyLight, bodyLightRest].map((f) => f.variable).join(" ");
