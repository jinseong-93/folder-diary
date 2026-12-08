// 글자 크기 2단계: 격자 값이 바뀌고, 가져다 쓰는 모듈에서도 바뀐 값이 보이는지.
import { applyTextSize, BODY_LINES, LCD_COLS, LCD_ROWS, LINE_COUNT, TEXT_SIZE, TEXT_WIDTH } from '../Lcd';
import { LCD_DOTS } from '../../phone/layout';

afterEach(() => applyTextSize('normal'));

test('보통: 100×66, 본문 4줄', () => {
  applyTextSize('normal');
  expect([LCD_COLS, LCD_ROWS, LINE_COUNT, BODY_LINES, TEXT_WIDTH, TEXT_SIZE]).toEqual([100, 66, 6, 4, 96, 'normal']);
});

test('크게: 87×57, 본문 3줄, 폰 격자도 같이 바뀐다', () => {
  applyTextSize('large');
  expect([LCD_COLS, LCD_ROWS, LINE_COUNT, BODY_LINES, TEXT_WIDTH, TEXT_SIZE]).toEqual([87, 57, 5, 3, 83, 'large']);
  expect(LCD_DOTS).toEqual({ w: 87, h: 57 });
});
