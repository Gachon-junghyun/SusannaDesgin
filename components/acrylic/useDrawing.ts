"use client";

import { useEffect, useRef, useState } from "react";
import { acrylic, type Thickness } from "@/config/acrylic";
import type { Warning } from "@/lib/acrylic";
import { won } from "./company";
import type { Request, Result, Shape } from "./drawing.worker";
import { fileProblem, useInquiry } from "./inquiry";
import { QTY_PROBLEM, qtyOf } from "./qty";
import { pauseRecording } from "./recording";

/**
 * 도면 견적의 상태와 셈. 모양은 없습니다. 쓰는 법은 이 파일의 반환값 주석을 보세요.
 * 계산기(`drawing.worker.ts`)는 파일을 고른 뒤에야 내려받고, 파일은 이 브라우저 밖으로 나가지 않습니다.
 *
 * 🔴 금액은 «지금 값으로 계산이 끝난 것»만 보이고 문의에 들어갑니다. 결과마다 어떤 값으로 계산했는지(`key`)를 같이 두고,
 * 화면의 값과 다르면 금액을 비우고 문의를 잠급니다. 잘못된 숫자는 다른 값으로 바꾸지 않고 금액을 내지 않습니다.
 */

const [sheetW, sheetH] = acrylic.machine.maxSheetMm;
const margin = 2 * acrylic.cutting.marginMm;
const warningText: Record<Exclude<Warning, "background-rect" | "other-pages">, string> = {
  "text-not-outlined": "글자 윤곽선 변환 필요, 변환 전 글자는 계산 제외",
  "thin-feature": "두께보다 좁은 살 또는 틈",
  "shared-edge": "겹친 변, 절단 길이 두 번 계산",
  "embedded-image": "파일 안의 사진은 계산 제외",
  "layers-skipped": "일부 레이어 제외",
  clipped: "재단선이 대지 또는 클리핑 경계에 걸림, 별도 견적",
  "too-large": `최대 판 크기 ${sheetW} x ${sheetH}mm 초과`,
};
/** 계산기의 줄 이름을 단가표와 같은 말로 바꾸고, 이 순서로 보입니다. */
const lineName: Record<string, string> = { "레이저 절단": "절단", "아크릴 판재": "판값", 기본비: "기본 작업비", "최소 주문 차액": "최소 주문 차액" };
const lineOrder = Object.keys(lineName);

export const cutThicknesses = Object.keys(acrylic.cutting.perMeter) as Thickness[];
/** 자동 견적이 되는 형식과 첨부만 되는 DWG 까지 */
export const DRAWING_ACCEPT = ".ai,.pdf,.svg,.dxf,.dwg,.png,.jpg,.jpeg,.webp";
export const mm = (n: number) => (Math.round(n * 10) / 10).toLocaleString("ko-KR");

type Axis = "w" | "h";
/** 도면 한 장의 값과 결과. 파일마다 따로 있어 다른 도면을 보고 돌아와도 남습니다 */
type Job = {
  file: File;
  thickness: Thickness;
  qtyText: string;
  size: { axis: Axis; text: string } | null;
  ignoreBackground: boolean;
  hasBackground: boolean;
  include: string[] | undefined;
  /** 직접 고른 쪽. 안 골랐으면 재단선이 있는 첫 쪽을 계산기가 고릅니다 */
  page: number | undefined;
  result: Result | null;
  /** `result` 를 계산한 값(`keyOf`) */
  key: string;
  /** 마지막으로 그린 윤곽. 다시 계산하는 동안에도 그림은 남깁니다 */
  shape: Shape | null;
};

const newJob = (file: File, thickness: Thickness, qtyText: string): Job =>
  ({ file, thickness, qtyText, size: null, ignoreBackground: false, hasBackground: false, include: undefined, page: undefined, result: null, key: "", shape: null });

const sizeOf = (s: string) => (/^\d+(\.\d+)?$/.test(s.trim()) && Number(s) > 0 ? Number(s) : null);
const sizeProblem = "크기는 0보다 큰 숫자로 기입해 주시기 바랍니다.";

/** 기입한 값에 잘못이 있으면 그 까닭. 없으면 빈 글 */
const problemOf = (j: Pick<Job, "qtyText" | "size">) => (qtyOf(j.qtyText) == null ? QTY_PROBLEM : j.size && sizeOf(j.size.text) == null ? sizeProblem : "");

