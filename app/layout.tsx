import type { Metadata, Viewport } from "next";
import dynamic from "next/dynamic";
import Script from "next/script";
import { Gowun_Batang } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FloatingBar from "@/components/FloatingBar";
import PreviewBar from "@/components/PreviewBar";
import ClarityGate from "@/components/ClarityGate";
import SiteChrome from "@/components/SiteChrome";
import { MAKER_BETA, MAKER_IN_NAV, NEW_LINE_HERO, SHOW_ACRYLIC, SHOW_FONTS, SHOW_MAKER, SHOW_PRODUCTS } from "@/config/flags";
import { agentIntake, seo, site } from "@/config/site";
import { clarityBootstrap, gaBootstrap } from "@/lib/analytics";
import { getPreview } from "@/lib/preview";
import { ogImage } from "@/lib/seo";

/**
 * 관리자가 공개 화면을 돌아다니는 동안 로그인 토큰을 갱신합니다 (F23).
 *
 * 🔴 **서버 레이아웃의 `next/dynamic` 만으로는 분할이 안 됩니다**(2026-10-24 실측 — 손님 첫 화면에
 * Supabase 220KB 가 들어 있었음). 그래서 `SessionKeeper` 안의 effect 에서 `import()` 로 받습니다.
 * `SessionKeeper` 를 고칠 때 Supabase 를 다시 정적으로 import 하지 마세요 — ARCHITECTURE F34.
 */
const SessionKeeper = dynamic(() => import("@/components/admin/SessionKeeper"));

/**
 * 사이트 글꼴 — 고운바탕(류양희 · OFL · 400·700) 하나로 제목·본문을 다 씁니다 (2026-09-19).
 *
 * 대표님이 눈누(noonnu.cc/font_page/733)에서 골랐고, 같은 글꼴이 구글 폰트에 있어
 * `next/font/google` 로 붙였습니다 — 빌드 때 받아 자체 호스팅하고 글자 범위별로 잘게
 * 쪼개져 화면에 있는 조각만 내려갑니다. 눈누 CDN 의 woff 는 굵기당 1.6~1.8MB 통파일입니다.
 * 이날 관리자 미리보기(F23)로 페이퍼로지·프리텐다드·고운바탕을 차례로 보고 정했습니다 —
 * 경위는 `docs/ARCHITECTURE.md` F23-b.
 *
 * ⚠️ 굵기가 400·700 뿐이라 `font-black`(900) 자리도 700 으로 그려집니다. 알고 둔 것입니다.
 * ⚠️ 자간: `tracking-tight` 의 값은 `globals.css` `@theme` 에서 `-0.01em` 으로 풀어 뒀습니다 —
 *    Tailwind 기본 -0.025em 은 자폭이 좁은 고딕 기준이라 바탕체에선 글자가 닿습니다.
 */
const gowunBatang = Gowun_Batang({
  variable: "--font-gowun-batang",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  /**
   * 미리 받기(preload) 끔 (2026-10-05). 켜 두면 HTML 이 글꼴 조각 46개를 «최우선»으로
   * 받게 시켜서(약 1.5MB), 신호가 약한 휴대폰(1.6Mbps)에선 그걸 다 받을 때까지
   * 첫 글자가 9초 동안 안 떴습니다. 끄면 CSS 가 화면에 실제로 쓰인 글자 범위의 조각만
   * 받고, 그동안 글자는 기본 글꼴로 먼저 보였다가(`swap`) 고운바탕으로 바뀝니다.
   */
  preload: false,
});

/**
 * 같은 고운바탕의 «자주 쓰는 글자 한 벌» (2026-10-24). 글꼴 쌓기에서 위 구글 조각보다 **앞에** 섭니다(`globals.css` `--font-sans`).
 *
 * 왜: 구글 조각은 한 조각(약 20KB)에 글자가 백여 개씩 섞여 있어서, 한 페이지가 글자 수백 개를 쓰면
 * 조각을 22~33개 받았습니다(페이지당 330~540KB, 2026-10-24 실측). 여기는 굵기마다 파일 하나에
 * KS X 1001 한글 2,350자 + 영문·숫자·자주 쓰는 기호(2,599자)를 담았습니다(400 은 199KB, 700 은 168KB).
 * 한 번 받으면 다른 페이지에서도 그대로 씁니다 — 네 페이지(`/` `/works` `/sign-design` `/quote`) 모두 이 두 파일로 끝납니다.
 *
 * 🔴 **글꼴 모양은 그대로입니다.** 구글 폰트 원본(`google/fonts` 의 `ofl/gowunbatang`, 버전 2.000) TTF 를
 * `pyftsubset` 으로 글자만 추린 것이고, 구글 조각과 글리프 윤곽을 대조해 같음을 확인했습니다. 굵기는 진짜 700 파일입니다(가짜 굵게 없음).
 * 🔴 **이 파일에 없는 글자**(CMS 문구에 «똠» 같은 드문 한글이 들어오는 경우)는 브라우저가 다음 글꼴인 구글 조각에서
 * 같은 모양으로 채웁니다(2026-10-24 크롬으로 확인). 한자는 고운바탕에 원래 없어 예전처럼 시스템 글꼴로 나옵니다 — 그래서 `adjustFontFallback: false` 입니다(자동 대체 글꼴이 끼면 구글 조각보다 먼저 잡힙니다).
 * ⚠️ 라이선스: OFL 1.1. 원본 `OFL.txt` 에 예약 이름(Reserved Font Name)이 없어 글꼴 이름을 바꾸지 않았습니다.
 *    추린 파일도 «수정본»이라 OFL 고지를 파일 안 이름표(13·14번)와 `app/fonts-site/OFL.txt` 로 같이 둡니다.
 * ⚠️ 글자를 다시 추릴 땐 `app/fonts-site/README.md` 의 명령을 그대로 쓰세요.
 */
