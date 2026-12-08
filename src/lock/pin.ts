// 비밀번호 4자리 입력 규칙: 잠금 풀기(틀린 횟수와 기다리기), 새 비밀번호 정하기(두 번 입력해 맞추기).
export const PIN_LEN = 4;
/** 이만큼 틀리면 잠시 기다려야 한다 */
export const MAX_FAILS = 5;
export const WAIT_MS = 30_000;

export type PinEntry = { digits: string; fails: number; waitUntil: number };
export const EMPTY_ENTRY: PinEntry = { digits: '', fails: 0, waitUntil: 0 };
/** typing: 아직 덜 눌렀다, ok: 맞았다, wrong: 틀렸다(지움), locked: 너무 많이 틀려 기다려야 한다, wait: 기다리는 중이라 무시 */
export type UnlockResult = 'typing' | 'ok' | 'wrong' | 'locked' | 'wait';

export const waitLeftSec = (e: PinEntry, now: number) => Math.max(0, Math.ceil((e.waitUntil - now) / 1000));

/** 잠금 화면에서 숫자 하나를 눌렀을 때 */
export function unlockDigit(e: PinEntry, d: string, pin: string, now: number): { entry: PinEntry; result: UnlockResult } {
  if (now < e.waitUntil) return { entry: e, result: 'wait' };
  const digits = e.digits + d;
  if (digits.length < PIN_LEN) return { entry: { ...e, digits }, result: 'typing' };
  if (digits === pin) return { entry: EMPTY_ENTRY, result: 'ok' };
  const fails = e.fails + 1;
  if (fails >= MAX_FAILS) return { entry: { digits: '', fails: 0, waitUntil: now + WAIT_MS }, result: 'locked' };
  return { entry: { digits: '', fails, waitUntil: 0 }, result: 'wrong' };
}

export const eraseDigit = <T extends { digits: string }>(e: T): T => ({ ...e, digits: e.digits.slice(0, -1) });

export type SetupState = { step: 'new' | 'confirm'; first: string; digits: string };
export const EMPTY_SETUP: SetupState = { step: 'new', first: '', digits: '' };
/** typing: 덜 눌렀다, next: 한 번 더 입력, mismatch: 두 번이 달라 처음부터, done: 정해졌다(pin) */
export type SetupResult = 'typing' | 'next' | 'mismatch' | 'done';

/** 새 비밀번호를 정할 때 숫자 하나를 눌렀을 때 */
export function setupDigit(s: SetupState, d: string): { state: SetupState; result: SetupResult; pin?: string } {
  const digits = s.digits + d;
  if (digits.length < PIN_LEN) return { state: { ...s, digits }, result: 'typing' };
  if (s.step === 'new') return { state: { step: 'confirm', first: digits, digits: '' }, result: 'next' };
  if (digits === s.first) return { state: EMPTY_SETUP, result: 'done', pin: digits };
  return { state: EMPTY_SETUP, result: 'mismatch' };
}
