import type { Shape } from "./drawing.worker";

/**
 * 윤곽선 그림. 색과 움직임은 부르는 쪽 CSS 가 `[data-part]` 로 정합니다.
 * 선 길이를 1 로 맞춰 두었으니(pathLength) `stroke-dasharray: 1` 과 `stroke-dashoffset: 1 → 0` 이면 차례로 그려집니다.
 * 윤곽이 아주 많은 도면은 `data-heavy` 가 붙고 움직임 없이 바로 그립니다.
 */
export default function DrawingShape({ shape, className, width, height, line = 1.6, pad = 20 }: {
  shape: Shape;
  className?: string;
  /** 그림이 놓일 칸의 어림 크기(px). 선 굵기를 화면 기준으로 맞추는 데만 씁니다 */
  width: number;
  height: number;
  line?: number;
  pad?: number;
}) {
  const { box, heavy } = shape;
  const unit = Math.max(box.width / (width - 2 * pad), box.height / (height - 2 * pad)) || 1;
  const p = unit * pad;
  const still = heavy ? { animation: "none", strokeDasharray: "none" } : undefined;
  return (
    <svg className={className} role="img" aria-label="윤곽선 미리보기" fill="none" strokeLinejoin="round" strokeWidth={unit * line} data-heavy={heavy || undefined}
      viewBox={`${box.x - p} ${box.y - p} ${box.width + 2 * p} ${box.height + 2 * p}`}>
      <path data-part="fill" style={still} d={shape.outer + shape.holes} fillRule="evenodd" stroke="none" />
      <path data-part="outer" style={still} d={shape.outer + shape.open} pathLength={1} />
      {shape.holes && <path data-part="hole" style={still} d={shape.holes} pathLength={1} />}
    </svg>
  );
}
