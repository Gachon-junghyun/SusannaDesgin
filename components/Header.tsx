"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { homeHref } from "@/lib/homeVariant";

const NAV = [
  { href: "/about", label: "회사소개" },
  { href: "/signs", label: "사업영역" },
  // 간판디자인 (F31, 2026-09-29 사람 결정 «네비게이션 바에도 넣어줘») — 사업영역 바로 뒤
  { href: "/sign-design", label: "간판디자인" },
  { href: "/works", label: "주요실적" },
  { href: "/process", label: "업무프로세스" },
  { href: "/support", label: "고객지원" },
];

/**
 * 제품 메뉴는 **아직 손님에게 안 보입니다** (F24).
 *
 * 🔴 **여기를 `NAV` 에 그냥 합치지 마세요.** 메뉴에 서는 순간 손님에게 열린 것이고,
 * 그때는 `SHOW_PRODUCTS` 를 켜는 게 맞습니다 — 페이지는 404 인데 메뉴만 서 있는
 * 상태가 제일 나쁩니다. 두 곳이 **한 값**(`productsVisible`)에서 갈리는 게 설계입니다.
 *
 * 자리는 «사업영역» 다음입니다. 사업영역(무엇을 하는 회사인가) → 제품(무엇을 만드나)
 * → 주요실적(어디에 했나) 순서라, 넣을 곳이 여기밖에 없습니다.
 */
const PRODUCTS_NAV = { href: "/products", label: "제품" };

/**
 * 글꼴 견본 메뉴 (F25, 2026-09-23). 제품 메뉴와 같은 규칙 — `SHOW_FONTS || 미리보기` 한 값에서 갈립니다.
 * 자리는 제품 바로 뒤(제품이 없으면 사업영역 뒤)입니다. «무엇을 만드나 → 어떤 글자로» 순서입니다.
 */
const FONTS_NAV = { href: "/fonts", label: "글꼴" };

/**
 * 간판 메이커 메뉴 (F26, 2026-09-25). 같은 규칙 — `SHOW_MAKER || 미리보기` 한 값에서 갈립니다.
 * 자리는 글꼴 바로 뒤입니다. «어떤 글자로 → 직접 만들어 보기» 순서입니다.
 */
const MAKER_NAV: { href: string; label: string; tag?: string } = { href: "/maker", label: "간판 만들기" };

/**
 * 아크릴 메뉴 (F39, 2026-12-28 사람 결정 «홈 메뉴에 아크릴 넣어줘»). 같은 규칙으로 페이지가 열리는 조건과 한 값에서 갈립니다.
 * 자리는 간판디자인 바로 뒤입니다. 누르면 자기 머리말을 쓰는 독립 페이지(수산나아크릴)로 갑니다.
 */
const ACRYLIC_NAV = { href: "/acrylic", label: "아크릴" };

/** 이 높이만큼 히어로가 헤더 아래로 깔립니다 (HeroSlider 상단 패딩과 맞춤) */
const SOLID_AT = 40;

