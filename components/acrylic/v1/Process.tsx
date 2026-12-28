import Media from "./Media";

const steps = [
  { src: "/acrylic/laser_line", video: true, name: "절단", text: "AI, PDF, SVG, DXF 도면 레이저 절단", alt: "레이저가 판을 따라 움직이는 모습" },
  { src: "/acrylic/hands", video: true, name: "조립", text: "글자 부품 손 조립", alt: "손으로 글자 부품을 맞추는 모습" },
  { src: "/acrylic/shots/rope", video: false, name: "시공", text: "건물 외벽 글자 설치", alt: "로프를 타고 건물 외벽에 글자를 설치하는 모습" },
];

export default function Process() {
  return (
    <section id="process" className="v1-process" aria-label="제작 과정">
      {steps.map((s) => (
        <article key={s.name}>
          <Media src={s.src} video={s.video} alt={s.alt} />
          <h3 className="v1-19">{s.name}</h3>
          <p className="v1-18 is-soft">{s.text}</p>
        </article>
      ))}
    </section>
  );
}
