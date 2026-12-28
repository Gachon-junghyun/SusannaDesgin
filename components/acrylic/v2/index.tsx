import Link from "next/link";
import { site } from "@/config/site";
import { COMPANY } from "../company";
import Contact from "./Contact";
import Drawing from "./Drawing";
import Film, { Arrow } from "./Film";
import { fontVariables } from "./fonts";
import Group from "./Group";
import Head from "./Head";
import Letters from "./Letters";
import notice from "./photos/notice.webp";
import Prices from "./Prices";
import s from "./v2.module.css";
import Works from "./Works";

const at = (name: string) => `/acrylic/${name}`;
const goods = [
  { name: "아크릴 글자", href: "#letters", src: at("letters"), poster: at("letters.webp"), alt: "작업대에 줄지어 놓은 흰 글자" },
  { name: "표지판", href: "#prices", poster: notice.src, alt: "벽에 줄지어 붙인 실내 표지판", near: true },
  { name: "라이트박스", href: "#contact", src: at("lightbox"), poster: at("lightbox.webp"), alt: "불이 켜진 수산나디자인 사무실 라이트박스", at: "36% 50%" },
  { name: "도면 커팅", href: "#upload", src: at("laser_macro"), poster: at("laser_macro.webp"), alt: "레이저 불빛이 흰 판을 자르는 모습" },
];
const footer = [
  ["품목", [["#letters", "아크릴 글자"], ["#prices", "표지판"], ["#prices", "현판, 명패"], ["#contact", "라이트박스"], ["#upload", "도면 커팅"]]],
  ["견적", [["#letters", "글자 단가 계산"], ["#prices", "단가표"], ["#upload", "도면 견적"], ["#group", "단체 주문"], ["#contact", "견적 문의"]]],
  ["회사", [["#about", "회사 소개"], ["#works", "시공 실적"], ["/", "수산나디자인 홈"]]],
] as const;

/** 2안. 조명 제작사 Lambert & Fils 첫 페이지의 자리와 크기를 따릅니다. 근거는 orchestra E2/why.md. */
export default function V2() {
  return (
    <div className={`v2 ${s.root} ${fontVariables}`}>
      <a href="#goods" className="skip-link">본문으로 바로가기</a>
      <Head />

      <section id="top" className={s.hero}>
        <Film src={at("wide/laser")} mobile={at("wide/laser_m")} poster={at("wide/laser.webp")} alt="레이저가 흰 판을 자르는 모습" first />
        <div className={s.shade} />
        <div className={s.heroText}>
          <h1><span className={s.strong}>아크릴 글자와 표지판</span><span>{COMPANY} 제작</span></h1>
          <a href="#prices" className={s.under}>단가표</a>
        </div>
      </section>

      <section className={`${s.wrap} ${s.make}`}>
        <Film src={at("wide/hands_tall")} poster={at("wide/hands_tall.webp")} alt="손으로 글자 부품을 맞추는 모습" />
        <div className={s.makeText}>
          <h2 className={s.h}>자체 제작</h2>
          <p className={s.body}>디자인, 레이저 절단, 조립, 시공<br />대전 자체 공장</p>
          <a href="#about" className={s.go}>회사 소개<Arrow /></a>
        </div>
      </section>

      <section id="goods" className={s.goods}>
        <div className={s.wrap}>
          <h2 className={s.hs}>제작 품목</h2>
          <p className={s.lead}>아크릴 글자, 표지판, 현판, 명패, 라이트박스<br />글자 100mm부터 400mm, 판 3T, 5T, 10T<br />낱개 제작, 아파트 및 관공서 단체 주문</p>
          <a href="#prices" className={s.go}>전체 단가<Arrow /></a>
          <div className={s.four}>
            {goods.map(({ name, href, ...film }) => (
              <a key={name} href={href}>
                <Film {...film} hover />
                <span className={s.go}>{name}<Arrow /></span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <Drawing />
      <Letters />
      <Prices />
      <Works />
      <Group />

      <section id="about" className={s.about}>
        <div className={s.wrap}>
          <div className={s.aboutText}>
            <h2 className={s.h}>{COMPANY}</h2>
            <p className={s.body}>{site.founded.slice(0, 4)}년 설립<br />옥외광고물, 간판디자인, 철구조물<br />디자인, 제작, 시공, 관리</p>
            <p className={s.body}>{site.address}</p>
            <a href={site.naverPlaceUrl} target="_blank" rel="noopener noreferrer" className={s.go}>지도<Arrow /></a>
          </div>
          <Film src={at("factory")} poster={at("factory.webp")} alt="수산나디자인 간판이 달린 공장 외관" />
        </div>
      </section>

      <Contact />

      <footer className={s.foot}>
        <div className={s.footCols}>
          <a href="#top"><img src={site.logo} alt={COMPANY} width={150} height={38} /></a>
          {footer.map(([title, items]) => (
            <div key={title}>
              <h2>{title}</h2>
              <ul>{items.map(([href, label]) => <li key={label}>{href === "/" ? <Link href="/">{label}</Link> : <a href={href}>{label}</a>}</li>)}</ul>
            </div>
          ))}
          <div>
            <h2>연락처</h2>
            <ul>
              <li><a href={site.phoneHref}>{site.phone}</a></li>
              <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
              <li>{site.address}</li>
              <li><a href={site.instagramUrl} target="_blank" rel="noopener noreferrer">인스타그램</a></li>
            </ul>
          </div>
        </div>
        <div className={s.footEnd}>
          <p><span>{COMPANY}</span><span>대표 {site.ceo}</span><span>사업자등록번호 {site.bizNo}</span></p>
          <p><span><Link href="/privacy">개인정보처리방침</Link></span><span><Link href="/terms">이용약관</Link></span></p>
        </div>
      </footer>
    </div>
  );
}
