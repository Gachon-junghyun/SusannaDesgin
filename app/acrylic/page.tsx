import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BRAND } from "@/components/acrylic/company";
import { InquiryProvider } from "@/components/acrylic/inquiry";
import V1 from "@/components/acrylic/v1";
import { isItem } from "@/components/acrylic/v1/items";
import V2 from "@/components/acrylic/v2";
import { SHOW_ACRYLIC } from "@/config/flags";
import { noindexPaths, site } from "@/config/site";
import { getPreview } from "@/lib/preview";
import { ogImage } from "@/lib/seo";

/**
 * /acrylic: 아크릴 글자와 표지판 페이지 (F39). 머리말과 맨 아래까지 따로인 독립 페이지입니다.
 *
 * - 나중에 다른 주소로 떼어 낼 수 있게 `app/acrylic` `components/acrylic` `public/acrylic` 안에 모았습니다.
 * - 고른 것은 1안(`components/acrylic/v1`)입니다. `?v=2`(고르지 않은 2안)는 페이지를 연 뒤에도 관리자 미리보기와 개발 서버에서만 열립니다. 안마다 글꼴과 CSS 를 자기 폴더에 둡니다.
 * - `?item=letters|signs|drawing|group` 은 주문 구역의 그 품목을 연 채로 시작합니다(광고 링크용).
 * - 계산, 도면 읽기, 접수는 두 안이 같은 훅(`components/acrylic/use*.ts`)을 씁니다.
 * - `SHOW_ACRYLIC` 이 꺼져 있으면 관리자 미리보기(F23)와 개발 서버 말고는 404 입니다.
 */
export const dynamic = "force-dynamic";

const title = `${BRAND} | 아크릴 글자, 표지판, 도면 커팅`;
const description = "아크릴 글자, 표지판, 현판, 명패, 도면 커팅. 글자 단가 계산, 단가표, 도면 견적.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/acrylic" },
  openGraph: { type: "website", locale: "ko_KR", url: `${site.url}/acrylic`, siteName: site.name, title, description, images: [ogImage] },
  ...(noindexPaths.includes("/acrylic") ? { robots: { index: false, follow: false } } : {}),
};

export default async function AcrylicPage({ searchParams }: { searchParams: Promise<{ v?: string | string[]; item?: string | string[] }> }) {
  const preview = await getPreview();
  const inner = preview.on || process.env.NODE_ENV === "development";
  if (!SHOW_ACRYLIC && !inner) notFound();
  const { v, item } = await searchParams;
  return <InquiryProvider>{v === "2" && inner ? <V2 /> : <V1 item={isItem(item) ? item : null} />}</InquiryProvider>;
}
