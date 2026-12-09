// 정보 화면 글자가 모두 갈무리7에 있는 글자인지 (없는 글자는 액정에 빈칸으로 보인다).
import { LCD_GRIDS } from '../../phone/layout';
import { charWidth, textWidth } from '../../text/measure';
import { ABOUT_SECTIONS } from '../About';

test('정보 화면 글자는 모두 그릴 수 있다', () => {
  const missing = [...ABOUT_SECTIONS.flat().join('')].filter((ch) => charWidth(ch) === undefined);
  expect(missing).toEqual([]);
});

test('라이선스 줄은 큰 글자에서도 한 줄에 들어간다', () => {
  const narrow = LCD_GRIDS.large.w - 4;
  expect(ABOUT_SECTIONS[2].filter((t) => textWidth(t) > narrow)).toEqual([]);
});