const gowunKs = localFont({
  src: [
    { path: "./fonts-site/GowunBatang-KS-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts-site/GowunBatang-KS-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-gowun-ks",
  display: "swap",
  adjustFontFallback: false,
  // 파일에 든 글자 범위만 이 글꼴로 찾게 합니다. 범위 안인데 파일에 없는 글자는 브라우저가 다음 글꼴로 넘깁니다.
  declarations: [{ prop: "unicode-range", value: "U+0020-007E, U+00A0-00FF, U+2010, U+2013-2016, U+2018-201A, U+201C-201E, U+2020-2023, U+2025-2026, U+2030, U+2032-2033, U+2039-203C, U+203E, U+20A9, U+2103, U+2190-2193, U+2197, U+25A0-25A1, U+25B2-25B3, U+25BC-25BD, U+25C6-25C7, U+25CB, U+25CF, U+2605-2606, U+3008-3011, U+339C-339E, U+33A1, U+AC00-D7A3" }],
  // 미리 받기 끔 — 위 구글 쪽과 같은 이유(2026-10-05). 켜면 두 파일(367KB)이 사진·JS 보다 먼저 받아집니다.
  // 켤지 말지는 폰 실측(`speed_check.py`)으로 정하세요. 바꾸는 건 이 한 줄입니다.
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    // 지역+업종 키워드를 앞쪽에 배치합니다. "회사소개 | 수산나디자인" 처럼
    // 지역명이 없는 제목은 "대전 간판" 검색에서 잡히지 않습니다.
    default: seo.homeTitle,
    template: `%s | ${site.name}`,
  },
  description: seo.homeDescription,
  keywords: [...seo.primary, site.name, site.nameEn],
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: site.url,
    siteName: site.name,
    title: seo.homeTitle,
    description: seo.homeDescription,
    images: [ogImage],
  },
  // 최종 도메인이 아니면(임시 주소·미리보기) 검색 노출을 막습니다.
  robots: site.isProductionDomain
    ? {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, "max-image-preview": "large" },
      }
    : { index: false, follow: false, nocache: true },
  alternates: {
    canonical: "/",
    types: { "application/rss+xml": `${site.url}/rss.xml` },
  },
  /**
   * 파비콘을 `public/` 에 두고 여기서 직접 가리킵니다.
   *
   * `app/icon.png` 규칙을 쓰면 Next.js 가 자동으로 링크를 만들어 주지만,
   * 그 경로는 **서버 함수를 거쳐** 응답합니다. 파비콘은 모든 페이지에서
   * 요청되므로 방문 1회마다 서버 호출이 한 번씩 더 생기고, 캐시도 안 됩니다.
   * `public/` 에 두면 CDN 이 바로 내려주고 서버를 안 거칩니다.
   */
  icons: {
    icon: [
      { url: `/icon.png?v=${site.iconVersion}`, sizes: "192x192", type: "image/png" },
      { url: `/favicon.ico?v=${site.iconVersion}`, sizes: "48x48" },
    ],
    apple: [{ url: `/apple-icon.png?v=${site.iconVersion}`, sizes: "180x180", type: "image/png" }],
  },
  // 값이 비어 있으면 태그가 나가지 않습니다 (config/site.ts 에서 채웁니다)
  verification: {
    ...(site.googleVerification ? { google: site.googleVerification } : {}),
    ...(site.naverVerification
      ? { other: { "naver-site-verification": site.naverVerification } }
      : {}),
  },
};

