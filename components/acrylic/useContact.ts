"use client";

import { useState, useSyncExternalStore } from "react";
import { site } from "@/config/site";
import { trackLead } from "@/lib/analytics";
import { formatPhone, validateQuick } from "@/lib/validate";
import { useInquiry, type OrderLine } from "./inquiry";
import { pauseRecording } from "./recording";

/** 접수 서버의 간편 문의는 «설치지역»이 필수인데 이 페이지에는 그 칸이 없어, 어디서 온 문의인지 적어 보냅니다. */
const REGION = "아크릴 페이지 문의(지역 미기입)";

const noop = () => () => {};

type Field = "name" | "phone" | "agree";

/**
 * 문의 칸의 상태, 검증, 접수. 모양은 없습니다.
 * 칸의 `name` 속성은 name, phone, message, agree, company_website(숨은 칸)로 맞춥니다. 틀린 칸으로 초점을 옮길 때 씁니다.
 */
export function useContact() {
  const { message, setMessage, lines, removeLine, waiting, dropWaiting, product, files, own, fileError, addFiles, removeFile, clear, added } = useInquiry();
  // 스크립트가 붙기 전에는 접수 단추를 잠급니다. 그때 누르면 브라우저가 폼을 그냥 보내 버립니다
  const live = useSyncExternalStore(noop, () => true, () => false);
  const [lost, setLost] = useState(0);
  const [form, setForm] = useState({ name: "", phone: "", trap: "" });
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<{ field: Field | null; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  /** 접수된 내용. 그 뒤에 새 품목을 담으면(added 가 바뀌면) 문의 칸이 다시 열립니다 */
  const [receipt, setReceipt] = useState<{ lines: OrderLine[]; added: number } | null>(null);
  const state = sending ? "sending" as const : receipt?.added === added ? "done" as const : "idle" as const;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state !== "idle") return;
    if (waiting) {
      setError({ field: null, text: "첨부 한도 때문에 담기지 않은 품목이 있습니다. 첨부를 빼거나 새 품목을 취소해 주시기 바랍니다." });
      return;
    }
    const problems = validateQuick({ name: form.name, phone: form.phone, region: REGION, agree });
    const first: Field | null = problems.phone ? "phone" : problems.name ? "name" : problems.agree ? "agree" : null;
    if (first) {
      setError({
        field: first,
        text: {
          phone: form.phone.trim() ? "연락처 번호를 확인해 주시기 바랍니다." : "연락처를 기입해 주시기 바랍니다.",
          name: "이름을 기입해 주시기 바랍니다.",
          agree: "개인정보 수집 및 이용 동의를 확인해 주시기 바랍니다.",
        }[first],
      });
      const el = e.currentTarget.elements.namedItem(first);
      if (el instanceof HTMLElement) el.focus();
      return;
    }
    setError(null);
    setSending(true);
    try {
      const fd = new FormData();
      fd.set("kind", "quick");
      fd.set("name", form.name);
      fd.set("phone", form.phone);
      fd.set("region", REGION);
      fd.set("product", product ? `아크릴: ${product}` : "아크릴");
      fd.set("message", [...lines.map((l) => l.text), message.trim()].filter(Boolean).join("\n\n"));
      fd.set("agree", "true");
      fd.set("company_website", form.trap);
      files.forEach((f) => fd.append("files", f));
      const res = await fetch("/api/quote", { method: "POST", body: fd });
      if (!res.ok) throw new Error("failed");
      if (!form.trap) trackLead("quick");
      // 문의는 접수됐는데 파일만 보관하지 못한 경우. 서버가 그때만 이 칸을 붙입니다
      const reply = (await res.json().catch(() => null)) as { filesLost?: number[] } | null;
      setLost(reply?.filesLost?.length ?? 0);
      setReceipt({ lines, added });
      clear();
    } catch {
      setError({ field: null, text: `접수 실패. ${site.phone} 전화 문의 가능.` });
    } finally {
      setSending(false);
    }
  }

  return {
    name: form.name, setName: (v: string) => setForm((f) => ({ ...f, name: v })),
    phone: form.phone, setPhone: (v: string) => setForm((f) => ({ ...f, phone: formatPhone(v) })),
    /** 사람에게 안 보이는 칸(자동 입력 거르기). 화면 밖에 반드시 하나 둡니다 */
    trap: form.trap, setTrap: (v: string) => setForm((f) => ({ ...f, trap: v })),
    /** 손님이 직접 쓰는 요청 사항. 담은 품목은 `lines` 로 따로 보입니다 */
    message, setMessage,
    /** 담은 품목. 줄마다 이름, 규격, 금액과 빼기를 둡니다 */
    lines, removeLine,
    /** 첨부 한도 때문에 못 담긴 새 품목이 있는가. 취소는 dropWaiting */
    waiting: Boolean(waiting), dropWaiting,
    /** 스크립트가 붙었는가. 접수 단추를 `disabled={!live}` 로 */
    live,
    /** 접수된 뒤, 보관하지 못한 첨부 수 */
    lost,
    agree, setAgree,
    /** 문의 칸에서 직접 고른 파일. 품목에 딸린 파일은 `lines` 의 규격에 이름이 있습니다 */
    files: own, fileError, removeFile,
    addFiles: (list: FileList | null) => { pauseRecording(); addFiles([...(list ?? [])]); },
    error, state, onSubmit,
    /** 접수된 품목(state 가 done 일 때 보입니다). reopen 은 새 문의 */
    sent: receipt?.lines ?? [], reopen: () => setReceipt(null),
  };
}
