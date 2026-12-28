const baseFee = 15000;

export const acrylic = {
  /** 페이지 이름(2026-12-28). 사업자 정보와 접수 확인에는 법인명을 그대로 씁니다 */
  brand: "수산나아크릴",
  note: "수산나디자인 제안 단가안, 원, 부가세 별도",
  vat: 0.1, baseFee, minOrder: 30000,
  letters: {
    unit: "한글 1자, 영문, 숫자는 20% 할인(100원 단위 반올림), 양면테이프 포함, 도장, 인쇄 별도",
    heights: [100, 150, 200, 300, 400],
    "5T": [2500, 4000, 6000, 10500, 16500],
    "10T": [5500, 9000, 14000, 24000, 38000],
    latinRatio: 0.8, rounding: 100,
  },
  signs: {
    tiers: ["1개부터", "10개부터", "50개부터", "100개부터"],
    rows: [
      ["호실, 층, 동 표지판", "150x100 3T 인쇄", 9000, 6000, 5000, 4500],
      ["안내 표지판", "200x100 3T 인쇄", 10000, 7000, 5800, 5200],
      ["안내 표지판", "300x200 5T 인쇄", 22000, 17000, 15000, 14000],
      ["안내문 판", "A4 3T 인쇄", 18000, 14000, 12500, 11500],
      ["이중 현판", "300x200 3T 두 겹 인쇄, 시안 1회", 45000, 38000, 34000, null],
      ["이중 현판", "450x300 5T 두 겹 인쇄, 시안 1회", 78000, 68000, 62000, null],
      ["책상 명패", "250x60 5T 받침 포함, 2개부터", 27000, 23000, 20000, null],
    ],
    baseFeeApplies: "표지판과 안내문 판에만 기본비 1회",
    feeRows: [0, 1, 2, 3] as readonly number[],
    minimums: [1, 1, 1, 1, 1, 1, 2],
  },
  cutting: {
    perMeter: { "3T": [700, 600], "5T": [1600, 1400], "10T": [3800, 3400] },
    perMeterRule: "첫 값은 수량 50개 미만, 둘째 값은 50개 이상",
    platePerM2: { "3T": 45000, "5T": 75000, "10T": 150000 },
    plateRule: "개당 차지하는 네모(가로x세로)에 사방 3mm 여유를 더한 넓이 x 수량",
    baseFee, bulkQty: 50, marginMm: 3,
  },
  machine: {
    type: "CO2 레이저", maxSheetMm: [1200, 2400], maxSheetNote: "추정, 명판 확인 전",
    speedMmPerSec: { "3T": 30, "5T": 12, "10T": 5 },
  },
} as const;

export type Thickness = keyof typeof acrylic.cutting.perMeter;

export const messages = {
  "ai-not-pdf-compatible": "PDF 호환 파일 만들기를 켜고 다시 저장해 주시기 바랍니다.",
  encrypted: "암호를 해제한 파일을 선택해 주시기 바랍니다.",
  "size-required": "가로 또는 세로 길이를 mm로 입력해 주시기 바랍니다.",
  "invalid-size": "도안 비율에 맞는 양수 크기를 입력해 주시기 바랍니다.",
  "invalid-input": "규격과 수량을 확인해 주시기 바랍니다.",
  "manual-quote": "별도 견적",
  "no-contours": "글자를 윤곽선으로 변환해 주시기 바랍니다. 도안이 대지 밖에 있거나 PDF 호환 저장이 꺼져 있는지 확인해 주시기 바랍니다.",
  "unsupported-format": "지원하는 형식의 파일을 선택해 주시기 바랍니다.",
  "invalid-file": "원본을 확인하고 다시 저장해 주시기 바랍니다.",
  "too-complex": "도안을 단순하게 만들거나 파일을 나누어 주시기 바랍니다.",
} as const;