function optionsOf(j: Job) {
  const n = j.size ? sizeOf(j.size.text) ?? undefined : undefined;
  return {
    widthMm: j.size?.axis === "w" ? n : undefined, heightMm: j.size?.axis === "h" ? n : undefined,
    thickness: j.thickness, qty: qtyOf(j.qtyText) ?? 1, ignoreBackground: j.ignoreBackground, includeLayers: j.include, page: j.page,
  };
}
const keyOf = (j: Job) => JSON.stringify(optionsOf(j));

/** 도면 한 장을 보는 눈. 화면과 문의 글이 같은 것을 봅니다 */
function view(j: Job) {
  const problem = problemOf(j), fresh = !problem && j.key === keyOf(j) ? j.result : null;
  const ok = fresh?.ok ? fresh : null, box = ok?.shape.box;
  const layers = j.result && j.result.layers.length > 1 ? j.result.layers : [];
  const noLayer = Boolean(fresh) && layers.length > 0 && layers.every((l) => !l.included);
  const tooLarge = ok?.warnings.includes("too-large") ?? false;
  const ready = Boolean(ok?.sized && box), price = ready && !tooLarge ? ok!.price : null, manual = ready && !price;
  const status = problem ? "input" as const : !fresh ? "reading" as const : noLayer ? "layer" as const : !ok ? "error" as const : !ready ? "size" as const : "ready" as const;
  return { problem, fresh, ok, box, layers, noLayer, ready, price, manual, status };
}

/** 문의에 적을 글 */
function textOf(j: Job) {
  const v = view(j), qty = qtyOf(j.qtyText);
  const used = v.layers.filter((l) => l.included).map((l) => l.name).join(", ");
  return [
    `파일: ${j.file.name}`,
    v.ready && v.box && `크기 ${mm(v.box.width)} x ${mm(v.box.height)}mm`,
    `두께 ${j.thickness}, 수량 ${qty ? `${qty}개` : "미기입"}`,
    v.ready && v.ok && `절단 길이 ${mm(v.ok.cutLengthMm)}mm, 윤곽 ${v.ok.outerCount}개, 구멍 ${v.ok.holes}개`,
    (j.result?.pages?.length ?? 0) > 1 && `전체 ${j.result?.pageCount}쪽 중 ${j.result?.page}쪽`,
    used && `레이어: ${used}`,
    v.ok && j.hasBackground && j.ignoreBackground && "배경 네모 제외",
    v.price ? `예상 견적 ${won(v.price.total)}(부가세 포함)` : v.status === "size" ? "크기 미기입, 별도 견적" : v.noLayer ? "레이어 미선택, 별도 견적" : "별도 견적",
  ].filter(Boolean).join("\n");
}

const LIMIT = 30000;
const stopped = (seq: number, code: string, message: string): Result => ({ seq, ok: false, code, message, layers: [] });

/** 파일 하나를 맡는 일꾼. 너무 오래 걸리면 끊고, 값을 다시 바꾸면 새로 띄웁니다. */
function engine(file: File, done: (r: Result, key: string) => void) {
  let worker: Worker | null = null, timer = 0, seq = 0, key = "";
  const stop = () => { clearTimeout(timer); worker?.terminate(); worker = null; };
  return {
    file,
    ask(options: Request["options"], k: string) {
      key = k;
      const id = ++seq, first = !worker;
      if (!worker) {
        worker = new Worker(new URL("./drawing.worker.ts", import.meta.url), { type: "module" });
        worker.onmessage = ({ data }: MessageEvent<Result>) => { if (data.seq === seq) { clearTimeout(timer); done(data, key); } };
        worker.onerror = () => { stop(); done(stopped(seq, "worker", "파일 읽기 실패, 문의 첨부 가능"), key); };
      }
      clearTimeout(timer);
      timer = window.setTimeout(() => { stop(); done(stopped(seq, "timeout", "계산 시간 초과, 문의 첨부 가능"), key); }, LIMIT);
      worker.postMessage(first ? { seq: id, file, options } : { seq: id, options });
    },
    stop,
  };
}

