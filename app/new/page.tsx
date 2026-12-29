import type { Metadata } from "next";
import HomeClassic from "@/components/HomeClassic";
import JsonLd from "@/components/JsonLd";
import { newKeywords } from "@/config/new-landing";
import { seo, site } from "@/config/site";
import { pageMetadata } from "@/lib/seo";

/** `/new`. 화면은 예전 메인 홈 `components/HomeClassic.tsx` (2026-12-29 에 `/` 와 맞바꿈). 제목·설명·검색어는 이 주소의 것(전국, F38)을 그대로 둡니다. */
export const dynamic = "force-dynamic";

/** 홈(layout)의 «대전 …» keywords 대신 전국 검색어(F38) */
export const metadata: Metadata = { ...pageMetadata("/new"), keywords: newKeywords };

export default function NewHome() {
  return (
    <>
      {/* 이 페이지가 회사(layout 의 `#business`)의 한 페이지임을 검색엔진에 알립니다 */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          "@id": `${site.url}/new#webpage`,
          url: `${site.url}/new`,
          name: `${seo.pages["/new"].title} | ${site.name}`,
          description: seo.pages["/new"].description,
          inLanguage: "ko-KR",
          isPartOf: { "@type": "WebSite", name: site.name, url: `${site.url}/` },
          about: { "@id": `${site.url}/#business` },
        }}
      />
      <HomeClassic />
    </>
  );
}
