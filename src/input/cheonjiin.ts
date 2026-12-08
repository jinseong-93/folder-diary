// 천지인 입력기: 키 입력을 자모 조각(토큰)으로 쌓고, 조각들을 한글로 조합해 보여 준다. 화면과 무관한 순수 로직.
import { MAX_BYTES, textBytes } from '../text/measure';
import { SYMBOL_PAGES } from './symbols';

export type InputKey = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '0' | '*' | '#' | 'left' | 'right' | 'delete' | 'clear';
export type Mode = 'ko' | 'en' | 'num' | 'sym';

/** 같은 키를 이 시간 안에 다시 누르면 글자가 바뀌고, 넘으면 다음 글자로 넘어간다 */
export const AUTO_ADVANCE_MS = 1000;

type ConsToken = { t: 'c'; key: string; idx: number };
type VowelToken = { t: 'v'; strokes: string };
type OtherToken = { t: 'x'; ch: string; key?: string; idx?: number };
type Token = ConsToken | VowelToken | OtherToken;

export type InputState = {
  /** 커서 왼쪽의 확정된 글자 */
  before: string;
  /** 커서 자리에서 조합 중인 자모 조각 */
  tokens: Token[];
  /** 커서 오른쪽 글자 */
  after: string;
  mode: Mode;
  lastKey: string | null;
  lastAt: number;
  /** 다음 키가 앞 글자를 바꾸지 않고 새 글자로 시작하는지 */
  sealed: boolean;
  /** 기호 모드에서 보고 있는 기호 표 쪽 (0부터) */
  symPage: number;
};

export type PressResult = {
  state: InputState;
  /** 80바이트를 넘어 입력을 막았는지 */
  blocked: boolean;
};

export const CONSONANT_CYCLES: Record<string, string[]> = {
  '4': ['ㄱ', 'ㅋ', 'ㄲ'],
  '5': ['ㄴ', 'ㄹ'],
  '6': ['ㄷ', 'ㅌ', 'ㄸ'],
  '7': ['ㅂ', 'ㅍ', 'ㅃ'],
  '8': ['ㅅ', 'ㅎ', 'ㅆ'],
  '9': ['ㅈ', 'ㅊ', 'ㅉ'],
  '0': ['ㅇ', 'ㅁ'],
};
export const STROKE_KEYS: Record<string, string> = { '1': 'ㅣ', '2': 'ㆍ', '3': 'ㅡ' };

/** 획(ㅣ ㆍ ㅡ) 순서 → 모음. ·와 ‥는 아직 모음이 안 된 중간 상태(갈무리7에 아래아가 없어 대신 쓴다). */
export const VOWELS: Record<string, string> = {
  'ㅣ': 'ㅣ',
  'ㅣㆍ': 'ㅏ',
  'ㅣㆍㆍ': 'ㅑ',
  'ㅣㆍㅣ': 'ㅐ',
  'ㅣㆍㆍㅣ': 'ㅒ',
  'ㆍ': '·',
  'ㆍㆍ': '‥',
  'ㆍㅣ': 'ㅓ',
  'ㆍㆍㅣ': 'ㅕ',
  'ㆍㅣㅣ': 'ㅔ',
  'ㆍㆍㅣㅣ': 'ㅖ',
  'ㆍㅡ': 'ㅗ',
  'ㆍㆍㅡ': 'ㅛ',
  'ㆍㅡㅣ': 'ㅚ',
  'ㆍㅡㅣㆍ': 'ㅘ',
  'ㆍㅡㅣㆍㅣ': 'ㅙ',
  'ㅡ': 'ㅡ',
  'ㅡㆍ': 'ㅜ',
  'ㅡㆍㆍ': 'ㅠ',
  'ㅡㅣ': 'ㅢ',
  'ㅡㆍㅣ': 'ㅟ',
  'ㅡㆍㆍㅣ': 'ㅝ',
  'ㅡㆍㆍㅣㅣ': 'ㅞ',
};
const INTERMEDIATE = new Set(['·', '‥']);