export function useDrawing() {
  const { add } = useInquiry();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [current, setCurrent] = useState(0);
  const [fileError, setFileError] = useState("");
  const [over, setOver] = useState(false);
  // 파일을 고르기 전에 기입한 두께와 수량. 새 도면의 첫 값이 됩니다
  const [draft, setDraft] = useState<{ thickness: Thickness; qtyText: string }>({ thickness: "5T", qtyText: "1" });
  const runner = useRef<ReturnType<typeof engine> | null>(null);

  const job: Job | undefined = jobs[current];
  const file = job?.file;
  // 보고 있는 도면을 먼저, 그것이 끝나면 나머지 도면을 차례로 계산합니다. 안 열어 본 도면도 금액이 나오게
  const pending = (j: Job | undefined) => Boolean(j && !problemOf(j) && j.key !== keyOf(j));
  const target: Job | undefined = pending(job) ? job : jobs.find(pending);
  const targetFile = target?.file, key = target ? keyOf(target) : "", loaded = Boolean(target?.result);
  const own = job ? problemOf(job) : problemOf({ qtyText: draft.qtyText, size: null });
  const problem = own || (jobs.some((j) => problemOf(j)) ? "다른 도면의 수량 또는 크기를 확인해 주시기 바랍니다." : "");

  const change = (part: Partial<Job>) => setJobs((all) => all.map((j, i) => (i === current ? { ...j, ...part } : j)));

  function take(list: FileList | File[] | null) {
    const next = [...(list ?? [])];
    if (!next.length) return;
    pauseRecording();
    const bad = fileProblem(next);
    setFileError(bad);
    if (bad) return;
    const from = job ?? draft;
    setJobs(next.map((f) => newJob(f, from.thickness, qtyOf(from.qtyText) ? from.qtyText : "1")));
    setCurrent(0);
  }

  // 일꾼은 늘 하나. 읽은 파일을 들고 있다가 다른 파일 차례가 되면 바꿉니다(값만 바뀔 때는 다시 읽지 않습니다)
  useEffect(() => {
    if (!targetFile || runner.current?.file === targetFile) return;
    runner.current?.stop();
    runner.current = engine(targetFile, (result, k) => setJobs((all) => all.map((j) => (j.file !== targetFile ? j : {
      ...j, result, key: k,
      shape: result.ok ? result.shape : j.shape,
      hasBackground: j.hasBackground || (result.ok && result.warnings.includes("background-rect")),
    }))));
  }, [targetFile]);
  useEffect(() => () => { runner.current?.stop(); runner.current = null; }, []);

  // 값이 멈춘 뒤에 한 번만 계산합니다. 처음 읽기는 기다리지 않습니다.
  useEffect(() => {
    if (!key) return;
    const t = setTimeout(() => runner.current?.ask(JSON.parse(key) as Request["options"], key), loaded ? 120 : 0);
    return () => clearTimeout(t);
  }, [targetFile, key, loaded]);

  const v = job ? view(job) : null;
  const lines = v?.price
    ? [...v.price.lines].sort((a, b) => lineOrder.indexOf(a.label) - lineOrder.indexOf(b.label))
      .map((l) => ({ label: lineName[l.label] ?? l.label, text: won(l.amount) }))
      .concat({ label: "부가세", text: won(v.price.vat) })
    : [];
  const status = !v ? "empty" as const : v.status;
  const total = !v ? "" : v.price ? won(v.price.total) : status === "input" ? "기입 확인" : status === "layer" ? "레이어 선택" : v.manual ? "별도 견적" : status === "reading" && job?.result?.ok && job.result.sized ? "계산 중" : "";
  // 파일이 있으면 계산이 끝난(또는 자동 계산이 안 되는 것으로 정해진) 뒤에만 문의로 보냅니다
  const canSend = !problem && !jobs.some(pending);

  const shown = (axis: Axis) => {
    if (job?.size?.axis === axis) return job.size.text;
    const last = job?.result;
    if (!last?.ok || !last.sized) return "";
    return String(Math.round((axis === "w" ? last.shape.box.width : last.shape.box.height) * 10) / 10);
  };

  function send() {
    if (!canSend) return;
    if (!jobs.length) {
      const spec = `${draft.thickness}, ${qtyOf(draft.qtyText)}개, 도면 없음`;
      add([{ id: "drawing", part: "drawing", name: "도면 커팅", spec, amount: "별도 견적", text: `도면 커팅\n${spec}\n별도 견적`, files: [] }]);
      return;
    }
    add(jobs.map((j, i) => {
      const w = view(j), size = w.ready && w.box ? `, ${mm(w.box.width)} x ${mm(w.box.height)}mm` : "";
      return {
        id: `drawing:${i}`, part: "drawing" as const, name: "도면 커팅", files: [j.file],
        spec: `${j.file.name}, ${j.thickness}${size}, ${qtyOf(j.qtyText)}개`, amount: w.price ? won(w.price.total) : "별도 견적", text: `도면 커팅\n${textOf(j)}`,
      };
    }));
  }

  return {
    /** 고른 파일들과 지금 계산하는 파일. `take` 는 <input type=file> 의 files 나 끌어 놓은 files 를 받습니다. 값은 파일마다 따로 남습니다 */
    files: jobs.map((j) => j.file), file, current, pick: setCurrent, take, fileError,
    /** 끌어 놓는 자리에 그대로 펼칩니다: <div {...d.dropProps}> */
    over,
    dropProps: {
      onDragOver: (e: React.DragEvent) => { e.preventDefault(); setOver(true); },
      onDragLeave: () => setOver(false),
      onDrop: (e: React.DragEvent) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); },
    },
    thickness: job?.thickness ?? draft.thickness, thicknesses: cutThicknesses,
    setThickness: (t: Thickness) => (job ? change({ thickness: t }) : setDraft((d) => ({ ...d, thickness: t }))),
    /** 기입한 그대로 둡니다. 잘못된 값은 `problem` 으로 알리고 금액을 내지 않습니다 */
    qtyText: job?.qtyText ?? draft.qtyText,
    setQty: (s: string) => (job ? change({ qtyText: s }) : setDraft((d) => ({ ...d, qtyText: s }))),
    /** 가로와 세로는 비율로 묶여 있어 하나를 고치면 다른 하나가 바뀝니다 */
    width: shown("w"), height: shown("h"),
    setWidth: (text: string) => change({ size: { axis: "w", text } }), setHeight: (text: string) => change({ size: { axis: "h", text } }),
    /** 가로, 세로 칸을 보일지. 한 번 읽힌 도면이면 값이 잘못돼도 칸을 남깁니다 */
    hasSize: Boolean(job?.shape),
    /** 기입한 값의 잘못. 빈 글이면 없음 */
    problem,
    /** empty 파일 없음, reading 읽거나 다시 계산하는 중, input 값이 잘못됨(problem), error 못 읽음(message), size 크기 기입 필요, layer 레이어 전부 꺼짐, ready 계산 끝남(금액이 없으면 total 이 «별도 견적») */
    status,
    message: v?.fresh && !v.fresh.ok ? (v.fresh.code === "unsupported-format" ? "자동 계산 제외 형식, 문의 첨부 가능" : v.fresh.code === "no-contours" && job?.page ? "선택한 쪽에 재단선 없음" : v.fresh.message) : "",
    /** 윤곽선. DrawingShape 에 넘기거나 직접 그립니다 */
    shape: job?.shape ?? null,
    layers: v?.layers ?? [],
    toggleLayer: (id: string) => change({ include: (v?.layers ?? []).filter((x) => (x.id === id ? !x.included : x.included)).map((x) => x.id) }),
    /** 쪽이 둘 이상인 파일의 쪽들. 쪽을 바꾸면 크기, 레이어, 배경 고르기는 처음으로 돌아갑니다 */
    pages: (job?.result?.pages?.length ?? 0) > 1 ? job!.result!.pages! : [],
    page: job?.page ?? job?.result?.page ?? 1,
    setPage: (n: number) => change({ page: n, size: null, include: undefined, ignoreBackground: false, hasBackground: false }),
    warnings: (v?.ok?.warnings ?? []).filter((w) => w !== "background-rect").map((w) => (w === "other-pages" ? `전체 ${v?.ok?.pageCount}쪽 중 ${v?.ok?.page}쪽 계산${v?.ok?.pagesTruncated ? ", 앞 20쪽만 읽음" : ""}` : warningText[w])),
    /** 배경 네모가 있을 때만 고르는 칸을 보입니다 */
    hasBackground: job?.hasBackground ?? false, ignoreBackground: job?.ignoreBackground ?? false,
    setIgnoreBackground: (on: boolean) => change({ ignoreBackground: on }),
    facts: v?.ready && v.ok && v.box ? [
      { label: "절단 길이", text: `${mm(v.ok.cutLengthMm)}mm` },
      { label: "윤곽 수", text: `${v.ok.outerCount}개` },
      { label: "구멍 수", text: `${v.ok.holes}개` },
      { label: "판 크기", text: `${mm(v.box.width + margin)} x ${mm(v.box.height + margin)}mm` },
    ] : [],
    lines,
    /** «예상 견적» 옆에 그대로 적는 글(금액, 별도 견적, 레이어 선택, 기입 확인, 계산 중). 빈 글이면 칸을 그리지 않습니다 */
    total,
    minApplied: v?.price?.minApplied ?? false,
    /** 문의 단추를 누를 수 있는가. 계산 중이거나 값이 잘못되면 false */
    canSend,
    send,
  };
}
