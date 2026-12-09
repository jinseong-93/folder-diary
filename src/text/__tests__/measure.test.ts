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

describe('wrapText: 읽기 화면 줄 나누기', () => {
  test('띄어쓰기에서 끊어 낱말이 갈라지지 않는다', () => {
    expect(wrapText('오늘 하루를 한 통에 담아', 72)).toEqual(['오늘 하루를 한', '통에 담아']);
  });

  test('한 줄보다 긴 낱말은 한글 9자(72픽셀)마다 끊는다', () => {
    expect(wrapText('가'.repeat(20), 72)).toEqual(['가'.repeat(9), '가'.repeat(9), '가'.repeat(2)]);
  });

  test('줄 첫머리 띄어쓰기는 버린다', () => {
    expect(wrapText('가'.repeat(9) + ' 나', 72)).toEqual(['가'.repeat(9), '나']);
  });
});

describe('layoutText: 커서 자리', () => {
  const { layoutText, caretOnLine } = jest.requireActual('../measure') as typeof import('../measure');
  test('글자마다 커서 자리, 끝 자리', () => {
    const { lines, caret } = layoutText('가나', 72);
    expect(lines).toEqual(['가나']);
    expect(caret).toEqual([{ line: 0, x: 0 }, { line: 0, x: 8 }, { line: 0, x: 16 }]);
  });
  test('줄이 꽉 차면 끝 자리는 다음 줄 첫머리', () => {
    const { caret } = layoutText('가'.repeat(9), 72);
    expect(caret[9]).toEqual({ line: 1, x: 0 });
  });
  test('↑↓ 는 같은 가로 위치에 가장 가까운 자리로', () => {
    const { caret } = layoutText('가'.repeat(12), 72);
    expect(caretOnLine(caret, 11, -1)).toBe(2); // 둘째 줄 셋째 자리 → 첫 줄 셋째 자리
    expect(caretOnLine(caret, 2, 1)).toBe(11);
    expect(caretOnLine(caret, 2, -1)).toBe(-1);
  });
});

describe('render_lcd_no_overflow: 사용법 글자', () => {
  test('사용법 모든 줄이 한 줄(72픽셀)에 들어간다', () => {
    const { HELP_PAGES } = jest.requireActual('../../screens/helpPages') as typeof import('../../screens/helpPages');
    const { textWidth: w } = jest.requireActual('../measure') as typeof import('../measure');
    for (const p of HELP_PAGES) for (const l of p.lines) expect([l, w(l) <= 72]).toEqual([l, true]);
  });
});