export const EN_CYCLES: Record<string, string> = {
  '1': ".,?!'-",
  '2': 'abcABC',
  '3': 'defDEF',
  '4': 'ghiGHI',
  '5': 'jklJKL',
  '6': 'mnoMNO',
  '7': 'pqrsPQRS',
  '8': 'tuvTUV',
  '9': 'wxyzWXYZ',
  '0': '@:/',
};

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
export const DOUBLE_JONG: Record<string, string> = {
  ㄱㅅ: 'ㄳ',
  ㄴㅈ: 'ㄵ',
  ㄴㅎ: 'ㄶ',
  ㄹㄱ: 'ㄺ',
  ㄹㅁ: 'ㄻ',
  ㄹㅂ: 'ㄼ',
  ㄹㅅ: 'ㄽ',
  ㄹㅌ: 'ㄾ',
  ㄹㅍ: 'ㄿ',
  ㄹㅎ: 'ㅀ',
  ㅂㅅ: 'ㅄ',
};

export const emptyInput = (): InputState => ({ before: '', tokens: [], after: '', mode: 'ko', lastKey: null, lastAt: 0, sealed: true, symPage: 0 });

const consChar = (t: ConsToken) => CONSONANT_CYCLES[t.key][t.idx];
const vowelChar = (t: VowelToken) => VOWELS[t.strokes];

type Syllable = { cho: string; jung?: string; jong?: string };

function build(s: Syllable): string {
  if (!s.jung) return s.cho;
  const code = 0xac00 + (CHO.indexOf(s.cho) * 21 + JUNG.indexOf(s.jung)) * 28 + JONG.indexOf(s.jong ?? '');
  return String.fromCharCode(code);
}

/** 토큰을 한글로 조합한다. 자음 뒤에 모음이 오면 그 자음은 다음 글자의 첫소리가 된다. */
export function compose(tokens: Token[]): string {
  let out = '';
  let cur: Syllable | null = null;
  const flush = () => {
    if (cur) out += build(cur);
    cur = null;
  };
  tokens.forEach((tok, i) => {
    if (tok.t === 'x') {
      flush();
      out += tok.ch;
      return;
    }
    if (tok.t === 'v') {
      const v = vowelChar(tok);
      if (INTERMEDIATE.has(v)) {
        flush();
        out += v;
        return;
      }
      if (cur && !cur.jung) {
        cur.jung = v;
        return;
      }
      flush();
      out += v;
      return;
    }
    const c = consChar(tok);
    const next = tokens[i + 1];
    if (next?.t === 'v') {
      flush();
      cur = { cho: c };
      return;
    }
    const s = cur as Syllable | null;
    if (s?.jung && !s.jong && JONG.includes(c)) {
      s.jong = c;
      return;
    }
    if (s?.jong && DOUBLE_JONG[s.jong + c]) {
      s.jong = DOUBLE_JONG[s.jong + c];
      return;
    }
    flush();
    cur = { cho: c };
  });
  flush();
  return out;
}

/** 아직 모음이 안 된 ·, ‥ 조각을 빼고 다시 조합한다 (가+ㄱ+· → 각) */
const settle = (tokens: Token[]) => compose(tokens.filter((t) => !(t.t === 'v' && INTERMEDIATE.has(VOWELS[t.strokes]))));

/** 화면에 보이는 글자 전체 */
export const inputText = (s: InputState) => s.before + compose(s.tokens) + s.after;
/** 보낼 때 쓰는 글자 */
export const finalText = (s: InputState) => s.before + settle(s.tokens) + s.after;
/** 커서 위치 (글자 수, 앞에서부터) */
export const cursorIndex = (s: InputState) => [...s.before + compose(s.tokens)].length;
/** 글자가 하나도 없는지 */
export const isEmpty = (s: InputState) => !s.before && !s.tokens.length && !s.after;

/** 조합 중인 조각을 확정하고 커서를 글자 위치 index로 옮긴다 (↑↓ 줄 이동에 쓴다) */
export function moveCursorTo(state: InputState, index: number): InputState {
  const chars = [...state.before + settle(state.tokens) + state.after];
  const i = Math.max(0, Math.min(chars.length, index));
  return { ...state, before: chars.slice(0, i).join(''), tokens: [], after: chars.slice(i).join(''), sealed: true, lastKey: null };
}

/** 같은 키를 다시 누르면 마지막 글자가 바뀌는 중인지 (자음 순환·영문 순환). 화면에서 밑줄로 보여 준다. */
export function isCycling(state: InputState, now: number): boolean {
  const last = state.tokens[state.tokens.length - 1];
  if (state.sealed || !last || now - state.lastAt >= AUTO_ADVANCE_MS) return false;
  return last.t === 'c' || (last.t === 'x' && last.key !== undefined);
}

/** * 키를 누를 때마다 이 순서로 바뀐다 */
export const MODES: Mode[] = ['ko', 'en', 'num', 'sym'];

