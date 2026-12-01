// 열린 폰 그림(v2, 140×272칸)의 액정·키 좌표. 값은 scripts/make-phone-v2.py가 그림과 함께 만든다. 1x 칸 단위.
import { GENERATED_LAYOUT } from './layout.generated';

export type Rect = { x: number; y: number; w: number; h: number };

export const PHONE_W = GENERATED_LAYOUT.phone.w;
export const PHONE_H = GENERATED_LAYOUT.phone.h;

/**
 * 화면에 보여 줄 부분. 새 폰은 화면 비율에 맞춰 그렸으므로 전체를 보여 준다.
 * 배율은 이 크기가 노치·홈 바를 뺀 영역에 들어가는 가장 큰 정수배 (아이폰 미니 8배).
 */
export const VIEW: Rect = { x: 0, y: 0, w: PHONE_W, h: PHONE_H };

/** 액정 안쪽. 글자는 이 안에만 그린다. */
export const LCD: Rect = GENERATED_LAYOUT.lcd;

export type KeyId =
  | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '*' | '0' | '#'
  | 'softLeft' | 'softRight' | 'call' | 'end'
  | 'up' | 'down' | 'left' | 'right' | 'ok';

export type KeyArea = {
  id: KeyId;
  /** 눌렀을 때 어둡게 칠할 그림상의 키 영역 */
  visual: Rect;
  /** 손가락이 닿으면 이 키로 치는 영역. 키 사이 틈까지 넓게 잡는다. */
  touch: Rect;
};

export const KEY_AREAS = GENERATED_LAYOUT.keys as unknown as KeyArea[];

/** 숫자 키의 숫자 그림 자리 */
export const DIGIT_BOX = GENERATED_LAYOUT.digitBox as Partial<Record<KeyId, Rect>>;

/** 숫자 오른쪽, 키 글자(ㄱㅋ, ABC …)를 쓸 자리 */
export const LABEL_BOX = GENERATED_LAYOUT.labelBox as Partial<Record<KeyId, Rect>>;
