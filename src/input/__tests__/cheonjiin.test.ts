// 천지인 입력기 검사: input_cheonjiin_compose, input_byte_limit_80, input_bot_sentence.
import * as fs from 'fs';
import * as path from 'path';
import { runBot, typeKeys } from '../bot';
import { AUTO_ADVANCE_MS, emptyInput, finalText, press, type InputKey } from '../cheonjiin';

const t = (seq: string) => typeKeys(seq.split(' ').filter(Boolean) as InputKey[]).text;

describe('input_cheonjiin_compose', () => {
  test('모음 획 조합', () => {
    expect(t('0 1 2')).toBe('아');
    expect(t('0 1 2 2')).toBe('야');
    expect(t('0 2 1')).toBe('어');
    expect(t('0 2 2 1')).toBe('여');
    expect(t('0 2 3')).toBe('오');
    expect(t('0 3 2')).toBe('우');
    expect(t('0 3 2 2')).toBe('유');
    expect(t('0 3 1')).toBe('의');
    expect(t('0 1 2 1')).toBe('애');
    expect(t('0 2 1 1')).toBe('에');
    expect(t('0 2 3 1 2')).toBe('와');
    expect(t('0 3 2 2 1')).toBe('워');
    expect(t('0 3 2 1')).toBe('위');
  });

  test('모음이 되기 전 중간 상태는 · ‥ 로 보인다', () => {
    expect(t('4 2')).toBe('ㄱ·');
    expect(t('4 2 2')).toBe('ㄱ‥');
    expect(t('4 2 2 1')).toBe('겨');
  });

  test('자음은 누를 때마다 바뀐다 (ㄱ→ㅋ→ㄲ→ㄱ)', () => {
    expect(t('4')).toBe('ㄱ');
    expect(t('4 4')).toBe('ㅋ');
    expect(t('4 4 4')).toBe('ㄲ');
    expect(t('4 4 4 4')).toBe('ㄱ');
    expect(t('5 5 1 2')).toBe('라');
    expect(t('0 0 1 2')).toBe('마');
  });

  test('받침과 다음 글자 첫소리 넘김', () => {
    expect(t('4 1 2 5')).toBe('간');
    expect(t('4 1 2 5 1 2')).toBe('가나');
    expect(t('6 1 2 5 5 4')).toBe('닭');
    expect(t('6 1 2 5 5 4 0 1')).toBe('닭이');
    expect(t('6 1 2 5 5 4 1')).toBe('달기');
  });

  test('같은 키 자음을 이어 쓸 때는 → 로 넘긴다', () => {
    expect(t('4 1 2 4')).toBe('각');
    expect(t('4 1 2 4 right 4 1')).toBe('각기');
    expect(t('4 1 2 4 4 1')).toBe('가키');
  });

  test('1초가 지나면 자동으로 다음 글자로 넘어간다', () => {
    let s = emptyInput();
    s = press(s, '4', 0).state;
    s = press(s, '1', 100).state;
    s = press(s, '2', 200).state;
    s = press(s, '4', 300).state;
    s = press(s, '4', 300 + AUTO_ADVANCE_MS).state; // 새 ㄱ
    s = press(s, '1', 300 + AUTO_ADVANCE_MS + 100).state;
    expect(finalText(s)).toBe('각기');
  });

  test('띄어쓰기, 지우기, 전체 지우기', () => {
    expect(t('4 1 2 # 5 1 2')).toBe('가 나');
    expect(t('4 1 2 5 delete')).toBe('가');
    expect(t('4 1 2 delete')).toBe('ㄱ');
    expect(t('4 1 2 5 clear')).toBe('');
  });

  test('* 로 한 → 영 → 숫자 → 기호 모드', () => {
    expect(t('* 4 4 3 3 5 5 5 right 5 5 5 6 6 6')).toBe('hello');
    expect(t('* * 1 2 3')).toBe('123');
    expect(t('* * * 1 2 0 1')).toBe('.,(');
    expect(t('* * * * 4 1 2')).toBe('가');
  });

  test('보낼 때는 모음이 안 된 · 를 뺀다', () => {
    let s = emptyInput();
    for (const [i, k] of (['4', '1', '2', '4', '2'] as InputKey[]).entries()) s = press(s, k, i * 100).state;
    expect(finalText(s)).toBe('각');
  });
});

