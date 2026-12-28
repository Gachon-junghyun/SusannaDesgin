/** 수량 칸의 글을 정수로. 1부터 99999까지가 아니면 null 이고, 다른 값으로 바꿔 계산하지 않습니다 */
export const qtyOf = (s: string) => (/^\d{1,5}$/.test(s.trim()) && Number(s) > 0 ? Number(s) : null);
export const QTY_PROBLEM = "수량은 1부터 99999까지의 정수로 기입해 주시기 바랍니다.";
