// 폴더 열기·닫기: 그림 순서와 시간.

/** 폰 그림 한 장. open만 액정과 키패드가 살아 있다 */
export type FoldFrame = 'open' | 'closed' | 'fold1' | 'fold2' | 'fold3';

/** 닫힌 → 열린 순서. 닫을 때는 거꾸로 */
export const OPEN_FRAMES: FoldFrame[] = ['closed', 'fold1', 'fold2', 'fold3', 'open'];
/** 사이 그림 한 장을 보여 주는 시간. 네 장이라 약 0.25초 (매일 보는 연출이라 짧게) */
export const FOLD_STEP_MS = 60;
/** 앱을 켜면 닫힌 폰을 이만큼 보여 준 뒤 연다 */
export const LAUNCH_CLOSED_MS = 450;
/** 닫힌 채 새 문자를 알리는 동안 수신음을 다시 울리는 간격 (수신음 약 1.1초 + 쉼) */
export const RING_AGAIN_MS = 5000;
