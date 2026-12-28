import { acrylic } from "@/config/acrylic";
import { won } from "./company";

const { letters, signs, cutting } = acrylic;
const num = (n: number | null) => (n == null ? "별도 견적" : n.toLocaleString("ko-KR"));
const letterRows = [["5T", letters["5T"]], ["10T", letters["10T"]]] as const;
const cuttingRows = ["3T", "5T", "10T"] as const;

/** 단가표 셋. 숫자는 전부 `config/acrylic.ts` 에서 옵니다. */
export default function PriceTables() {
  const fee = won(acrylic.baseFee);
  return (
    <section id="prices" className="acr-section has-rule" data-rise>
      <div className="acr-wrap">
        <h2 className="t-h2" data-spec="prices.title">단가표</h2>
        <p className="acr-prices-rule t-lead" data-spec="prices.rule">부가세 별도, 최소 주문 금액 {won(acrylic.minOrder)}</p>

        <div className="acr-price-block">
          <h3 className="t-h3" data-spec="prices.letters.name">아크릴 글자</h3>
          <p className="t-body" data-spec="prices.letters.note">
            한글 1자 기준. 영문, 숫자 {Math.round((1 - letters.latinRatio) * 100)}% 할인. 주문당 기본 작업비 {fee}.
          </p>
          <table className="acr-table is-letters only-wide" data-spec="prices.letters.table">
            <thead><tr><th scope="col">두께</th>{letters.heights.map((h) => <th key={h} scope="col">{h}mm</th>)}</tr></thead>
            <tbody>
              {letterRows.map(([t, row]) => (
                <tr key={t}><th scope="row">{t}</th>{row.map((p, i) => <td key={i}>{num(p)}</td>)}</tr>
              ))}
            </tbody>
          </table>
          <table className="acr-table is-letters only-narrow" data-spec="prices.letters.table">
            <thead><tr><th scope="col">높이</th>{letterRows.map(([t]) => <th key={t} scope="col">{t}</th>)}</tr></thead>
            <tbody>
              {letters.heights.map((h, i) => (
                <tr key={h}><th scope="row">{h}mm</th>{letterRows.map(([t, row]) => <td key={t}>{num(row[i])}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="acr-price-block" id="prices-signs">
          <h3 className="t-h3" data-spec="prices.signs.name">표지판, 현판, 명패</h3>
          <p className="t-body" data-spec="prices.signs.note">
            1개 기준. 표지판, 안내문 판은 주문당 기본 작업비 {fee}. 현판, 명패는 기본 작업비 없음.
          </p>
          <table className="acr-table is-signs" data-spec="prices.signs.table">
            <thead>
              <tr>
                <th scope="col">품목</th><th scope="col">규격</th>
                {signs.tiers.map((t) => <th key={t} scope="col">{t}</th>)}
              </tr>
            </thead>
            <tbody>
              {signs.rows.map(([name, spec, ...prices]) => (
                <tr key={name + spec}>
                  <th scope="row">{name}</th><td>{spec}</td>
                  {prices.map((p, i) => <td key={i}>{num(p)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="acr-price-block">
          <h3 className="t-h3" data-spec="prices.cutting.name">도면 커팅</h3>
          <p className="t-body" data-spec="prices.cutting.note">
            판값은 가로, 세로에 사방 {cutting.marginMm}mm 여유를 더한 넓이 기준. 주문당 기본 작업비 {fee}.
          </p>
          <table className="acr-table is-cutting" data-spec="prices.cutting.table">
            <thead>
              <tr>
                <th scope="col">두께</th>
                <th scope="col">절단 1m, {cutting.bulkQty}개 미만</th>
                <th scope="col">절단 1m, {cutting.bulkQty}개 이상</th>
                <th scope="col">판값 1제곱미터</th>
              </tr>
            </thead>
            <tbody>
              {cuttingRows.map((t) => (
                <tr key={t}>
                  <th scope="row">{t}</th>
                  <td>{num(cutting.perMeter[t][0])}</td><td>{num(cutting.perMeter[t][1])}</td><td>{num(cutting.platePerM2[t])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
