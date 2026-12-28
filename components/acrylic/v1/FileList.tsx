/** 고른 파일 이름과 빼기. 녹화에 이름이 남지 않게 가립니다. */
export default function FileList({ files, onRemove }: { files: File[]; onRemove: (f: File) => void }) {
  if (!files.length) return null;
  return (
    <ul className="v1-files v1-14" data-clarity-mask="true">
      {files.map((f, i) => (
        <li key={f.name + i}><span>{f.name}</span><button type="button" onClick={() => onRemove(f)} aria-label={`${f.name} 빼기`}>빼기</button></li>
      ))}
    </ul>
  );
}