/** 기호·이모티콘처럼 글자 묶음을 커서 자리에 넣는다. 80바이트를 넘거나 쓸 수 없는 글자면 막는다. */
export function insertText(state: InputState, text: string, now: number): PressResult {
  const settled = moveCursorTo(state, cursorIndex(state));
  const next = { ...settled, before: settled.before + text, lastKey: null, lastAt: now, sealed: true };
  const bytes = textBytes(inputText(next));
  if (bytes === undefined || bytes > MAX_BYTES) return { state: { ...settled, lastAt: now }, blocked: true };
  return { state: next, blocked: false };
}

export function press(state: InputState, key: InputKey, now: number): PressResult {
  const sealed = state.sealed || state.lastKey !== key || now - state.lastAt >= AUTO_ADVANCE_MS;
  const base = { ...state, lastKey: key, lastAt: now };
  const tokens = state.tokens;
  const last = tokens[tokens.length - 1];

  const accept = (next: Token[], extra: Partial<InputState> = {}): PressResult => {
    const bytes = textBytes(state.before + compose(next) + state.after);
    if (bytes === undefined || bytes > MAX_BYTES) return { state: { ...base, sealed: true }, blocked: true };
    return { state: { ...base, tokens: next, sealed: false, ...extra }, blocked: false };
  };

  const moved = (index: number): PressResult => ({ state: { ...moveCursorTo(state, index), lastKey: key, lastAt: now }, blocked: false });

  switch (key) {
    case 'right':
      // 조합 중이면 먼저 다음 글자로 넘기기만 한다. 넘긴 뒤에는 커서를 오른쪽으로.
      if ((tokens.length && !state.sealed) || !state.after) return { state: { ...base, sealed: true }, blocked: false };
      return moved(cursorIndex(state) + 1);
    case 'left':
      return moved(cursorIndex(state) - 1);
    case 'delete':
      // 조합 중이면 자모 하나, 아니면 커서 앞 글자 하나
      if (tokens.length) return { state: { ...base, tokens: tokens.slice(0, -1), sealed: true }, blocked: false };
      return { state: { ...base, before: [...state.before].slice(0, -1).join(''), sealed: true }, blocked: false };
    case 'clear':
      return { state: { ...base, before: '', tokens: [], after: '', sealed: true }, blocked: false };
    case '*':
      return { state: { ...base, mode: MODES[(MODES.indexOf(state.mode) + 1) % MODES.length], sealed: true }, blocked: false };
    case '#':
      return accept([...tokens, { t: 'x', ch: ' ' }], { sealed: true });
  }

  if (state.mode === 'num') return accept([...tokens, { t: 'x', ch: key }], { sealed: true });

  // 기호: 1~9는 지금 쪽의 기호, 0은 다음 쪽
  if (state.mode === 'sym') {
    if (key === '0') return { state: { ...base, symPage: (state.symPage + 1) % SYMBOL_PAGES.length, sealed: true }, blocked: false };
    return accept([...tokens, { t: 'x', ch: SYMBOL_PAGES[state.symPage][Number(key) - 1] }], { sealed: true });
  }

  if (state.mode === 'en') {
    const cycle = EN_CYCLES[key];
    if (!sealed && last?.t === 'x' && last.key === key) {
      const idx = ((last.idx ?? 0) + 1) % cycle.length;
      return accept([...tokens.slice(0, -1), { t: 'x', ch: cycle[idx], key, idx }]);
    }
    return accept([...tokens, { t: 'x', ch: cycle[0], key, idx: 0 }]);
  }

  // 한글
  const stroke = STROKE_KEYS[key];
  if (stroke) {
    // 획은 시간과 상관없이 앞 모음에 이어 붙는다. → 로 넘겼을 때만 새 모음으로 시작한다.
    if (last?.t === 'v' && !(state.sealed && state.lastKey === 'right') && VOWELS[last.strokes + stroke]) {
      return accept([...tokens.slice(0, -1), { t: 'v', strokes: last.strokes + stroke }]);
    }
    return accept([...tokens, { t: 'v', strokes: stroke }]);
  }
  if (!sealed && last?.t === 'c' && last.key === key) {
    const idx = (last.idx + 1) % CONSONANT_CYCLES[key].length;
    return accept([...tokens.slice(0, -1), { t: 'c', key, idx }]);
  }
  return accept([...tokens, { t: 'c', key, idx: 0 }]);
}