export const viewport: Viewport = {
  themeColor: "#10141a",
  width: "device-width",
  initialScale: 1,
  /**
   * 아이폰 노치·홈 인디케이터 영역까지 화면을 씁니다.
   *
   * ⚠️ **이 값이 없으면 `env(safe-area-inset-*)` 이 항상 0 입니다.** 모바일 하단
   *    고정바(FloatingBar)가 홈 인디케이터에 물려 버튼 아래쪽이 안 눌리던 문제를
   *    `globals.css` 와 `FloatingBar.tsx` 에서 그 값으로 막고 있는데, 여기가 빠지면
   *    **CSS 는 그대로인데 아무 효과가 없습니다.** 둘은 항상 같이 갑니다.
   *
   *    대신 가로모드에서 콘텐츠가 노치 밑으로 들어갈 수 있어, `.wrap` 의 좌우 여백을
   *    `max(고정값, env(safe-area-inset-*))` 로 받아 둡니다 (`globals.css`).
   */
  viewportFit: "cover",
};

/**
 * 지역 SEO 구조화 데이터 — 검색엔진과 AI 요약이 상호·주소·전화·영업시간을 읽어갑니다.
 *
 * ⚠️ 여기 적힌 값은 네이버 플레이스·구글 비즈니스 프로필·카카오맵에 등록한 값과
 *    띄어쓰기까지 완전히 같아야 합니다(NAP 일관성). 어긋나면 신뢰도 신호가 깎입니다.
 *    그래서 전부 `config/site.ts` 한 곳에서만 끌어옵니다 — 손으로 적지 마세요.
 */
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": `${site.url}/#business`,
  name: site.name,
  alternateName: [site.nameEn, site.legalName],
  description: site.description,
  url: site.url,
  telephone: site.phone,
  faxNumber: site.fax,
  email: site.email,
  image: `${site.url}/images/og.jpg`,
  // 검색엔진이 상호 옆에 띄우는 로고 — 정사각 심벌이 원형·정사각 자리에 잘 맞습니다(가로 글자 로고는 작게 찌그러짐).
  logo: `${site.url}${site.logoMark}`,
  founder: { "@type": "Person", name: site.ceo },
  foundingDate: site.founded.replace(/\./g, "-"),
  address: {
    "@type": "PostalAddress",
    addressCountry: "KR",
    addressRegion: "대전광역시",
    postalCode: site.zip,
    streetAddress: `${site.address} ${site.addressDetail}`.trim(),
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: site.geo.lat,
    longitude: site.geo.lng,
  },
  // 출장 시공이 중심인 업종이라 서비스 지역을 명시합니다.
  areaServed: seo.regions.map((r) => ({ "@type": "AdministrativeArea", name: r })),
  // site.hours("평일 09:00~18:00") · hoursNote("주말·공휴일 휴무") 와 일치시킵니다.
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "09:00",
      closes: "18:00",
    },
  ],
  sameAs: [
    site.blogUrl,
    site.instagramUrl,
    site.kakaoChannelUrl,
    site.naverPlaceUrl,
  ].filter(Boolean),
  // 사업자등록번호. 검색엔진·AI 가 "이 홈페이지 = 그 사업자" 를 잇는 근거가 됩니다.
  // 비어 있으면 키 자체를 빼야 합니다 — 빈 문자열을 내보내면 잘못된 값으로 읽힙니다.
  ...(site.bizNo ? { taxID: site.bizNo } : {}),
  priceRange: "₩₩",
  /**
   * F33-c (2026-10-15) — «여기로 문의하면 된다»를 기계가 읽는 모양으로도 둡니다.
   * 구글은 이 칸으로 리치 결과를 만들지 않습니다(효과를 기대하는 장치가 아님). HTML 을 읽는 AI 가
   * `/llms.txt` 까지 안 가도 링크 모양과 접수 주소를 보게 하려는 보조 통로입니다. 일손 밸브가 닫히면 뺍니다.
   * 링크 모양은 `lib/ai-prefill.ts` 의 칸 이름과 같아야 합니다 — 칸을 바꾸면 여기도 바꿉니다.
   */
  ...(agentIntake.open
    ? {
        potentialAction: {
          "@type": "CommunicateAction",
          name: "무료 견적 문의",
          description: `고객님께서 확인하시고 개인정보 수집 및 이용에 동의하신 내용만 접수합니다. 자세한 안내는 ${site.url}/llms.txt 에서 확인하실 수 있습니다.`,
          target: [
            {
              "@type": "EntryPoint",
              urlTemplate: `${site.url}/quote#ai=1&name={name}&phone={phone}&region={region}&message={message}&agent={agent}`,
              actionPlatform: ["https://schema.org/DesktopWebPlatform", "https://schema.org/MobileWebPlatform"],
            },
            {
              "@type": "EntryPoint",
              urlTemplate: `${site.url}${agentIntake.path}`,
              httpMethod: "POST",
              contentType: "application/json",
            },
          ],
        },
      }
    : {}),
  // ⚠️ AggregateRating·Review 스키마는 넣지 않았습니다.
  //    자사 사이트에 실제로 게시된 리뷰에만 쓸 수 있고, 플레이스·GBP 리뷰를
  //    가져다 넣으면 리치 결과 제외 또는 수동 조치 대상이 됩니다.
};

