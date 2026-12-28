import Link from "next/link";
import { site } from "@/config/site";
import { COMPANY } from "../company";
import { DeskArt, HeadArt, LettersArt, SignArt, Symbol } from "./art";

export default function Footer() {
  return (
    <footer className="v1-footer" data-tone="ink">
      <Symbol className="v1-symbol" />
      <div className="v1-foot-art"><LettersArt /></div>
      <div className="v1-foot-info">
        <div>
          <h2 className="v1-19">{COMPANY}</h2>
          <p className="v1-14">{site.address}<br />{site.zip}<br /><a href={site.phoneHref}>{site.phone}</a><br /><a href={`mailto:${site.email}`}>{site.email}</a></p>
        </div>
        <div>
          <h2 className="v1-19">사업자 정보</h2>
          <p className="v1-14">대표 {site.ceo}<br />사업자등록번호 {site.bizNo}</p>
        </div>
        <HeadArt className="v1-foot-head" />
      </div>
      <div className="v1-foot-menu">
        <nav className="v1-19" aria-label="맨 아래 메뉴">
          <a href="#items">품목</a><a href="#order">주문</a><a href="#prices">단가표</a><a href="#contact">견적 문의</a>
        </nav>
        <p className="v1-14"><Link href="/privacy">개인정보처리방침</Link><Link href="/terms">이용약관</Link><Link href="/">수산나디자인 홈페이지</Link></p>
        <SignArt className="v1-foot-sign" />
        <DeskArt className="v1-foot-desk" />
      </div>
    </footer>
  );
}
