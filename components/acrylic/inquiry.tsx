"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MAX_FILES, MAX_FILE_BYTES, MAX_TOTAL_BYTES, isAcceptedFile } from "@/lib/validate";
import { load, save } from "./saved";

export type Part = "letters" | "signs" | "drawing" | "group";
/** 주문 내용 한 줄. 문의 글과 딸린 파일이 늘 같이 움직입니다 */
export type OrderLine = {
  /** 같은 id 를 다시 담으면 앞 줄을 바꿉니다(같은 규격의 수량만 바꾼 경우) */
  id: string;
  part: Part;
  name: string;
  spec: string;
  /** «108,900원» 또는 «별도 견적». 부가세와 기본 작업비가 든 그 품목만의 금액 */
  amount: string;
  /** 문의에 적어 보낼 글 */
  text: string;
  files: File[];
};

type Inquiry = {
  /** 손님이 직접 쓴 요청 사항. 담은 품목은 `lines` 에 따로 있습니다 */
  message: string;
  setMessage: (v: string) => void;
  lines: OrderLine[];
  removeLine: (id: string) => void;
  product: string;
  /** 보낼 파일 전부(품목에 딸린 것과 문의 칸에서 고른 것) */
  files: File[];
  /** 문의 칸에서 직접 고른 파일. 하나씩 뺄 수 있는 것은 이것뿐이고, 품목에 딸린 파일은 품목과 같이 빠집니다 */
  own: File[];
  fileError: string;
  /** 첨부 한도 때문에 아직 못 담긴 품목. 파일을 빼면 저절로 담깁니다. 있는 동안 접수를 막습니다 */
  waiting: OrderLine[] | null;
  dropWaiting: () => void;
  addFiles: (list: File[]) => void;
  removeFile: (file: File) => void;
  /** 품목을 담고 문의 구역으로 갑니다. 도면과 단체 주문은 앞에 담은 것을 통째로 바꿉니다(지금 화면의 도면 전부를 담으므로) */
  add: (lines: OrderLine[]) => void;
  /** 접수가 끝난 뒤 담은 것, 고른 파일, 요청 사항을 비웁니다 */
  clear: () => void;
  /** 담을 때마다 1씩 늘어납니다. 화면에 짧게 알리는 데 씁니다 */
  added: number;
};

const Context = createContext<Inquiry | null>(null);

export function useInquiry() {
  const v = useContext(Context);
  if (!v) throw new Error("InquiryProvider 안에서만 씁니다");
  return v;
}

/** 접수 서버(`/api/quote`)와 같은 기준으로 미리 거릅니다. 파일 이름은 적지 않습니다(손님 이름이 들어 있기 쉬움). */
export function fileProblem(files: File[]) {
  if (files.length > MAX_FILES) return `첨부 ${MAX_FILES}개 초과`;
  const type = files.find((f) => !isAcceptedFile(f.name));
  if (type) return `첨부할 수 없는 형식${/\.[a-z0-9]{1,8}$/i.exec(type.name)?.[0].toLowerCase().replace(/^/, " ") ?? ""}`;
  if (files.some((f) => f.size > MAX_FILE_BYTES) || files.reduce((n, f) => n + f.size, 0) > MAX_TOTAL_BYTES)
    return `첨부 합계 ${Math.round(MAX_TOTAL_BYTES / 1024 / 1024)}MB 초과`;
  return "";
}

type State = { lines: OrderLine[]; own: File[]; waiting: OrderLine[] | null; error: string };
const all = (s: Pick<State, "lines" | "own">) => [...s.lines.flatMap((l) => l.files), ...s.own];
const WHOLE: Part[] = ["drawing", "group"];

/** 담아 봅니다. 첨부 한도를 넘으면 앞 내용을 그대로 두고 기다리게 합니다(글만 바뀌거나 파일만 바뀌는 일이 없게) */
function place(s: State, next: OrderLine[]): State {
  const ids = new Set(next.map((l) => l.id)), whole = new Set(next.map((l) => l.part).filter((p) => WHOLE.includes(p)));
  const lines = [...s.lines.filter((l) => !ids.has(l.id) && !whole.has(l.part)), ...next];
  const problem = fileProblem(all({ lines, own: s.own }));
  return problem ? { ...s, waiting: next, error: problem } : { ...s, lines, waiting: null, error: "" };
}
const retry = (s: State) => (s.waiting ? place(s, s.waiting) : s);

/** 문의 구역으로 바로 옮기고 첫 칸(이름)에 초점을 둡니다. 키보드로 온 손님이 앞 구역에 남지 않게 */
export function toContact() {
  const el = document.getElementById("contact");
  el?.scrollIntoView({ behavior: "instant" });
  const focus = () => {
    const field = el?.querySelector<HTMLElement>("[data-focus]");
    field?.focus({ preventScroll: true });
    // 담은 품목이 많아 이름 칸이 화면 아래로 밀렸으면 그 칸을 가운데로
    if (field && field.getBoundingClientRect().bottom > innerHeight * 0.75) field.scrollIntoView({ block: "center", behavior: "instant" });
    return Boolean(field);
  };
  // 접수 완료 화면에서 새 품목을 담으면 칸이 다시 그려진 뒤에야 초점을 둘 수 있습니다
  if (!focus()) setTimeout(focus, 60);
}

export function InquiryProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState("");
  const [state, setState] = useState<State>({ lines: [], own: [], waiting: null, error: "" });
  const [added, setAdded] = useState(0);
  const [ready, setReady] = useState(false);

  // 새로 고침이나 뒤로 가기에서 담은 품목을 되살립니다. 파일이 딸린 품목과 손님이 쓴 글은 저장하지 않습니다.
  useEffect(() => {
    const lines = load<OrderLine[]>("lines");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소는 첫 그림 뒤에만 읽힙니다
    if (Array.isArray(lines)) setState((s) => ({ ...s, lines: lines.map((l) => ({ ...l, files: [] })) }));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) save("lines", state.lines.filter((l) => !l.files.length));
  }, [ready, state.lines]);

  const add = useCallback((lines: OrderLine[]) => {
    setState((s) => place(s, lines));
    setAdded((n) => n + 1);
    toContact();
  }, []);

  const value = useMemo<Inquiry>(() => ({
    message, setMessage, add, added,
    lines: state.lines, waiting: state.waiting, fileError: state.error,
    product: [...new Set(state.lines.map((l) => l.name))].join(", "),
    files: all(state), own: state.own,
    removeLine: (id) => setState((s) => retry({ ...s, lines: s.lines.filter((l) => l.id !== id), error: "" })),
    clear: () => { setMessage(""); setState({ lines: [], own: [], waiting: null, error: "" }); },
    dropWaiting: () => setState((s) => ({ ...s, waiting: null, error: "" })),
    addFiles: (list) => setState((s) => {
      const own = [...s.own, ...list], problem = fileProblem(all({ lines: s.lines, own }));
      return problem ? { ...s, error: problem } : { ...s, own, error: s.waiting ? s.error : "" };
    }),
    removeFile: (file) => setState((s) => retry({ ...s, own: s.own.filter((f) => f !== file), error: "" })),
  }), [message, add, added, state]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
