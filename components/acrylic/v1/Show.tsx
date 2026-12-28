import { acrylic } from "@/config/acrylic";
import { won } from "../company";
import type { Part } from "../inquiry";

const { heights } = acrylic.letters;
/** real: 우리 작업장에서 찍은 것. 없으면 AI(제미나이)로 만든 예시라 그림마다 그렇게 적습니다 */
type Shot = { alt: string; text: string; real?: boolean };

/**
 * 주문 칸 아래의 품목 설명: 큰 사진 하나와 작은 사진 셋. 원본과 만드는 법은 작업 기록의 I/make.py 에 있습니다.
 * 🔴 실제 제품 사진이 생기면 `/acrylic/v1/show/<품목>_ad.webp`, `_1`~`_3` 을 바꾸고 real 을 켭니다.
 */
const show: Record<Part, { title: string; facts: string[]; ad: Shot["alt"]; adReal?: boolean; shots: [Shot, Shot, Shot] }> = {
  letters: {
    title: "벽에 붙이는 아크릴 글자", facts: [`높이 ${heights[0]}mm부터 ${heights.at(-1)}mm`, "두께 5T, 10T", "양면테이프 포함"], ad: "작업대에 놓인 잘라 낸 흰색 글자", adReal: true,
    shots: [{ alt: "잘라 낸 흰색 글자를 가까이 본 모습", text: "잘라 낸 글자", real: true }, { alt: "나무 벽에 붙은 흰색 글자의 옆면", text: "글자 옆면" }, { alt: "안내대 뒤 벽에 붙은 청록 글자", text: "벽 부착" }],
  },
  signs: {
    title: "문 옆 표지판부터 책상 명패까지", facts: ["호실, 층, 동 표지판", "안내문 판", "이중 현판, 책상 명패"], ad: "회의실 문 옆 벽에 붙은 안내 표지판",
    shots: [{ alt: "두 겹 판을 네 귀에서 고정한 이중 현판", text: "이중 현판" }, { alt: "나무 책상 위의 책상 명패", text: "책상 명패, 받침 포함" }, { alt: "건물 입구 벽에 네 귀를 고정한 층별 안내판", text: "층별 안내판", real: true }],
  },
  drawing: {
    title: "도면 그대로 레이저 커팅", facts: ["AI, PDF, SVG, DXF", "두께 3T, 5T, 10T", "1개부터"], ad: "레이저가 판을 자르는 모습", adReal: true,
    shots: [{ alt: "레이저 헤드 아래에 놓인 흰색 판", text: "레이저 장비", real: true }, { alt: "같은 모양으로 잘라 쌓아 둔 글자", text: "같은 모양 반복 커팅", real: true }, { alt: "도면 위에 놓인 투명 아크릴 부품", text: "투명 부품" }],
  },
  group: {
    title: "아파트, 학교 표지판 일괄 제작", facts: ["동, 층, 호실 표지판", `${parseInt(acrylic.signs.tiers[3])}개 이상 1개 ${won(acrylic.signs.rows[0][5])}`, "현장 사진 첨부 가능"], ad: "문마다 호실 표지판이 붙은 긴 복도",
    shots: [{ alt: "학교 출입문에 붙은 출구 표지판", text: "학교 출구 표지판", real: true }, { alt: "작업대에서 조립 중인 두 겹 화장실 표지판", text: "화장실 표지판", real: true }, { alt: "작업대에 놓인 호실 표지판 여덟 장", text: "호실 표지판" }],
  },
};

const source = (real?: boolean) => (real ? "수산나디자인 사진" : "AI 예시 이미지");

export default function Show({ item }: { item: Part }) {
  const s = show[item], src = (n: string) => `/acrylic/v1/show/${item}_${n}.webp`;
  return (
    <div className="v1-show" key={item}>
      <figure className="v1-show-ad">
        <img src={src("ad")} width={1800} height={900} loading="lazy" alt={s.ad} />
        <figcaption>
          <p className="v1-14 v1-show-src">{source(s.adReal)}</p>
          <h3 className="v1-43">{s.title}</h3>
          <p className="v1-18">{s.facts.map((f) => <span key={f}>{f}</span>)}</p>
        </figcaption>
      </figure>
      <ul>
        {s.shots.map((x, i) => (
          <li key={x.text}><img src={src(String(i + 1))} width={1000} height={750} loading="lazy" alt={x.alt} /><p className="v1-16">{x.text}<span className="v1-14 is-soft">{source(x.real)}</span></p></li>
        ))}
      </ul>
      <p className="v1-14 is-soft">AI 예시 이미지는 실제 제작물과 색, 모양이 다를 수 있음</p>
    </div>
  );
}
