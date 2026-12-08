// lock_flow: 비밀번호 잠금 흐름 (P0). 맞으면 풀리고, 틀리면 지워지고, 5번 틀리면 30초 기다린다.
import { EMPTY_ENTRY, EMPTY_SETUP, eraseDigit, MAX_FAILS, setupDigit, unlockDigit, WAIT_MS, waitLeftSec, type PinEntry } from '../pin';

const type = (e: PinEntry, keys: string, pin: string, now = 0) => {
  let r = { entry: e, result: 'typing' as string };
  for (const d of keys) r = unlockDigit(r.entry, d, pin, now);
  return r;
};

describe('lock_flow', () => {
  test('맞는 비밀번호는 네 번째 숫자에서 풀린다', () => {
    expect(type(EMPTY_ENTRY, '123', '1234').result).toBe('typing');
    expect(type(EMPTY_ENTRY, '1234', '1234')).toEqual({ entry: EMPTY_ENTRY, result: 'ok' });
  });

  test('틀리면 입력이 지워지고 틀린 횟수가 쌓인다', () => {
    const r = type(EMPTY_ENTRY, '0000', '1234');
    expect(r.result).toBe('wrong');
    expect(r.entry).toEqual({ digits: '', fails: 1, waitUntil: 0 });
  });

  test('지우기는 마지막 숫자만 지운다', () => {
    const r = type(EMPTY_ENTRY, '12', '1234');
    expect(eraseDigit(r.entry).digits).toBe('1');
    expect(type(eraseDigit(r.entry), '234', '1234').result).toBe('ok');
  });

  test(`${MAX_FAILS}번 틀리면 ${WAIT_MS / 1000}초 동안 숫자가 무시되고, 지나면 다시 풀 수 있다`, () => {
    let e = EMPTY_ENTRY;
    for (let i = 0; i < MAX_FAILS - 1; i++) e = type(e, '0000', '1234', 1000).entry;
    const locked = type(e, '0000', '1234', 1000);
    expect(locked.result).toBe('locked');
    expect(waitLeftSec(locked.entry, 1000)).toBe(30);
    // 기다리는 동안은 맞는 비밀번호도 안 된다
    expect(type(locked.entry, '1234', '1234', 1000 + WAIT_MS - 1).result).toBe('wait');
    expect(type(locked.entry, '1234', '1234', 1000 + WAIT_MS).result).toBe('ok');
  });

  test('새 비밀번호: 두 번 같게 넣으면 정해지고, 다르면 처음부터', () => {
    const run = (keys: string) => {
      let r: ReturnType<typeof setupDigit> = { state: EMPTY_SETUP, result: 'typing' };
      const results: string[] = [];
      for (const d of keys) {
        r = setupDigit(r.state, d);
        results.push(r.result);
      }
      return { r, results };
    };
    const ok = run('47294729');
    expect(ok.results[3]).toBe('next');
    expect(ok.r).toEqual({ state: EMPTY_SETUP, result: 'done', pin: '4729' });
    const bad = run('47294728');
    expect(bad.r.result).toBe('mismatch');
    expect(bad.r.state).toEqual(EMPTY_SETUP);
  });
});
