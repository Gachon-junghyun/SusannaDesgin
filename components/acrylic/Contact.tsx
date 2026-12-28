"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { privacyConsent, site } from "@/config/site";
import { trackLead } from "@/lib/analytics";
import { ACCEPTED_FILE_TYPES, formatPhone, validateQuick } from "@/lib/validate";
import Clip from "./Clip";
import { COMPANY } from "./company";
import FileField from "./FileField";
import { useInquiry } from "./inquiry";

/** 접수 서버의 간편 문의는 «설치지역»이 필수인데 이 페이지에는 그 칸이 없어, 어디서 온 문의인지 적어 보냅니다. */
const REGION = "아크릴 페이지 문의(지역 미기입)";
const plain = (s: string) => s.replace(/·/g, ", ");

export default function Contact() {
  const { message, setMessage, product, files, fileError, addFiles, removeFile } = useInquiry();
  const [form, setForm] = useState({ name: "", phone: "", trap: "" });
  const [agree, setAgree] = useState(false);
  const [detail, setDetail] = useState(false);
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const root = useRef<HTMLFormElement>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (state !== "idle") return;
    const problems = validateQuick({ name: form.name, phone: form.phone, region: REGION, agree });
    const first = problems.phone ? "phone" : problems.name ? "name" : problems.agree ? "agree" : null;
    if (first) {
      setError({
        phone: form.phone.trim() ? "연락처 번호를 확인해 주시기 바랍니다." : "연락처를 기입해 주시기 바랍니다.",
        name: "이름을 기입해 주시기 바랍니다.",
        agree: "개인정보 수집 및 이용 동의를 확인해 주시기 바랍니다.",
      }[first]);
      root.current?.querySelector<HTMLElement>(`#acr-${first}`)?.focus();
      return;
    }
    setError("");
    setState("sending");
    try {
      const fd = new FormData();
      fd.set("kind", "quick");
      fd.set("name", form.name);
      fd.set("phone", form.phone);
      fd.set("region", REGION);
      fd.set("product", product ? `아크릴: ${product}` : "아크릴");
      fd.set("message", message.trim());
      fd.set("agree", "true");
      fd.set("company_website", form.trap);
      files.forEach((f) => fd.append("files", f));
      const res = await fetch("/api/quote", { method: "POST", body: fd });
      if (!res.ok) throw new Error("failed");
      if (!form.trap) trackLead("quick");
      setState("done");
    } catch {
      setState("idle");
      setError(`접수 실패. ${site.phone} 전화 문의 가능.`);
    }
  }

  return (
    <section id="contact" className="acr-section has-rule" data-rise>
      <div className="acr-wrap acr-grid acr-contact">
        <div className="acr-contact-info">
          <h2 className="t-h2" data-spec="contact.title">견적 문의</h2>
          <p className="acr-contact-name t-h3" data-spec="contact.name">{COMPANY}</p>
          <p className="acr-contact-body t-body" data-spec="contact.body">연락처와 제작 내용을 기입해 주시기 바랍니다.</p>
          <p className="acr-contact-phone t-h3"><a href={site.phoneHref} data-spec="contact.phone">{site.phone}</a></p>
          <p className="acr-contact-address t-body" data-spec="contact.address">{site.address}</p>
        </div>
        <form ref={root} onSubmit={onSubmit} noValidate className="acr-contact-form acr-fields">
          <div className="acr-field" data-spec="contact.field1">
            <label htmlFor="acr-name" className="t-label">이름</label>
            <input id="acr-name" className="acr-input t-table" autoComplete="name" maxLength={60} value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </div>
          <div className="acr-field" data-spec="contact.field2">
            <label htmlFor="acr-phone" className="t-label">연락처</label>
            <input id="acr-phone" className="acr-input t-table" inputMode="tel" autoComplete="tel" value={form.phone}
              aria-describedby="acr-form-error" onChange={(e) => setForm((f) => ({ ...f, phone: formatPhone(e.target.value) }))} />
          </div>
          <div className="acr-field is-tall" data-spec="contact.field3">
            <label htmlFor="acr-message" className="t-label">제작 내용</label>
            <textarea id="acr-message" data-clarity-mask="true" className="acr-input t-table" maxLength={1900} value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <FileField id="acr-files" label="파일 첨부" spec="contact.field4" accept={ACCEPTED_FILE_TYPES}
            files={files} onAdd={addFiles} onRemove={removeFile} />
          {fileError && <p className="acr-error t-body" role="alert">{fileError}</p>}
          <input className="acr-trap" type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true"
            value={form.trap} onChange={(e) => setForm((f) => ({ ...f, trap: e.target.value }))} />
          <div className="acr-consent t-body">
            <label data-spec="contact.consent">
              <input id="acr-agree" type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span>개인정보 수집 및 이용 동의</span>
            </label>
            <button type="button" aria-expanded={detail} onClick={() => setDetail((v) => !v)}>{detail ? "닫기" : "내용"}</button>
          </div>
          {detail && (
            <div className="acr-consent-detail t-body">
              <p>수집 항목: {plain(privacyConsent.items)}</p>
              <p>수집 목적: {plain(privacyConsent.purpose)}</p>
              <p>보유 기간: {plain(privacyConsent.retention)}</p>
              <p>{plain(privacyConsent.refusalNotice)}</p>
              <p><Link href="/privacy">개인정보처리방침</Link></p>
            </div>
          )}
          <button type="submit" className="acr-button is-wide acr-contact-cta" data-spec="contact.cta" disabled={state !== "idle"}>
            {state === "sending" ? "접수 중" : "견적 문의 접수"}
          </button>
          <p id="acr-form-error" className="acr-contact-error t-body" role="alert" data-spec="contact.error">{error}</p>
          <p className="acr-contact-done t-h3" role="status" data-spec="contact.done">{state === "done" ? "견적 문의 접수 완료" : ""}</p>
        </form>
        <Clip name="factory" className="acr-contact-video" spec="contact.video" />
      </div>
    </section>
  );
}
