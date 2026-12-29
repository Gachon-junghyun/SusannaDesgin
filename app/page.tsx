import HomeLine from "@/components/HomeLine";
import JsonLd from "@/components/JsonLd";
import { site } from "@/config/site";

/** 메인 홈 `/`. 화면은 `components/HomeLine.tsx` (2026-12-29 에 `/new` 와 맞바꿈). 제목·설명은 `app/layout.tsx` 의 홈 값 그대로입니다. */

/**
 * 요청 시 렌더링합니다.
 *
 * ISR(`revalidate`)을 쓰지 않는 이유: Cloudflare 배포에서 ISR 은 별도 캐시 저장소가
 * 있어야 하는데, 없으면 요청마다 재생성을 시도하다 타임아웃이 납니다.
 * 덕분에 관리자가 사진을 바꾸면 10분 기다릴 필요 없이 곧바로 반영됩니다.
 *
 * 🟢 2026-10-11 부터 **HTML 캐시는 Next 바깥, 워커 앞(`worker.mjs`)에 있습니다** — 손님
 *    화면만 60초 담고 뒤에서 새로 그립니다. 아래 문단은 «Next 안에서는» 왜 안 되는지의 기록입니다.
 *
 * ⚠️ Next 안에는 **HTML 캐시가 없습니다.** `next.config.ts` 의 `headers()` 는 동적 페이지에
 *    적용되지 않고(Next 가 `no-cache` 를 직접 붙임), `public/_headers` 는 정적 자산
 *    전용입니다. 즉 방문 1회 = SSR 1회 + DB 조회 1~2회.
 *    지역 업체 트래픽에선 무료 한도에 한참 못 미치지만, 커지면 Cloudflare Cache Rules
 *    또는 R2 를 붙여 ISR 을 되살리는 게 정석입니다. (docs/ARCHITECTURE.md §7)
 */
export const dynamic = "force-dynamic";

/**
 * 검색 결과에 뜨는 **사이트 이름**을 정합니다.
 *
 * 이게 없으면 구글이 도메인(`susannadesign.co.kr`)을 그대로 씁니다. 실제로
 * 2026-07-27 검색 결과가 그랬습니다. `og:site_name` 도 이미 "수산나디자인" 인데
 * 구글 문서상 **`WebSite` 구조화 데이터가 가장 우선하는 신호**라 따로 넣습니다.
 * (신호 우선순위: WebSite 구조화 데이터 → og:site_name → title → 제목 태그)
 *
 * ⚠️ **홈에만 넣습니다.** 구글은 도메인 최상위 홈페이지의 `WebSite` 만 인정하고
 *    하위 경로(`/works` 등)의 것은 무시합니다. 그래서 `app/layout.tsx` 의
 *    LocalBusiness 와 달리 이 파일에 둡니다. 한 도메인에 사이트 이름은 하나뿐입니다.
 */
const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: site.name,
  alternateName: [site.legalName, site.nameEn],
  url: site.url,
};

export default function Home() {
  return (
    <>
      <JsonLd data={websiteJsonLd} />
      <HomeLine />
    </>
  );
}
