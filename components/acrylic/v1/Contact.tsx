"use client";

import Link from "next/link";
import { useState } from "react";
import { privacyConsent, site } from "@/config/site";
import { ACCEPTED_FILE_TYPES } from "@/lib/validate";
import { BRAND, COMPANY } from "../company";
import { useInquiry, type OrderLine } from "../inquiry";
import { useContact } from "../useContact";
import FileList from "./FileList";
import { Row } from "./fields";
import { useOrder } from "./orderState";

const plain = (s: string) => s.replace(/·/g, ", ");
const focus = (el: HTMLElement | null) => el?.focus();

function Lines({ lines, onRemove }: { lines: OrderLine[]; onRemove?: (id: string) => void }) {
  return (
    <ul className="v1-lines" data-clarity-mask="true">
      {lines.map((l) => (
        <li key={l.id}>
          <p><b>{l.name}</b><span>{l.spec}</span></p>
          <p><b>{l.amount}</b>{onRemove && <button type="button" onClick={() => onRemove(l.id)} aria-label={`${l.name} 빼기`}>빼기</button>}</p>
        </li>
      ))}
    </ul>
  );
}

/** 문의. 주문서처럼 위에 담은 내용, 아래에 이름과 연락처. 기입이 필요한 칸은 이름과 연락처뿐입니다. */
export default function Contact() {
  const c = useContact(), { added } = useInquiry(), order = useOrder();
  const [detail, setDetail] = useState(false);
  const bad = (f: string) => c.error?.field === f || undefined;

  return (
    <section id="contact" className="v1-contact" data-tone="white-page">
      <div className="v1-contact-title">
        <p className="v1-19">{BRAND}</p>
        <h2 className="v1-57">견적 문의<br /><a href={site.phoneHref}>{site.phone}</a></h2>
      </div>
      {c.state === "done" ? (
        <div className="v1-receipt" role="status">
          <h3 className="v1-43" tabIndex={-1} ref={focus}>문의 접수</h3>
          {c.sent.length > 0 && <Lines lines={c.sent} />}
          {c.lost > 0 && <p className="v1-error v1-14">첨부 {c.lost}개 보관 실패. <a href={`mailto:${site.email}`}>{site.email}</a> 로 보내 주시기 바랍니다.</p>}
          <p className="v1-18">{COMPANY} <a href={site.phoneHref}>{site.phone}</a></p>
          <button type="button" className="v1-more" onClick={c.reopen}>새 문의</button>
        </div>
      ) : (
        <form onSubmit={c.onSubmit} method="post" noValidate>
          <div className="v1-lines-head">
            <h3>주문 내용{c.lines.length > 0 && ` ${c.lines.length}건`}</h3>
            <p role="status">{added > 0 && !c.waiting && c.lines.length > 0 && <span key={added}>주문 내용에 추가됨</span>}</p>
          </div>
          {c.lines.length > 0 ? <Lines lines={c.lines} onRemove={c.removeLine} /> : <p className="v1-14 is-soft v1-none">담은 품목 없음. 품목 없이도 문의 가능</p>}
          {c.lines.length > 1 && <p className="v1-14 is-soft">품목마다 따로 계산한 금액. 함께 주문 시 합계는 견적에서 확정</p>}
          <button type="button" className="v1-more" onClick={() => order.go(order.item)}>품목 추가</button>

          <Row label="이름 *" htmlFor="v1-name"><input id="v1-name" name="name" className="v1-box" required data-focus autoComplete="name" maxLength={60} value={c.name} aria-invalid={bad("name")} onChange={(e) => c.setName(e.target.value)} /></Row>
          <Row label="연락처 *" htmlFor="v1-phone"><input id="v1-phone" name="phone" className="v1-box" required inputMode="tel" autoComplete="tel" value={c.phone} aria-invalid={bad("phone")} onChange={(e) => c.setPhone(e.target.value)} /></Row>
          <Row label="요청 사항" htmlFor="v1-message"><textarea id="v1-message" name="message" className="v1-box" maxLength={1900} data-clarity-mask="true" value={c.message} onChange={(e) => c.setMessage(e.target.value)} /></Row>
          <Row label="파일 첨부">
            <label className="v1-box v1-attach">파일 선택<input type="file" multiple accept={ACCEPTED_FILE_TYPES} onChange={(e) => { c.addFiles(e.target.files); e.target.value = ""; }} /></label>
            <FileList files={c.files} onRemove={c.removeFile} />
            {c.fileError && <p className="v1-error v1-14" role="alert">{c.fileError}{c.waiting && <>, 새 품목 대기 중 <button type="button" onClick={c.dropWaiting}>새 품목 취소</button></>}</p>}
          </Row>
          <input className="v1-trap" type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={c.trap} onChange={(e) => c.setTrap(e.target.value)} />
          <div className="v1-agree v1-14">
            <label><input type="checkbox" name="agree" checked={c.agree} aria-invalid={bad("agree")} onChange={(e) => c.setAgree(e.target.checked)} /><span>개인정보 수집 및 이용 동의</span></label>
            <button type="button" aria-expanded={detail} onClick={() => setDetail((v) => !v)}>{detail ? "닫기" : "내용"}</button>
          </div>
          {detail && (
            <div className="v1-agree-text v1-14 is-soft">
              <p>수집 항목: {plain(privacyConsent.items)}</p>
              <p>수집 목적: {plain(privacyConsent.purpose)}</p>
              <p>보유 기간: {plain(privacyConsent.retention)}</p>
              <p>{plain(privacyConsent.refusalNotice)}</p>
              <p><Link href="/privacy">개인정보처리방침</Link></p>
            </div>
          )}
          <p className="v1-error v1-14" role="alert">{c.error?.text}</p>
          <button type="submit" className="v1-submit" disabled={!c.live || c.state !== "idle"}>{c.state === "sending" ? "접수 중" : "견적 문의 접수"}</button>
          <noscript><p className="v1-14">전화 문의 {site.phone}</p></noscript>
        </form>
      )}
    </section>
  );
}
