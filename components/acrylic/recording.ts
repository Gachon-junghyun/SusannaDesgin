/**
 * 손님 도면을 다루는 동안 방문 녹화(Clarity)를 멈춥니다.
 *
 * `/acrylic` 은 녹화를 처음부터 켜지 않습니다(`lib/analytics.ts` 의 `CLARITY_SKIP`). 다른 페이지에서 건너온 방문은
 * `ClarityGate` 가 멈춥니다. 이 함수는 그 둘이 빠졌을 때의 마지막 안전장치라, 녹화가 떠 있을 때 한 번만 부릅니다.
 * 녹화는 화면 구조를 그대로 보내서 파일 이름과 윤곽선이 «문의 접수 시에만 전송»이라는 문구와 다르게 나갈 수 있습니다.
 */
let paused = false;

export function pauseRecording() {
  const { clarity } = window as unknown as { clarity?: (...args: unknown[]) => void };
  if (paused || typeof clarity !== "function") return;
  clarity("pause");
  paused = true;
}
