"use client";

import Link from "next/link";
import { useState } from "react";
import { privacyConsent, site } from "@/config/site";
import { ACCEPTED_FILE_TYPES } from "@/lib/validate";
import { COMPANY } from "../company";
import { useContact } from "../useContact";
import { Arrow } from "./Film";
import Pick from "./Pick";
import s from "./v2.module.css";

const plain = (t: string) => t.replace(/·/g, ", ");

export default function Contact() {
  const c = useContact();
  const [detail, setDetail] = useState(false);
  const bad = (f: string) => (c.error?.field === f ? { "aria-invalid": true, "aria-describedby": "v2-error" } : {});

  return (
    <section id="contact" className={s.band}>
      <div className={s.bandIn}>
        <h2 className={s.bandTitle}><b>{COMPANY}</b>견적 문의 <a href={site.phoneHref}>{site.phone}</a></h2>
        {c.state === "done" ? (
          <p className={s.done} role="status" style={{ marginTop: 40 }}>견적 문의 접수 완료</p>
        ) : (
          <form className={s.bandForm} onSubmit={c.onSubmit} noValidate>
            <label className={s.field}><span>이름</span>
              <input className={s.line} name="name" autoComplete="name" maxLength={60} value={c.name} onChange={(e) => c.setName(e.target.value)} {...bad("name")} />
            </label>
            <label className={s.field}><span>연락처</span>
              <input className={s.line} name="phone" inputMode="tel" autoComplete="tel" value={c.phone} onChange={(e) => c.setPhone(e.target.value)} {...bad("phone")} />
            </label>
            <label className={`${s.field} ${s.wide}`}><span>제작 내용</span>
              <textarea className={s.line} name="message" data-clarity-mask="true" maxLength={1900} value={c.message} onChange={(e) => c.setMessage(e.target.value)} />
            </label>
            <Pick label="파일 첨부" accept={ACCEPTED_FILE_TYPES} files={c.files} onAdd={c.addFiles} onRemove={c.removeFile} className={s.wide} />
            {c.fileError && <p className={`${s.error} ${s.wide}`} role="alert">{c.fileError}</p>}
            <input className={s.trap} type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={c.trap} onChange={(e) => c.setTrap(e.target.value)} />
            <div className={s.bandEnd}>
              <div className={s.consent}>
                <label><input type="checkbox" name="agree" checked={c.agree} onChange={(e) => c.setAgree(e.target.checked)} {...bad("agree")} />개인정보 수집 및 이용 동의</label>
                <button type="button" aria-expanded={detail} onClick={() => setDetail((v) => !v)}>{detail ? "닫기" : "내용"}</button>
              </div>
              <button type="submit" className={`${s.button} ${s.white}`} disabled={c.state !== "idle"}>{c.state === "sending" ? "접수 중" : "문의 접수"}<Arrow /></button>
            </div>
            {detail && (
              <div className={s.terms}>
                <p>수집 항목: {plain(privacyConsent.items)}</p>
                <p>수집 목적: {plain(privacyConsent.purpose)}</p>
                <p>보유 기간: {plain(privacyConsent.retention)}</p>
                <p>{plain(privacyConsent.refusalNotice)}</p>
                <p><Link href="/privacy">개인정보처리방침</Link></p>
              </div>
            )}
            <p id="v2-error" className={`${s.error} ${s.wide}`} role="alert">{c.error?.text}</p>
          </form>
        )}
      </div>
    </section>
  );
}
