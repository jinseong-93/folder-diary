// 열린 폰 그림(153×331, 1x 격자)의 액정·키 좌표. 모든 값은 1x 픽셀 단위.

export const PHONE_W = 153;
export const PHONE_H = 331;

export type Rect = { x: number; y: number; w: number; h: number };

/**
 * 화면에 보여 줄 부분. 위 스피커와 아래 턱은 화면 밖으로 잘라 액정과 키패드를 크게 보여 준다.
 * 배율은 이 크기 기준으로 정한다. 아이폰 미니(375×812pt, 노치·홈 바 제외 세로 728pt)에서 9배가 되도록 세로 242칸.
 */
export const VIEW: Rect = { x: 20, y: 48, w: 114, h: 242 };

/** 액정 안쪽 (76×76칸). 글자는 이 안에만 그린다. */
export const LCD: Rect = { x: 39, y: 53, w: 76, h: 76 };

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

const NUM_COLS = [
  { visual: [34, 28], touch: [26, 37] },
  { visual: [64, 28], touch: [63, 30] },
  { visual: [94, 28], touch: [93, 34] },
] as const;
const NUM_ROWS = [
  { visual: [223, 16], touch: [221, 18] },
  { visual: [240, 16], touch: [239, 17] },
  { visual: [257, 15], touch: [256, 17] },
  { visual: [274, 15], touch: [273, 19] },
] as const;
const NUM_LABELS: KeyId[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['*', '0', '#'],
];

const numberKeys: KeyArea[] = NUM_LABELS.flatMap((row, r) =>
  row.map((id, c) => ({
    id,
    visual: { x: NUM_COLS[c].visual[0], y: NUM_ROWS[r].visual[0], w: NUM_COLS[c].visual[1], h: NUM_ROWS[r].visual[1] },
    touch: { x: NUM_COLS[c].touch[0], y: NUM_ROWS[r].touch[0], w: NUM_COLS[c].touch[1], h: NUM_ROWS[r].touch[1] },
  })),
);

const functionKeys: KeyArea[] = [
  { id: 'softLeft', visual: { x: 30, y: 186, w: 22, h: 15 }, touch: { x: 24, y: 180, w: 32, h: 21 } },
  { id: 'call', visual: { x: 30, y: 203, w: 24, h: 16 }, touch: { x: 24, y: 201, w: 32, h: 20 } },
  { id: 'softRight', visual: { x: 100, y: 186, w: 21, h: 15 }, touch: { x: 96, y: 180, w: 32, h: 21 } },
  { id: 'end', visual: { x: 98, y: 203, w: 24, h: 16 }, touch: { x: 96, y: 201, w: 32, h: 20 } },
  // 방향키는 가운데 OK를 먼저 두고, 그 바깥을 네 방향으로 나눈다. 순서가 곧 우선순위다.
  { id: 'ok', visual: { x: 67, y: 193, w: 18, h: 15 }, touch: { x: 67, y: 193, w: 18, h: 15 } },
  { id: 'up', visual: { x: 66, y: 182, w: 20, h: 10 }, touch: { x: 60, y: 180, w: 32, h: 13 } },
  { id: 'down', visual: { x: 66, y: 209, w: 20, h: 10 }, touch: { x: 60, y: 208, w: 32, h: 13 } },
  { id: 'left', visual: { x: 56, y: 193, w: 10, h: 15 }, touch: { x: 56, y: 193, w: 11, h: 15 } },
  { id: 'right', visual: { x: 86, y: 193, w: 10, h: 15 }, touch: { x: 85, y: 193, w: 11, h: 15 } },
];

export const KEY_AREAS: KeyArea[] = [...functionKeys, ...numberKeys];

/** 숫자 키의 숫자 그림 자리 (글자를 그 오른쪽에 붙인다). 1x 원본에서 잰 값. */
export const DIGIT_BOX: Partial<Record<KeyId, Rect>> = {
  '1': { x: 45, y: 227, w: 6, h: 8 },
  '2': { x: 73, y: 227, w: 8, h: 8 },
  '3': { x: 103, y: 227, w: 8, h: 8 },
  '4': { x: 43, y: 244, w: 8, h: 8 },
  '5': { x: 73, y: 244, w: 8, h: 8 },
  '6': { x: 103, y: 244, w: 8, h: 8 },
  '7': { x: 43, y: 261, w: 8, h: 8 },
  '8': { x: 73, y: 261, w: 8, h: 8 },
  '9': { x: 103, y: 261, w: 8, h: 8 },
  '*': { x: 43, y: 277, w: 9, h: 9 },
  '0': { x: 73, y: 277, w: 8, h: 9 },
  '#': { x: 101, y: 277, w: 10, h: 9 },
};
/** 숫자 오른쪽에서 키 안쪽 끝까지 글자를 쓸 수 있는 칸 수 */
export const LABEL_ROOM = 8;
