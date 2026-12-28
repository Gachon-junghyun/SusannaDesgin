import Clip from "./Clip";
import { COMPANY } from "./company";

/** 첫 화면. 어두운 안은 영상 위에 글자를 얹고, 밝은 안은 글자 아래에 영상을 둡니다. */
export default function Hero({ theme }: { theme: "dark" | "light" }) {
  const dark = theme === "dark";
  const video = (
    <div className="acr-hero-media">
      <Clip name={dark ? "heroDark" : "heroLight"} eager spec="hero.video" />
      {dark && <div className="acr-hero-overlay" data-spec="hero.overlay" />}
    </div>
  );
  return (
    <section id="top" className="acr-hero">
      {dark && video}
      <div className="acr-wrap acr-hero-text">
        <p className="t-name" data-spec="hero.name">{COMPANY}</p>
        <h1 className="t-display" data-spec="hero.title">
          아크릴 글자와 <span className="acr-hero-line">표지판 제작</span>
        </h1>
        <p className="t-lead" data-spec="hero.lead">현판, 명패, 도면 커팅</p>
        <div className="acr-hero-links">
          <a href="#calc" className="acr-button" data-spec="hero.cta1">단가 계산</a>
          <a href="#contact" className="acr-textlink" data-spec="hero.cta2">견적 문의</a>
        </div>
      </div>
      {!dark && <div className="acr-wrap">{video}</div>}
      <div className={dark ? "acr-edge-box" : "acr-wrap acr-edge-box"}>
        <div className="acr-edge" data-spec="hero.edge" />
      </div>
      {dark && <div className="acr-spill" data-spec="hero.spill" />}
    </section>
  );
}
