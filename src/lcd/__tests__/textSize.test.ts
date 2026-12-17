// 글자 크기 2단계: 격자 값이 바뀌고, 가져다 쓰는 모듈에서도 바뀐 값이 보이는지.
import { applyTextSize, BODY_LINES, LCD_COLS, LCD_ROWS, LINE_COUNT, TEXT_SIZE, TEXT_WIDTH } from '../Lcd';
import fs from 'fs';
import path from 'path';
import { LCD_DOTS } from '../../phone/layout';

afterEach(() => applyTextSize('normal'));

test('보통: 100×101, 본문 7줄', () => {
  applyTextSize('normal');
  expect([LCD_COLS, LCD_ROWS, LINE_COUNT, BODY_LINES, TEXT_WIDTH, TEXT_SIZE]).toEqual([100, 101, 9, 7, 96, 'normal']);
});

test('크게: 87×91, 본문 6줄, 폰 격자도 같이 바뀐다', () => {
  applyTextSize('large');
  expect([LCD_COLS, LCD_ROWS, LINE_COUNT, BODY_LINES, TEXT_WIDTH, TEXT_SIZE]).toEqual([87, 91, 8, 6, 83, 'large']);
  expect(LCD_DOTS).toEqual({ w: 87, h: 91 });
});

test('격자 값을 모듈 맨 위에서 계산해 두지 않는다 (글자 크기를 바꿔도 따라가게)', () => {
  const root = path.join(__dirname, '../..');
  const files: string[] = [];
  const walk = (d: string) =>
    fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (e.name !== '__tests__') walk(p);
      } else if (/\.tsx?$/.test(e.name) && !e.name.includes('generated')) files.push(p);
    });
  walk(root);
  // 맨 앞 칸에서 시작하는 const 줄(함수가 아닌 값)에 격자 값이 들어가면 안 된다
  const bad = files.flatMap((f) =>
    fs
      .readFileSync(f, 'utf8')
      .split('\n')
      .filter((l) => /^(export )?const \w+ = (?!\(.*\) =>)/.test(l) && /\b(LCD_COLS|LCD_ROWS|LINE_COUNT|BODY_LINES|TEXT_WIDTH)\b/.test(l))
      .map((l) => `${path.relative(root, f)}: ${l}`),
  );
  expect(bad).toEqual([]);
});