describe('input_byte_limit_80', () => {
  test('한글 40자에서 더 입력되지 않고 막혔다고 알린다', () => {
    const forty = '가'.repeat(40);
    const { state, text } = typeKeys(
      [...forty].flatMap((_, i) => (i === 0 ? ['4', '1', '2'] : ['right', '4', '1', '2']) as InputKey[]),
    );
    expect(text).toBe(forty);
    const r = press(state, '#', 9_999_999); // 띄어쓰기 1바이트도 넘친다
    expect(r.blocked).toBe(true);
    expect(finalText(r.state)).toBe(forty);
  });

  test('받침은 글자 수를 늘리지 않으므로 80바이트에서도 들어간다', () => {
    const { state } = typeKeys([...'가'.repeat(40)].flatMap((_, i) => (i === 0 ? ['4', '1', '2'] : ['right', '4', '1', '2']) as InputKey[]));
    const r = press(state, '5', 9_999_999);
    expect(r.blocked).toBe(false);
    expect(finalText(r.state).endsWith('간')).toBe(true);
  });

  test('영문·숫자는 1바이트라 80자까지', () => {
    const { text, blocked } = typeKeys(['*', '*', ...Array(81).fill('1')] as InputKey[]);
    expect(text.length).toBe(80);
    expect(blocked).toBe(1);
  });
});

const SENTENCES = [
  '오늘은 비가 왔다',
  '우산을 안 가져가서 편의점에서 하나 샀다',
  '닭갈비 먹고 싶다',
  '꽃이 피었다 봄이다',
  '괜찮아 잘하고 있어',
  '읽고 싶은 책 3권',
  '내일 9시 회의',
  '1년 뒤의 나에게',
  '삶은 계란 맛있다',
  '쌍둥이 똑같아',
  '앉아서 쉬었다',
  '훨씬 낫다',
  'ok 알겠어',
  'hello world',
  '생일 축하해★',
  '보고 싶다 ㅠ_ㅠ',
];

describe('input_bot_sentence', () => {
  const log: string[] = [];
  afterAll(() => {
    // 누른 횟수 기록: 입력이 답답한지 가늠하는 참고값
    const out = path.join(__dirname, '..', '..', '..', 'docs', 'qa', 'input-bot.md');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(
      out,
      ['# 입력 봇 기록', '', '`npm test`가 자동으로 갱신한다. 누른 횟수는 답답함을 가늠하는 참고값이다.', '', '| 문장 | 글자 수 | 누른 횟수 | 글자당 |', '| --- | --- | --- | --- |', ...log, ''].join('\n'),
    );
  });

  test.each(SENTENCES)('%s', (sentence) => {
    const r = runBot(sentence);
    expect(r.text).toBe(sentence);
    expect(r.ok).toBe(true);
    const chars = [...sentence].length;
    log.push(`| ${sentence} | ${chars} | ${r.presses} | ${(r.presses / chars).toFixed(1)} |`);
  });

  test('한글 완성형 11,172자를 모두 칠 수 있다', () => {
    const failed: string[] = [];
    for (let c = 0xac00; c <= 0xd7a3; c++) {
      const ch = String.fromCharCode(c);
      if (runBot(ch).text !== ch) failed.push(ch);
    }
    expect(failed).toEqual([]);
  });

  test('두 글자 이어 치기 (무작위 5,000쌍)', () => {
    let seed = 7;
    const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const failed: string[] = [];
    for (let i = 0; i < 5000; i++) {
      const pair = String.fromCharCode(0xac00 + Math.floor(rand() * 11172)) + String.fromCharCode(0xac00 + Math.floor(rand() * 11172));
      if (runBot(pair).text !== pair) failed.push(pair);
    }
    expect(failed.slice(0, 10)).toEqual([]);
  });
});

describe('input_cheonjiin_compose: 순환 중 표시', () => {
  const { isCycling } = jest.requireActual('../cheonjiin') as typeof import('../cheonjiin');
  test('자음을 누른 직후 1초 동안만 순환 중', () => {
    let s = emptyInput();
    s = press(s, '4', 0).state;
    expect(isCycling(s, 500)).toBe(true);
    expect(isCycling(s, AUTO_ADVANCE_MS)).toBe(false);
    expect(isCycling(press(s, 'right', 600).state, 600)).toBe(false);
    expect(isCycling(press(s, '1', 600).state, 700)).toBe(false); // 모음은 순환하지 않는다
  });
});

