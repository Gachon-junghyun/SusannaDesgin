"use client";

import { acrylic } from "@/config/acrylic";
import { won } from "../company";
import { useGroupOrder } from "../useGroupOrder";
import Film, { Arrow } from "./Film";
import lounge from "./photos/lounge.webp";
import Pick from "./Pick";
import s from "./v2.module.css";

const { rows, tiers } = acrylic.signs;
const [, exampleSpec, one, , , hundred] = rows[0];

export default function Group() {
  const g = useGroupOrder();

  return (
    <section id="group" className={s.group}>
      <div className={s.wrap}>
        <div className={s.groupTop}>
          <Film poster={lounge.src} alt="대덕 커넥트 라운지 실내 사인물" near />
          <div className={s.groupText}>
            <h2 className={s.h}>단체 주문</h2>
            <p className={s.body}>아파트, 관공서, 학교<br />동, 층, 호실 표지판 일괄 제작</p>
            <p className={s.body}>{exampleSpec.split(" ")[0]} 표지판<br />1개 {won(one)}<br />{parseInt(tiers[3])}개 이상 개당 {won(hundred)}</p>
          </div>
        </div>
        <div className={s.groupForm}>
          <label className={s.field}><span>건물 이름</span><input className={s.line} value={g.form.building} maxLength={60} onChange={(e) => g.set("building", e.target.value)} /></label>
          <label className={s.field}><span>동 수</span><input className={s.line} inputMode="numeric" value={g.form.blocks} maxLength={10} onChange={(e) => g.set("blocks", e.target.value)} /></label>
          <label className={s.field}><span>층수</span><input className={s.line} inputMode="numeric" value={g.form.floors} maxLength={10} onChange={(e) => g.set("floors", e.target.value)} /></label>
          <label className={s.field}>
            <span>표지판 종류</span>
            <select className={s.line} value={g.form.kind} onChange={(e) => g.set("kind", e.target.value)}>
              <option value="">선택</option>
              {g.kinds.map((k) => <option key={k}>{k}</option>)}
            </select>
          </label>
          <Pick label="현장 사진" accept="image/*" files={g.photos} onAdd={g.addPhotos} onRemove={g.removePhoto} />
          <div className={s.groupEnd}>
            <p className={g.error ? s.error : undefined} role="alert">{g.error}</p>
            <button type="button" className={s.button} onClick={g.send}>단체 견적 문의<Arrow /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
