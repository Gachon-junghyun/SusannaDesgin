import type { MetadataRoute } from "next";
import { SHOW_PRODUCTS } from "@/config/content";
import { noindexPaths, site } from "@/config/site";
import { getBlocks } from "@/lib/cms";
import { getPublishedSites } from "@/lib/sites";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * 🔴 **요청 시 생성입니다.** 예전에는 빌드 때 한 번 구워졌는데, 이제 이 목록이
 * DB(간판 종류의 «손님용 설명» 유무)에 따라 달라집니다 — 구워 두면 대표님이 설명을
 * 채워도 **다음 배포 전까지 사이트맵에 안 들어옵니다.** 사이트맵은 검색엔진이 가끔
 * 한 번 가져가는 주소라 매번 만들어도 부담이 없습니다.
 */
export const dynamic = "force-dynamic";

/**
 * 공개된 행 중 가장 최근 `updated_at` (표마다 `touch_updated_at` 트리거가 수정 때 갱신합니다).
 * DB 가 없거나 못 읽으면 `null` — 그러면 그 주소엔 날짜를 안 적습니다(모르는 날짜를 지어내지 않음).
 * ⚠️ 행을 «지우거나» 비공개로 돌린 건 이 값에 안 잡힙니다. 그 경우 날짜가 조금 이를 뿐 틀린 미래 날짜는 안 됩니다.
 */
