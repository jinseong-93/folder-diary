// 열린 폰 그림(v3, 86×182도트)의 액정·키 좌표. 값은 scripts/make-phone-v3.py가 그림과 함께 만든다. 1x 칸 = 폰 그림 1도트.
import { GENERATED_LAYOUT } from './layout.generated';

export type Rect = { x: number; y: number; w: number; h: number };

export const PHONE_W = GENERATED_LAYOUT.phone.w;
export const PHONE_H = GENERATED_LAYOUT.phone.h;

/**
 * 화면에 보여 줄 부분. 새 폰은 화면 비율에 맞춰 그렸으므로 전체를 보여 준다.
 * 배율은 이 크기가 노치·홈 바를 뺀 영역에 들어가는 가장 큰 정수배 (아이폰 미니 12배).
 */
export const VIEW: Rect = { x: 0, y: 0, w: PHONE_W, h: PHONE_H };

/** 액정 안쪽 (폰 그림 도트 기준). 글자는 이 안에만 그린다. */
export const LCD: Rect = GENERATED_LAYOUT.lcd;

/**
 * 액정 글자 격자 (액정 도트). 폰 그림 도트와 따로, 실제 폴더폰처럼 더 촘촘하다.
 * 액정 도트 한 칸의 크기는 이 격자가 액정 안에 들어가는 가장 큰 물리 픽셀 정수.
 * 보통 100×88: 아이폰 미니 9px, 한 줄 한글 12자, 8줄(제목 1, 본문 6, 소프트키 1).
 * 크게 87×80: 아이폰 미니 10px, 한 줄 한글 10자, 7줄(제목 1, 본문 5, 소프트키 1). 어느 배율에서도 보통보다 1px 이상 크다.
 * (2026-12-21 액정 세로를 114 → 100 폰 도트로 줄여 100×88, 87×80. 2026-12-17 키패드를 줄이고 액정을 114×114 폰 도트로 키우며 100×76 → 100×101, 87×66 → 87×91. 2026-12-09 66 → 76, 57 → 66줄. 문자 80바이트가 본문 4줄이라 보통에서는 한 줄이 남는다)
 */
export const LCD_GRIDS = { normal: { w: 100, h: 88 }, large: { w: 87, h: 80 } };
export type TextSize = keyof typeof LCD_GRIDS;
/** 지금 쓰는 격자. 글자 크기 설정에 따라 src/lcd/Lcd.tsx의 applyTextSize가 바꾼다 */
export const LCD_DOTS = { ...LCD_GRIDS.normal };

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
