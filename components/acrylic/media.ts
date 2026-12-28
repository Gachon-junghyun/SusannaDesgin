/**
 * 아크릴 페이지 영상 목록. 파일은 `public/acrylic/` 에 있고, 목록에 없는 자리는 색 면으로 남습니다.
 * 전부 공장에서 직접 찍은 영상입니다. 얼굴, 손님 상호, 번호판이 보이는 장면은 넣지 않습니다.
 */
export type ClipData = {
  /** 확장자를 뺀 주소. `.mp4` 와 첫 장면 그림 `.webp` 가 같이 있습니다 */
  src: string;
  alt: string;
  /** 휴대폰 세로판 주소(확장자 없음) */
  mobile?: string;
  /** 더 가벼운 `.webm` 도 있는가 */
  webm?: boolean;
};

export type ClipKey =
  | "heroDark" | "heroLight"
  | "letters" | "signs" | "plates" | "cutting"
  | "laser" | "assembly" | "factory";

const at = (name: string) => `/acrylic/${name}`;

export const clips: Partial<Record<ClipKey, ClipData>> = {
  heroDark: { src: at("hero_dark"), mobile: at("hero_dark_m"), webm: true, alt: "레이저가 흰 아크릴판을 자르고, 불이 켜진 수산나디자인 사무실 간판으로 이어지는 영상" },
  heroLight: { src: at("hero_light"), mobile: at("hero_light_m"), webm: true, alt: "수산나디자인 공장 외관, 잘라 놓은 흰 글자, 손으로 맞추는 부품이 차례로 이어지는 영상" },
  letters: { src: at("letters"), alt: "작업대에 놓인 흰색 글자" },
  signs: { src: at("lightbox"), alt: "불이 켜진 수산나디자인 사무실 표지" },
  plates: { src: at("gold_letters"), alt: "금색 면 부품을 여러 겹 쌓아 늘어놓은 모습" },
  cutting: { src: at("laser_macro"), alt: "레이저 불빛이 판을 자르는 가까운 모습" },
  laser: { src: at("laser_line"), alt: "레이저가 판을 따라 움직이는 모습" },
  assembly: { src: at("hands"), alt: "손으로 글자 부품을 맞추는 모습" },
  factory: { src: at("factory"), alt: "수산나디자인 간판이 달린 공장 외관" },
};
