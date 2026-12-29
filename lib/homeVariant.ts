/**
 * 두 홈 나눠 보기 (F37, 2026-11-20 사람 결정).
 *
 * 사람: «new 페이지로 온 사람은 캐시로 저장했다가 홈 로고 누르면 new 페이지가 뜰 수 있도록
 *       … 전국, 원래 잘 안 되는 사람들을 기준으로 조금 비교하고 싶거든».
 *
 * - `/new` 에 들어온 브라우저는 `localStorage` 에 «new», `/` 에 들어온 브라우저는 «main» 을 남깁니다(`components/RememberHome.tsx`, 마지막 것이 이김).
 * - 그 브라우저에서는 머리띠 로고(홈)가 `/` 대신 `/new` 로 갑니다(`components/Header.tsx`).
 * - GA 에는 `home_variant`(new / main) 를 사용자 속성으로 실어 둡니다. GA 보고서에서 이 값으로 가르려면
 *   GA 관리 화면에서 «맞춤 측정기준» 하나를 등록해야 합니다 — 사람이 합니다. 등록 전에도 «방문 페이지»(/new 와 /) 로 가를 수 있습니다.
 *
 * 🔁 **2026-12-29 두 홈의 화면을 맞바꿨습니다.** `/` = 새 화면(`HomeLine`), `/new` = 예전 홈(`HomeClassic`). 값은 주소를 뜻합니다: `/` 는 «main», `/new` 는 «new».
 *   예전에 `/new` 를 본 손님이 로고를 눌러 예전 홈으로 가지 않게 저장 이름을 `_2` 로 바꿔 묶음을 새로 시작했습니다.
 *   GA 의 `home_variant` 는 12-29 앞뒤로 뜻이 다릅니다. 그 전 «new» 가 새 화면이고, 그 뒤로는 «main» 이 새 화면입니다.
 *
 * 🔴 서버(cookies)를 안 씁니다 — 공개 페이지는 정적으로 남아야 합니다(ARCHITECTURE A3). 그래서 브라우저 저장소만 씁니다.
 */
export const HOME_VARIANT_KEY = "susanna_home_variant_2";
export type HomeVariant = "new" | "main";

export function readHomeVariant(): HomeVariant | null {
  try {
    const v = window.localStorage.getItem(HOME_VARIANT_KEY);
    return v === "new" || v === "main" ? v : null;
  } catch {
    return null; // 사생활 보호 모드 등 저장소가 막히면 나누지 않습니다(그냥 / 로 갑니다)
  }
}

/** 이 브라우저의 홈 주소 — 저장된 값이 «new» 면 /new */
export function homeHref(): "/" | "/new" {
  return readHomeVariant() === "new" ? "/new" : "/";
}

/**
 * 들어온 홈을 기록합니다 — 마지막에 들어온 홈이 이깁니다(2026-11-20 사람: «new 에서 다시 홈으로 들어가면 홈으로 업데이트되게»).
 * `/new` 를 거친 사람도 `/` 에 직접 들어오면(주소 입력, 검색 결과) «main» 으로 바뀌고, 그 뒤 로고는 `/` 로 갑니다.
 */
export function rememberHome(v: HomeVariant) {
  try {
    window.localStorage.setItem(HOME_VARIANT_KEY, v);
  } catch {
    /* 저장 못 하면 나누지 않습니다 */
  }
  const g = (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag;
  if (typeof g === "function") g("set", "user_properties", { home_variant: readHomeVariant() ?? v });
}
