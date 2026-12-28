/** 품목 그림 글자 다섯. 24 칸, 선 1.7. 꼬리표, 단추, 단가표 목록이 같이 씁니다. */
export type IconName = "letters" | "cutting" | "signs" | "lightbox" | "build" | "group";

const paths: Record<IconName, string> = {
  // 앞면과 옆면이 보이는 ㄱ 한 조각
  letters: "M4 7H15V20H11V11H4ZM4 7L7 4H18L15 7M18 4V17L15 20",
  // 레이저 헤드와 판
  cutting: "M8 3H16V9L13 14H11L8 9ZM8 6H16M12 14V18M3 19H21",
  // 네 귀를 고정한 판
  signs: "M3 5H21V19H3ZM6 8H6.01M18 8H18.01M6 16H6.01M18 16H18.01M9 12H15",
  // 상자와 빛
  lightbox: "M6 8H18V18H6ZM12 2V5M4 4L5.5 5.5M20 4L18.5 5.5M9 13H15M12 18V21",
  // 줄에 매단 글자
  build: "M3 3H21M8 3V9M16 3V9M5 9H19V15H5ZM8 15V21M16 15V21",
  // 같은 판 넷
  group: "M4 4H11V10H4ZM13 4H20V10H13ZM4 13H11V19H4ZM13 13H20V19H13Z",
};

export default function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
