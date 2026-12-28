import { site } from "@/config/site";
import { COMPANY } from "../company";
import Media from "./Media";

const works = [
  { img: "/acrylic/shots/kwater", name: "목재 벽면 로고 글자" },
  { img: "/acrylic/shots/jajago", name: "원형 후광 간판" },
];

/** 회사. 글 첫 줄에 공장 사진이 끼어들고, 오른쪽에 시공 실적 두 장. 사실은 config/site.ts 에 있는 것만 적습니다. */
export default function Company() {
  return (
    <section id="company" className="v1-company">
      <div className="v1-company-main">
        <h2 className="v1-23">{COMPANY}<br />{site.founded.slice(0, 4)}년 설립</h2>
        <p className="v1-company-text v1-53">
          <Media src="/acrylic/v1/p22" alt="수산나디자인 공장" className="v1-company-img" />
          대전 서구 자체 공장. 옥외광고물, 간판, 철구조물 그리고 아크릴 글자와 표지판. 디자인, 제작, 시공, 관리.
        </p>
      </div>
      <div className="v1-company-works">
        <h3 className="v1-12">시공 실적</h3>
        <ul>
          {works.map((w) => (
            <li key={w.name}>
              <Media src={w.img} alt={w.name} />
              <p className="v1-16">{w.name}</p>
              <p className="v1-14 is-soft">수산나디자인 시공</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