async function latestUpdate(tables: string[]): Promise<Date | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;
  const dates = await Promise.all(
    tables.map(async (t) => {
      try {
        const { data } = await supabase
          .from(t)
          .select("updated_at")
          .eq("published", true)
          .order("updated_at", { ascending: false })
          .limit(1);
        const v = (data as { updated_at: string }[] | null)?.[0]?.updated_at;
        return v ? new Date(v).getTime() : 0;
      } catch {
        return 0;
      }
    }),
  );
  const max = Math.max(0, ...dates);
  return max ? new Date(max) : null;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  /**
   * 🔴 **`<lastmod>` 는 실제로 바뀐 날만 적습니다** (2026-10-15). 예전엔 전부 «요청한 지금 시각»이라
   * 사이트맵을 열 때마다 아홉 주소가 다 «방금 바뀜»이었습니다. 구글 원문은 *"Google uses the <lastmod>
   * value if it's consistently and verifiably … accurate"* — 늘 지금이면 이 칸을 아예 안 믿게 되고,
   * 나중에 생길 시공사례 상세의 진짜 날짜까지 같이 무시당합니다.
   * - `/new`(예전 홈 화면): 히어로·실적·문구 블록(CMS) 중 가장 최근 수정
   * - `/works`: 실적·공개 시공사례 중 가장 최근 수정
   * - 나머지: 코드로만 바뀌는 페이지라 DB 에 날짜가 없습니다 → **안 적습니다**(모르면 빼는 게 맞습니다)
   */
  const sites = await getPublishedSites();
  const casesLatest = sites.reduce((m, c) => Math.max(m, new Date(c.updated_at).getTime() || 0), 0);
  const [newLatest, worksLatest, homeLatest] = await Promise.all([
    latestUpdate(["hero_slides", "works", "content_blocks"]),
    latestUpdate(["works"]),
    // 메인 홈(HomeLine, 2026-12-29 에 /new 와 맞바꿈) 첫 화면은 파일이라 DB 날짜가 없고, 아래 구역(실적·문구 블록)만 CMS 입니다
    latestUpdate(["works", "content_blocks"]),
  ]);
  const worksDate = Math.max(worksLatest?.getTime() ?? 0, casesLatest);
  const lastmod: Record<string, Date | undefined> = {
    "": homeLatest ?? undefined,
    "/new": newLatest ?? undefined,
    "/works": worksDate ? new Date(worksDate) : undefined,
  };

  const routes: { path: string; priority: number; freq: "weekly" | "monthly" | "yearly" }[] =
    [
      { path: "", priority: 1, freq: "weekly" },
      // 두 번째 홈(전국 광고용, 2026-11-18 검색엔진에 엶). 실적·문구 블록이 CMS 라 그 날짜를 씁니다(위 lastmod)
      { path: "/new", priority: 0.9, freq: "weekly" },
      { path: "/quote", priority: 0.9, freq: "monthly" },
      { path: "/signs", priority: 0.8, freq: "monthly" },
      { path: "/sign-design", priority: 0.8, freq: "monthly" },
      // 아직 «안 연» 페이지라 지금은 아래 필터가 걸러 냅니다 (F24).
      // `SHOW_PRODUCTS` 를 켜면 저절로 들어갑니다 — 여기를 손으로 고칠 일이 없습니다.
      { path: "/products", priority: 0.8, freq: "monthly" },
      // 글꼴 견본(F25)도 같습니다 — `SHOW_FONTS` 를 켜면 저절로 들어갑니다.
      { path: "/fonts", priority: 0.6, freq: "monthly" },
      // 아크릴(F39)도 같습니다. `SHOW_ACRYLIC` 을 켜면 저절로 들어갑니다.
      { path: "/acrylic", priority: 0.8, freq: "monthly" },
      // 간판 메이커(F26)도 같습니다 — `SHOW_MAKER` 를 켜면 저절로 들어갑니다.
      { path: "/maker", priority: 0.6, freq: "monthly" },
      { path: "/works", priority: 0.8, freq: "weekly" },
      { path: "/process", priority: 0.7, freq: "monthly" },
      { path: "/about", priority: 0.7, freq: "monthly" },
      { path: "/support", priority: 0.6, freq: "monthly" },
    ];
  // ※ /admin 은 절대 넣지 않습니다 (robots.txt 와 noindex 로도 막고 있습니다)

  /**
   * ⚠️ `noindex` 페이지(`/privacy` `/terms` `/no-email-collect`)를 여기 넣지 마세요.
   *
   * 사이트맵은 "이 주소를 색인해 달라"는 요청이고 `noindex` 는 "색인하지 말라"는
   * 지시라, 둘을 같이 보내면 **모순 신호**입니다. 서치어드바이저에 제출한 10건 중
   * 3건이 영구 실패로 남아 있었습니다(2026-07-28 수정).
   *
   * 아래 필터는 목록에 실수로 다시 들어와도 걸러 냅니다. 목록의 단일 출처는
   * `config/site.ts` 의 `noindexPaths` 입니다.
   */
  const publicRoutes = routes.filter(
    (r) => !(noindexPaths as readonly string[]).includes(r.path),
  );

  /**
   * 🔴 홈은 **끝 슬래시를 붙여** `https://susannadesign.co.kr/` 로 적습니다 (2026-09-30).
   * 구글이 색인한 주소가 슬래시 붙은 쪽이고, 슬래시 없이 적었더니 Search Console URL 검사가
   * 홈을 «감지된 참조 사이트맵이 없습니다»로 보였습니다. 나머지 주소는 슬래시 없이 그대로입니다.
   */
  const base = publicRoutes.map((r) => ({
    url: r.path ? `${site.url}${r.path}` : `${site.url}/`,
    ...(lastmod[r.path] ? { lastModified: lastmod[r.path] } : {}),
    changeFrequency: r.freq,
    priority: r.priority,
  }));

  /**
   * 제품 상세페이지 — **설명이 채워진 것만** 넣습니다 (F24-d).
   *
   * 🔴 이 규칙은 `app/products/[slug]/page.tsx` 의 `robots` 판정과 **같은 값**을 봅니다.
   * 둘이 갈리면 «사이트맵으로는 색인해 달라 하고 페이지로는 하지 말라 하는» 모순
   * 신호가 됩니다 — 위 `noindexPaths` 주석의 그 실패(제출 10건 중 3건 영구 실패)와
   * 같은 종류입니다. 한쪽만 고치지 마세요.
   *
   * 설명이 없는 간판은 이름·번호·가격대뿐이라 아홉 장이 거의 같은 페이지가 됩니다.
   * 대표님이 관리자 화면에서 설명을 채우면 저절로 들어옵니다.
   */
  /**
   * 시공사례 상세(F29) — 관리자 «현장 폴더»에서 공개한 것만. 공개 조건(사진 3장·이야기 150자)을 통과한 것이라
   * 얇은 페이지가 사이트맵에 섞이지 않습니다. 0016 을 안 돌렸으면 빈 목록입니다.
   */
  const cases = sites.map((c) => ({
    url: `${site.url}/works/${encodeURIComponent(c.slug)}`,
    lastModified: new Date(c.updated_at),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  if (!SHOW_PRODUCTS) return [...base, ...cases];

  const { signModels } = await getBlocks();
  const details = signModels
    .filter((m) => m.slug && m.body)
    .map((m) => ({
      url: `${site.url}/products/${m.slug}`,
      // 블록에 날짜가 안 실려 와서 적지 않습니다 — «지금 시각»을 넣지 마세요(위 lastmod 주석)
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));

  return [...base, ...cases, ...details];
}
