/**
 * 고른 규격을 이 탭이 열려 있는 동안만 기억합니다(sessionStorage). 새로 고침이나 뒤로 가기에서 되살립니다.
 * 🔴 이름, 연락처, 요청 사항, 파일은 넣지 않습니다.
 */
const KEY = "susanna-acrylic:";

export function load<T>(name: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY + name) ?? "null") as T | null;
  } catch {
    return null; // 저장소가 막혔거나 모양이 깨짐
  }
}

export function save(name: string, value: unknown) {
  try {
    sessionStorage.setItem(KEY + name, JSON.stringify(value));
  } catch { /* 저장소가 막힌 브라우저. 기억만 못 할 뿐 주문은 됩니다 */ }
}
