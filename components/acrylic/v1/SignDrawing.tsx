import { signRows } from "../useSigns";

/** 단가표의 규격 글에서 크기(mm)와 두께를 읽습니다. «A4 3T 인쇄» 는 210x297 */
const parse = (spec: string) => {
  const m = /^(\d+)x(\d+)/.exec(spec), t = /(\d+)T/.exec(spec);
  return { w: m ? Number(m[1]) : 210, h: m ? Number(m[2]) : 297, t: Number(t?.[1] ?? 3) };
};
/** 줄 순서대로의 보기 글과 꼴. 단가표에 줄을 더하면 여기에도 더합니다(없으면 이름만 씁니다) */
const looks: { text: string; kind?: "notice" | "double" | "desk" }[] = [
  { text: "301" }, { text: "회의실" }, { text: "관리사무소" }, { text: "이용 안내", kind: "notice" },
  { text: "회사 이름", kind: "double" }, { text: "회사 이름", kind: "double" }, { text: "직함 이름", kind: "desk" },
];

/** 규격대로 그린 정면도와 옆면도. 가로, 세로, 두께가 같은 비율입니다. `grid` 는 단체 주문의 여섯 장 */
export default function SignDrawing({ row, grid = false }: { row: number; grid?: boolean }) {
  const { spec, name } = signRows[row], { w, h, t } = parse(spec), look = looks[row] ?? { text: name };
  // 긴 변을 100 으로 맞춥니다
  const k = 100 / Math.max(w, h), W = w * k, H = h * k, T = t * k, double = look.kind === "double";
  const inset = double ? 0.07 * W : 0, size = Math.min(H * (look.kind === "notice" ? 0.07 : 0.4), (W * 0.74) / ([...look.text].length * (/\d/.test(look.text) ? 0.62 : 0.92)));

  if (grid) {
    const names = ["301", "302", "303", "201", "202", "203"], gap = W * 0.16;
    return (
      <svg className="v1-plan" viewBox={`-6 -10 ${W * 3 + gap * 2 + 12} ${H * 2 + gap + 20}`} role="img" aria-label={`${name} 여섯 장 도면`}>
        {names.map((n, i) => {
          const x = (i % 3) * (W + gap), y = Math.floor(i / 3) * (H + gap);
          return <g key={n}><rect x={x} y={y} width={W} height={H} rx="1" /><text x={x + W / 2} y={y + H / 2 + size * 0.35} fontSize={size}>{look.text === "301" ? n : look.text}</text></g>;
        })}
      </svg>
    );
  }
  const side = W + 16, thick = double ? T * 2 + 3 : T;
  return (
    <svg className="v1-plan" viewBox={`-20 -8 ${W + 16 + thick + 34} ${H + 30}`} role="img" aria-label={`${name} ${spec} 정면과 옆면 도면`}>
      <rect width={W} height={H} rx="1" />
      {double && <><rect x={inset} y={inset} width={W - inset * 2} height={H - inset * 2} rx="1" />
        {[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => <circle key={`${a}${b}`} cx={a > 0 ? inset + 4 : W - inset - 4} cy={b > 0 ? inset + 4 : H - inset - 4} r="1.5" />)}</>}
      {look.kind === "notice" ? (
        <><path d={`M0 ${H * 0.16}H${W}`} /><text x={W / 2} y={H * 0.08 + size * 0.35} fontSize={size}>{look.text}</text>
          <path className="is-thin" d={[0.28, 0.36, 0.44, 0.52, 0.6, 0.68].map((y, i) => `M${W * 0.12} ${H * y}H${W * (i % 3 === 2 ? 0.6 : 0.88)}`).join("")} /></>
      ) : <text x={W / 2} y={H / 2 + size * 0.35} fontSize={size}>{look.text}</text>}
      {look.kind === "desk" && <rect x={-3} y={H} width={W + 6} height="4" rx="0.6" />}

      {/* 옆면: 두께 */}
      {double ? <><rect x={side} width={T} height={H} /><rect x={side + T + 3} y={inset} width={T} height={H - inset * 2} /></> : <rect x={side} width={T} height={H} />}
      {look.kind === "desk" && <rect x={side - 5} y={H} width={T + 10} height="4" rx="0.6" />}

      {/* 치수 */}
      <g className="is-size">
        <path d={`M0 ${H + 9}H${W}M0 ${H + 6.5}V${H + 11.5}M${W} ${H + 6.5}V${H + 11.5}M-7 0V${H}M-9.5 0H-4.5M-9.5 ${H}H-4.5`} />
        <text x={W / 2} y={H + 17} fontSize="4.6">{w}</text>
        <text x={-10} y={H / 2} fontSize="4.6" transform={`rotate(-90 -10 ${H / 2})`}>{h}</text>
        <text x={side + thick / 2} y={H + 17} fontSize="4.6">{double ? `${t}T 두 겹` : `${t}T`}</text>
      </g>
    </svg>
  );
}
