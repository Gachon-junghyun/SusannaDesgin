"use client";

import { pauseRecording } from "./recording";

/** 이름 왼쪽, 밑줄 칸 오른쪽의 파일 첨부 한 줄. */
export default function FileField({ id, label, spec, accept, files, onAdd, onRemove }: {
  id: string;
  label: string;
  spec: string;
  accept: string;
  files: File[];
  onAdd: (files: File[]) => void;
  onRemove: (file: File) => void;
}) {
  return (
    <div className="acr-field is-file" data-spec={spec}>
      <span className="t-label" id={`${id}-label`}>{label}</span>
      <div className="acr-file">
        <label className="acr-input t-table">
          <input id={id} type="file" multiple accept={accept} aria-labelledby={`${id}-label`}
            onChange={(e) => {
              pauseRecording();
              onAdd([...(e.target.files ?? [])]);
              e.target.value = "";
            }} />
          <span>파일 선택</span>
        </label>
        {files.length > 0 && (
          <ul className="acr-file-list t-table" data-clarity-mask="true">
            {files.map((f, i) => (
              <li key={f.name + i}>
                <span>{f.name}</span>
                <button type="button" onClick={() => onRemove(f)} aria-label={`${f.name} 빼기`}>빼기</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
