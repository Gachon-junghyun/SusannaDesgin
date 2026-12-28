import { acrylic } from "@/config/acrylic";
import { fees } from "./items";

const { letters, signs, cutting } = acrylic;
const letterRows = [["5T", letters["5T"]], ["10T", letters["10T"]]] as const;
const cutRows = ["3T", "5T", "10T"] as const;
const num = (n: number | null) => (n == null ? "별도 견적" : n.toLocaleString("ko-KR"));

/** 전체 단가표. 글자 단가표는 펼쳐 두고 나머지는 눌러 펼칩니다. 숫자는 config/acrylic.ts 에서만 옵니다. */
export default function Prices() {
  return (
    <div id="prices" className="v1-prices">
      <h3 className="v1-23">전체 단가표</h3>
      <p className="v1-14 is-soft">{fees}, 단위 원</p>
      <details open>
        <summary>아크릴 글자</summary>
        <p className="v1-14 is-soft">한글 1자 기준. 영문, 숫자 {Math.round((1 - letters.latinRatio) * 100)}% 할인. 양면테이프 포함, 도장 및 인쇄 별도</p>
        <table className="v1-table">
          <thead><tr><th scope="col">글자 높이</th>{letterRows.map(([t]) => <th key={t} scope="col">{t}</th>)}</tr></thead>
          <tbody>
            {letters.heights.map((h, i) => <tr key={h}><th scope="row">{h}mm</th>{letterRows.map(([t, row]) => <td key={t}>{num(row[i])}</td>)}</tr>)}
          </tbody>
        </table>
      </details>
      <details>
        <summary>표지판, 현판, 명패</summary>
        <p className="v1-14 is-soft">1개 기준. 현판, 명패는 기본 작업비 없음</p>
        <table className="v1-table is-signs">
          <thead><tr><th scope="col">품목</th><th scope="col">규격</th>{signs.tiers.map((t) => <th key={t} scope="col">{t}</th>)}</tr></thead>
          <tbody>
            {signs.rows.map(([name, spec, ...p]) => <tr key={name + spec}><th scope="row">{name}</th><td>{spec}</td>{p.map((v, i) => <td key={i}>{num(v)}</td>)}</tr>)}
          </tbody>
        </table>
      </details>
      <details>
        <summary>도면 커팅</summary>
        <p className="v1-14 is-soft">절단 1m, 판 1제곱미터 기준. 판값은 가로, 세로에 사방 {cutting.marginMm}mm 여유를 더한 넓이 기준</p>
        <table className="v1-table">
          <thead><tr><th scope="col">두께</th><th scope="col">{cutting.bulkQty}개 미만</th><th scope="col">{cutting.bulkQty}개 이상</th><th scope="col">판값</th></tr></thead>
          <tbody>
            {cutRows.map((t) => <tr key={t}><th scope="row">{t}</th><td>{num(cutting.perMeter[t][0])}</td><td>{num(cutting.perMeter[t][1])}</td><td>{num(cutting.platePerM2[t])}</td></tr>)}
          </tbody>
        </table>
      </details>
    </div>
  );
}
