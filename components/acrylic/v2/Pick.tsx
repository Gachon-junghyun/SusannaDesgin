"use client";

import s from "./v2.module.css";

/** 밑줄 한 줄짜리 파일 첨부. 파일 이름은 방문 녹화에서 가립니다. */
export default function Pick({ label, accept, files, onAdd, onRemove, className = "" }: {
  label: string;
  accept: string;
  files: File[];
  onAdd: (files: FileList | null) => void;
  onRemove: (file: File) => void;
  className?: string;
}) {
  return (
    <div className={`${s.field} ${className}`}>
      <label>
        <span style={{ display: "block" }}>{label}</span>
        <input type="file" multiple accept={accept} className={s.fileInput}
          onChange={(e) => {
            onAdd(e.target.files);
            e.target.value = "";
          }} />
        <span className={s.pick}>{files.length ? `${files.length}개 첨부` : "파일 선택"}</span>
      </label>
      {files.length > 0 && (
        <ul className={s.fileList} data-clarity-mask="true">
          {files.map((f, i) => (
            <li key={f.name + i}>
              <span>{f.name}</span>
              <button type="button" onClick={() => onRemove(f)} aria-label={`${f.name} 빼기`}>빼기</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