describe('input_cheonjiin_compose: 커서 이동', () => {
  const { cursorIndex, moveCursorTo, inputText: textOf } = jest.requireActual('../cheonjiin') as typeof import('../cheonjiin');
  const run = (seq: string, start = emptyInput()) =>
    typeKeys(seq.split(' ').filter(Boolean) as InputKey[], { state: start }).state;

  test('← 로 옮기면 조합 중 글자가 확정되고 커서가 한 글자 앞으로', () => {
    const s = run('4 1 2 5 1 2 left');
    expect(textOf(s)).toBe('가나');
    expect(cursorIndex(s)).toBe(1);
  });

  test('가운데에 넣으면 앞뒤 글자와 섞이지 않는다', () => {
    const s = run('4 1 2 5 1 2 left 6 1 2');
    expect(textOf(s)).toBe('가다나');
    expect(cursorIndex(s)).toBe(2);
  });

  test('가운데에서 지우기는 커서 앞 글자 하나', () => {
    const s = run('4 1 2 5 1 2 6 1 2 left delete');
    expect(textOf(s)).toBe('가다');
    expect(cursorIndex(s)).toBe(1);
  });

  test('→ 는 조합 중이면 넘기기만, 아니면 커서를 오른쪽으로', () => {
    let s = run('4 1 2 5 1 2 left left');
    expect(cursorIndex(s)).toBe(0);
    s = run('right', s);
    expect(cursorIndex(s)).toBe(1);
    s = run('4', s); // ㄱ 조합 중
    s = run('right', s); // 넘기기만
    expect(textOf(s)).toBe('가ㄱ나');
    expect(cursorIndex(s)).toBe(2);
    s = run('right', s); // 이제 커서 이동
    expect(cursorIndex(s)).toBe(3);
  });

  test('moveCursorTo는 글자 위치로 옮긴다 (줄 이동용)', () => {
    const s = moveCursorTo(run('4 1 2 5 1 2 6 1 2'), 1);
    expect(textOf(s)).toBe('가나다');
    expect(cursorIndex(s)).toBe(1);
  });

  test('가운데에 넣어도 80바이트를 넘으면 막힌다', () => {
    const full = moveCursorTo(run([...'가'.repeat(40)].map((_, i) => (i ? 'right 4 1 2' : '4 1 2')).join(' ')), 10);
    const r = press(full, '4', 99_999_999);
    expect(r.blocked).toBe(true);
  });
});

describe('input_emoji_blocked 기호·이모티콘', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { EMOTICONS, SYMBOL_PAGES } = require('../symbols');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { insertText, emptyInput, inputText, press } = require('../cheonjiin');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { isAllowedChar, textWidth } = require('../../text/measure');

  test('기호 표와 이모티콘은 모두 입력할 수 있는 글자', () => {
    for (const s of [...SYMBOL_PAGES.flat(), ...EMOTICONS]) for (const ch of s) expect([s, isAllowedChar(ch)]).toEqual([s, true]);
    for (const page of SYMBOL_PAGES) expect(page).toHaveLength(9);
  });

  test('이모티콘은 목록 한 줄에 들어간다', () => {
    for (const e of EMOTICONS) expect(textWidth(e)).toBeLessThan(80);
  });

  test('커서 자리에 넣고, 조합 중인 글자는 먼저 확정', () => {
    let s = emptyInput();
    for (const k of ['4', '1', '2']) s = press(s, k, 0).state; // 가
    s = press(s, 'left', 0).state;
    const r = insertText(s, '^_^', 10);
    expect(r.blocked).toBe(false);
    expect(inputText(r.state)).toBe('^_^가');
  });

  test('80바이트를 넘으면 막는다', () => {
    const s = { ...emptyInput(), before: 'a'.repeat(79) };
    expect(insertText(s, '★', 0).blocked).toBe(true);
    expect(insertText(s, '!', 0).blocked).toBe(false);
  });

  test('요즘 이모지는 넣을 수 없다', () => {
    expect(insertText(emptyInput(), '😀', 0).blocked).toBe(true);
  });
});

describe('input_emoji_blocked 요즘 키보드', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { fitTyped } = require('../modern');

  test('이모지·한자는 빠지고 허용된 특수문자는 남는다', () => {
    expect(fitTyped('좋아😀★漢♪')).toBe('좋아★♪');
  });

  test('80바이트를 넘는 뒷부분은 잘린다', () => {
    expect(fitTyped('가'.repeat(41))).toBe('가'.repeat(40));
    expect(fitTyped('a'.repeat(79) + '가')).toBe('a'.repeat(79));
  });

  test('줄바꿈은 띄어쓰기로', () => {
    expect(fitTyped('안녕\n잘자')).toBe('안녕 잘자');
  });

  test('조합 중인 자모도 그대로 둔다', () => {
    expect(fitTyped('안ㄴ')).toBe('안ㄴ');
  });
});