/**
 * 🔴 **이 레이아웃이 쿠키를 읽습니다 — 원칙 A3 의 예외입니다** (2026-08-17, F23).
 *
 * 대가로 **정적이던 페이지들까지 요청 시 SSR** 이 됩니다(`/support` `/quote`
 * `/privacy` `/terms` `/no-email-collect`). 레이아웃에서 동적 API 를 부르면
 * 그 아래 전부가 동적이 되기 때문이고, 이건 피할 수 있는 게 아니라 **선택한 값**입니다
 * — 시안을 «진짜 그 주소에서» 보려면 머리말·꼬리말도 같이 갈려야 합니다.
 * 근거와 되돌리는 법은 `docs/ARCHITECTURE.md` §0 A3 · §7 에 있습니다.
 */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const preview = await getPreview();

  return (
    <html lang="ko" className={`${gowunKs.variable} ${gowunBatang.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SiteChrome>
          <a href="#main" className="skip-link">
            본문으로 바로가기
          </a>
          {/* 제품 메뉴는 공개 스위치 또는 미리보기로만 섭니다 (F24) */}
          <Header
            newPhotoHero={NEW_LINE_HERO || preview.on || process.env.NODE_ENV === "development"}
            acrylicVisible={SHOW_ACRYLIC || preview.on || process.env.NODE_ENV === "development"}
            productsVisible={SHOW_PRODUCTS || preview.on}
            fontsVisible={SHOW_FONTS || preview.on}
            makerVisible={(SHOW_MAKER && MAKER_IN_NAV) || preview.on}
            makerBeta={MAKER_BETA}
          />
        </SiteChrome>
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteChrome>
          <Footer />
          <FloatingBar />
          {/* 관리자 전용. 손님에게는 `null` 이라 마크업도 안 나갑니다 (F23) */}
          <PreviewBar state={preview} />
          {(preview.isAdmin || preview.stale) && <SessionKeeper />}
        </SiteChrome>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {/*
          Google 애널리틱스 4 — 확정 도메인에서만 붙입니다.
          미리보기·임시 주소의 방문이 실제 통계에 섞이면 되돌릴 수 없습니다.
          `strategy="afterInteractive"` 라 첫 화면 렌더를 막지 않고, 스크립트가
          실패해도 페이지는 그대로 뜹니다 [원칙 A1].
          🔴 간판 메이커 공유 링크(`/maker/s/<토큰>`, F26-b)로 «들어온» 방문은 `config` 를 안 부릅니다 —
          GA 는 주소를 통째로 보내서, 부르면 비밀 토큰이 구글에 남습니다. 그 방문 한 번이 통계에서 빠질 뿐입니다.
          (공유 주소는 사이트 안 어디에도 링크가 없어 «다른 페이지에서 건너가는» 길은 없습니다.)
          🔴 `/admin/*` 도 `config` 를 안 부르고, 내부자(관리자·가족) 브라우저는 `traffic_type: 'internal'` 로
          보냅니다 — 규칙 전체는 `lib/analytics.ts` 한 곳에 있습니다.
        */}
        {site.isProductionDomain && site.gaMeasurementId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${site.gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4" strategy="afterInteractive">
              {gaBootstrap(site.gaMeasurementId, preview.isAdmin)}
            </Script>
          </>
        )}
        {/*
          Microsoft Clarity — 스크롤·클릭 지도와 방문 녹화 (F22). 🔴 손님 화면을 막지 않는 게 먼저라
          `lazyOnload`(페이지가 다 뜨고 한가할 때)로만 부르고, 내부자·`/admin`·`/maker` 에서는 안 켭니다.
          입력칸은 Clarity 가 기본으로 가리고, 입력값을 «글자로» 다시 찍는 곳에는 `data-clarity-mask` 를 붙입니다.
        */}
        {site.isProductionDomain && site.clarityProjectId && (
          <>
            {/* 🔴 id 를 "clarity" 로 두지 마세요 — 요소 id 는 window 속성이 되어 `window.clarity` 가 이 태그를 가리키고,
                Clarity 가 «이미 있다»로 보고 조용히 죽습니다(2026-09-30 첫 배포에서 밟음). */}
            <Script id="ms-clarity-tag" strategy="lazyOnload">
              {clarityBootstrap(site.clarityProjectId, preview.isAdmin)}
            </Script>
            <ClarityGate />
          </>
        )}
      </body>
    </html>
  );
}
