// 바이트 계산과 허용 글자 검사 (input_byte_limit_80 일부, input_emoji_blocked).
import { charBytes, charWidth, isAllowedChar, MAX_BYTES, textBytes, wrapText } from '../measure';

describe('input_byte_limit_80: 바이트 계산', () => {
  test('한글 완성형은 2바이트, ASCII는 1바이트', () => {
    expect(textBytes('가')).toBe(2);
    expect(textBytes('똠')).toBe(2); // KS X 1001 2,350자 밖이지만 CP949에는 있다
    expect(textBytes('abc 123')).toBe(7);
    expect(textBytes('^_^')).toBe(3);
  });

  test('특수문자와 한글 자모는 2바이트', () => {
    for (const ch of '★♪♥☆ㅋㅠㄱ') expect(charBytes(ch)).toBe(2);
  });

  test('한글 40자는 정확히 80바이트', () => {
    expect(textBytes('가'.repeat(40))).toBe(MAX_BYTES);
  });
});

describe('input_emoji_blocked: 허용되지 않는 글자', () => {
  test('요즘 이모지는 막힌다', () => {
    for (const ch of ['😀', '👍', '❤️', '🥲']) expect(isAllowedChar([...ch][0])).toBe(false);
    expect(textBytes('좋아😀')).toBeUndefined();
  });

  test('한자와 갈무리7에 없는 글자는 막힌다', () => {
    expect(isAllowedChar('漢')).toBe(false);
    expect(isAllowedChar('ㆍ')).toBe(false); // 아래아: 조합 중 표시는 · 로 대신한다
  });

  test('허용된 글자는 모두 폭이 있다', () => {
    for (const ch of '가힣aZ09 ★♪^_~·‥') expect(charWidth(ch)).toBeGreaterThan(0);
  });
});

describe('wrapText: 글자 단위 줄 나누기', () => {
  test('한글 9자(72픽셀)마다 줄이 바뀐다', () => {
    expect(wrapText('가'.repeat(20), 72)).toEqual(['가'.repeat(9), '가'.repeat(9), '가'.repeat(2)]);
  });

  test('줄 첫머리 띄어쓰기는 버린다', () => {
    expect(wrapText('가'.repeat(9) + ' 나', 72)).toEqual(['가'.repeat(9), '나']);
  });
});
