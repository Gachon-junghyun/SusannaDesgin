import Link from "next/link";
import { site } from "@/config/site";
import { COMPANY } from "./company";

export default function Foot() {
  return (
    <footer className="acr-section has-rule acr-footer">
      <div className="acr-wrap acr-grid t-footer">
        <p className="acr-foot-name t-h3" data-spec="footer.name">{COMPANY}</p>
        <div className="acr-foot-biz">
          <p data-spec="footer.ceo">대표 {site.ceo}</p>
          <p data-spec="footer.biz">사업자등록번호 {site.bizNo}</p>
          <p data-spec="footer.address">{site.address}</p>
        </div>
        <div className="acr-foot-contact">
          <p><a href={site.phoneHref} data-spec="footer.phone">{site.phone}</a></p>
          <p><a href={`mailto:${site.email}`} data-spec="footer.email">{site.email}</a></p>
          <p className="acr-foot-legal">
            <Link href="/privacy" data-spec="footer.privacy">개인정보처리방침</Link>
            <Link href="/terms" data-spec="footer.terms">이용약관</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
