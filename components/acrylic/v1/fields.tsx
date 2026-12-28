"use client";

import { site } from "@/config/site";

/** 주문 칸의 한 줄: 왼쪽 회색 이름표, 오른쪽 값. 값이 칸 하나면 이름표가 그 칸의 label 입니다 */
export function Row({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return <div className="v1-row">{htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span>{label}</span>}<div>{children}</div></div>;
}

export function Select<T extends string | number>({ id, label, value, options, onChange }: {
  id: string; label: string; value: T; options: readonly { value: T; text: string }[]; onChange: (v: T) => void;
}) {
  return (
    <Row label={label} htmlFor={id}>
      {/* 고른 글이 길면 두 줄로 보이게, 글은 뒤의 칸이 그리고 진짜 select 는 투명하게 위에 놓입니다 */}
      <div className="v1-choose">
        <span className="v1-box" aria-hidden="true">{options.find((o) => o.value === value)?.text}</span>
        <select id={id} value={value} onChange={(e) => onChange(options[e.target.selectedIndex].value)}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.text}</option>)}
        </select>
      </div>
    </Row>
  );
}

/** 빼기, 숫자 칸, 더하기. 잘못된 글은 그대로 두고 까닭을 아래에 적습니다 */
export function Quantity({ id, value, unit, onChange, problem }: { id: string; value: string; unit: string; onChange: (v: string) => void; problem?: string }) {
  const n = /^\d+$/.test(value.trim()) ? Number(value) : 0;
  return (
    <Row label="수량" htmlFor={id}>
      <div className="v1-qty">
        <button type="button" aria-label="수량 빼기" disabled={n <= 1} onClick={() => onChange(String(n - 1))}>-</button>
        <input id={id} inputMode="numeric" autoComplete="off" maxLength={6} value={value} aria-invalid={Boolean(problem) || undefined} aria-describedby={problem ? `${id}-problem` : undefined} onChange={(e) => onChange(e.target.value)} />
        <button type="button" aria-label="수량 더하기" onClick={() => onChange(String(n + 1))}>+</button>
        <span>{unit}</span>
      </div>
      {problem && <p id={`${id}-problem`} className="v1-error v1-14" role="alert">{problem}</p>}
    </Row>
  );
}

/** 합계. 작은 줄(글자 금액, 기본 작업비, 부가세)과 큰 합계, 단추 둘 */
export function Total({ lines, total, empty, canSend, onSend, children }: {
  lines: { label: string; text: string }[]; total: string; empty: string; canSend: boolean; onSend: () => void; children?: React.ReactNode;
}) {
  return (
    <>
      <div className="v1-sum">
        {lines.length > 0 && <dl>{lines.map((l) => <div key={l.label}><dt>{l.label}</dt><dd>{l.text}</dd></div>)}</dl>}
        <p className="v1-sum-total" aria-live="polite"><span>합계{lines.length > 0 && <small>부가세 포함</small>}</span><b data-total className={total ? "" : "is-empty"}>{total || empty}</b></p>
        {children}
      </div>
      <div className="v1-buy">
        <a href={site.phoneHref}>전화 문의</a>
        <button type="button" disabled={!canSend} onClick={onSend}>견적 문의</button>
      </div>
    </>
  );
}