export default function Header({
  /** 아크릴 메뉴를 세울지. `SHOW_ACRYLIC || 미리보기 켜짐 || 개발 서버` (F39) */
  acrylicVisible = false,
  /** `/new` 첫 화면이 사진을 가득 까는 판인지. `NEW_LINE_HERO || 미리보기 켜짐 || 개발 서버` (F40). 맨 위에서 흰 글자를 씁니다 */
  newPhotoHero = false,
  /** 제품 메뉴를 세울지. `SHOW_PRODUCTS || 미리보기 켜짐` (F23·F24) */
  productsVisible = false,
  /** 글꼴 메뉴를 세울지. `SHOW_FONTS || 미리보기 켜짐` (F25) */
  fontsVisible = false,
  /** 간판 메이커 메뉴를 세울지. `SHOW_MAKER || 미리보기 켜짐` (F26) */
  makerVisible = false,
  /** 「간판 만들기」 옆 작은 표시(`MAKER_BETA`). 빈 문자열이면 안 붙습니다 */
  makerBeta = "",
}: {
  acrylicVisible?: boolean;
  newPhotoHero?: boolean;
  productsVisible?: boolean;
  fontsVisible?: boolean;
  makerVisible?: boolean;
  makerBeta?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const nav: { href: string; label: string; tag?: string }[] = [
    NAV[0],
    NAV[1],
    NAV[2],
    ...(acrylicVisible ? [ACRYLIC_NAV] : []),
    ...(productsVisible ? [PRODUCTS_NAV] : []),
    ...(fontsVisible ? [FONTS_NAV] : []),
    ...(makerVisible ? [{ ...MAKER_NAV, tag: makerBeta || undefined }] : []),
    ...NAV.slice(3),
  ];

  /** 홈은 히어로 사진 위에 헤더가 투명하게 얹힙니다 */
  /** /new(2026-11-17) — 종이색 첫 화면 위에 투명하게 얹고 먹 글자. 스크롤하면 종이색 바 */
  const paperHome = pathname === "/new";
  const overlay = pathname === "/" || paperHome;
  /** 큰 글씨 메뉴(2026-12-29 사람: «상단 네비게이션 바 글씨 전체적으로 키워줘»). 새 첫 화면(F40)이 보이는 곳에서만 */
  const big = paperHome && newPhotoHero;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SOLID_AT);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /**
   * 두 홈 나눠 보기(F37, 2026-11-20) — `/new` 로 들어왔던 브라우저는 로고가 `/new` 로 갑니다.
   * 주소는 늘 `/` 로 그리고, 누르는 순간 저장값을 읽어 `/new` 로 보냅니다(A3: 공개 페이지에서 cookies 안 씀).
   */
  const router = useRouter();
  const goHome = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // 새 탭 열기는 그대로
    if (homeHref() === "/new") {
      e.preventDefault();
      router.push("/new");
    }
  };

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // 투명 상태: 홈 + 아직 스크롤 안 함 + 모바일 메뉴 닫힘
  const clear = overlay && !scrolled && !open;
  /** 흰 글자·흰 로고를 쓰는 상태(사진 위 투명 머리띠). /new 는 종이색 바탕이라 늘 먹 글자 */
  const light = clear && (!paperHome || newPhotoHero);

  return (
    <header
      className={`z-50 transition-[background-color,box-shadow] duration-300 ${
        overlay ? "fixed inset-x-0 top-0" : "sticky top-0"
      }`}
    >
      {/* 사진 위 텍스트 가독성용 상단 스크림 */}
      {light && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/45 to-transparent"
        />
      )}

      {/* 상단 유틸 바 */}
      <div
        className={`relative hidden transition-colors duration-300 md:block ${
          light ? "text-white" : paperHome ? (clear ? "text-ink" : "bg-paper/95 text-ink") : "bg-ink text-white"
        }`}
      >
        <div className={`wrap flex h-9 items-center justify-between ${big ? "text-[15px]" : "text-[13px]"}`}>
          <p className={light ? "text-white/70" : paperHome ? "text-ink-500" : "text-white/60"}>
            {site.hours} · {site.hoursNote}
          </p>
          <div className="flex items-center gap-5">
            <a href={site.phoneHref} className="font-semibold tracking-wide hover:text-brand-400">
              빠른상담 {site.phone}
            </a>
            <Link
              href="/support#location"
              className={light ? "text-white/70 hover:text-white" : paperHome ? "text-ink-500 hover:text-ink" : "text-white/60 hover:text-white"}
            >
              오시는길
            </Link>
          </div>
        </div>
      </div>

      {/* 메인 바 */}
      <div
        className={`relative border-b transition-colors duration-300 ${
          clear
            ? "border-transparent"
            : paperHome
              ? "border-ink/10 bg-paper/95 backdrop-blur"
              : "border-line bg-white/95 shadow-[0_1px_16px_rgba(0,0,0,.06)] backdrop-blur"
        }`}
      >
        <div className="wrap flex h-16 items-center justify-between md:h-20">
          <Link href="/" onClick={goHome} className="flex items-center" aria-label={`${site.name} 홈`}>
            <Image
              src={light ? site.logoWhite : site.logo}
              alt={`${site.legalName} ${site.nameEn}`}
              width={1000}
              height={251}
              priority
              unoptimized
              className="h-7 w-auto md:h-9"
            />
          </Link>

          <nav aria-label="주 메뉴" className="hidden lg:block">
            <ul className={`flex items-center gap-5 ${big ? "xl:gap-6 min-[1500px]:gap-9 whitespace-nowrap" : "xl:gap-9"}`}>
              {nav.map((n) => {
                const active = pathname.startsWith(n.href);
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      aria-current={active ? "page" : undefined}
                      className={`relative ${!big ? "text-[16px]" : nav.length > 8 ? "text-[16px] min-[1400px]:text-[19px]" : "text-[16px] xl:text-[19px]"} font-semibold transition-colors ${
                        light
                          ? "text-white/90 hover:text-white"
                          : active
                            ? "text-brand"
                            : "hover:text-brand"
                      }`}
                    >
                      {n.label}
                      {n.tag && <Tag clear={light}>{n.tag}</Tag>}
                      {active && !light && (
                        <span className="absolute -bottom-1.5 left-0 h-0.5 w-full bg-brand" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={site.phoneHref}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-2 lg:hidden ${
                light ? "text-white" : ""
              }`}
              aria-label={`전화 걸기 ${site.phone}`}
            >
              <PhoneIcon />
            </a>

            <Link
              href="/quote"
              className={`btn hidden px-5 py-2.5 sm:inline-flex ${big ? "text-[15px] xl:text-[18px]" : "text-[15px]"}`}
            >
              무료 견적
              <span aria-hidden="true" className="ml-1">↗</span>
            </Link>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
              className="flex h-10 w-10 items-center justify-center rounded-lg lg:hidden"
            >
              <span className="relative block h-4 w-6">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`absolute left-0 block h-0.5 w-6 transition-all ${
                      light ? "bg-white" : "bg-ink"
                    } ${
                      i === 0
                        ? open
                          ? "top-1.5 rotate-45"
                          : "top-0"
                        : i === 1
                          ? `top-1.5 ${open ? "opacity-0" : ""}`
                          : open
                            ? "top-1.5 -rotate-45"
                            : "top-3"
                    }`}
                  />
                ))}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 모바일 메뉴 */}
      {open && (
        <div
          id="mobile-menu"
          className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto bg-white lg:hidden"
        >
          <nav aria-label="모바일 메뉴" className="wrap py-2">
            <ul className="divide-y divide-line">
              {nav.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between py-4 font-bold ${big ? "text-xl" : "text-lg"}`}
                  >
                    <span>
                      {n.label}
                      {n.tag && <Tag>{n.tag}</Tag>}
                    </span>
                    <span aria-hidden="true" className="text-ink-500">›</span>
                  </Link>
                </li>
              ))}
            </ul>

            <Link
              href="/quote"
              onClick={() => setOpen(false)}
              className="btn mt-6 flex w-full px-5 py-4 text-lg"
            >
              무료 견적 신청
            </Link>

            <a
              href={site.phoneHref}
              className="btn btn-quiet mt-3 flex w-full px-5 py-4 text-lg"
            >
              <PhoneIcon /> {site.phone}
            </a>

            <p className="mt-4 pb-8 text-center text-sm text-ink-500">
              {site.hours} · {site.hoursNote}
            </p>
          </nav>
        </div>
      )}
    </header>
  );
}

/** 메뉴 이름 옆 작은 글씨(«베타») — 상자 없이 글자만 */
function Tag({ children, clear = false }: { children: string; clear?: boolean }) {
  return (
    <span className={`ml-1 align-super text-[11px] font-bold ${clear ? "text-white/70" : "text-brand"}`}>
      {children}
    </span>
  );
}

function PhoneIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.68 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.32 1.85.55 2.81.68A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}
