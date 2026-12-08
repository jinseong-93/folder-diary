// 입력 봇: 문장을 사람이 누를 키 순서로 바꾸고, 그대로 눌러 본다. 사용자가 누를 수 있는 키만 쓴다.
import {
  CONSONANT_CYCLES,
  DOUBLE_JONG,
  EN_CYCLES,
  emptyInput,
  inputText,
  MODES,
  press,
  STROKE_KEYS,
  VOWELS,
  type InputKey,
  type InputState,
  type Mode,
} from './cheonjiin';
import { SYMBOL_PAGES } from './symbols';

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const SPLIT_JONG: Record<string, string[]> = Object.fromEntries(Object.entries(DOUBLE_JONG).map(([pair, d]) => [d, [...pair]]));
const STROKE_TO_KEY: Record<string, InputKey> = Object.fromEntries(Object.entries(STROKE_KEYS).map(([k, s]) => [s, k as InputKey]));
const VOWEL_TO_STROKES: Record<string, string> = Object.fromEntries(Object.entries(VOWELS).map(([s, v]) => [v, s]));
const CONS_TO_KEY: Record<string, { key: InputKey; times: number }> = {};
for (const [key, chars] of Object.entries(CONSONANT_CYCLES)) chars.forEach((ch, i) => (CONS_TO_KEY[ch] = { key: key as InputKey, times: i + 1 }));
const EN_TO_KEY: Record<string, { key: InputKey; times: number }> = {};
const SYM_AT: Record<string, { page: number; key: InputKey }> = {};
SYMBOL_PAGES.forEach((page, p) => page.forEach((ch, i) => (SYM_AT[ch] = { page: p, key: String(i + 1) as InputKey })));
for (const [key, chars] of Object.entries(EN_CYCLES)) [...chars].forEach((ch, i) => (EN_TO_KEY[ch] = { key: key as InputKey, times: i + 1 }));

type Unit = { mode: Mode; kind: 'c' | 'v' | 'en' | 'num' | 'sym' | 'space'; ch: string };

function units(text: string): Unit[] {
  const out: Unit[] = [];
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const n = code - 0xac00;
      out.push({ mode: 'ko', kind: 'c', ch: CHO[Math.floor(n / 588)] });
      out.push({ mode: 'ko', kind: 'v', ch: JUNG[Math.floor((n % 588) / 28)] });
      const jong = JONG[n % 28];
      for (const j of SPLIT_JONG[jong] ?? (jong ? [jong] : [])) out.push({ mode: 'ko', kind: 'c', ch: j });
    } else if (ch === ' ') out.push({ mode: 'ko', kind: 'space', ch });
    else if (CONS_TO_KEY[ch]) out.push({ mode: 'ko', kind: 'c', ch });
    else if (VOWEL_TO_STROKES[ch] && !'·‥'.includes(ch)) out.push({ mode: 'ko', kind: 'v', ch });
    else if (/[0-9]/.test(ch)) out.push({ mode: 'num', kind: 'num', ch });
    else if (EN_TO_KEY[ch]) out.push({ mode: 'en', kind: 'en', ch });
    else if (SYM_AT[ch]) out.push({ mode: 'sym', kind: 'sym', ch });
    else throw new Error(`입력 봇이 칠 수 없는 글자: ${ch}`);
  }
  return out;
}

/** 문장을 칠 키 순서. 같은 키를 이어서 새 글자로 칠 때는 → 로 넘긴다. */
export function planKeys(text: string): InputKey[] {
  const keys: InputKey[] = [];
  let mode: Mode = 'ko';
  let symPage = 0;
  let prev: { kind: string; key?: string } | null = null;
  for (const u of units(text)) {
    if (u.kind !== 'space' && u.mode !== mode) {
      while (mode !== u.mode) {
        keys.push('*');
        mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
      }
      prev = null;
    }
    if (u.kind === 'space') {
      keys.push('#');
      prev = null;
    } else if (u.kind === 'c') {
      const { key, times } = CONS_TO_KEY[u.ch];
      if (prev?.kind === 'c' && prev.key === key) keys.push('right');
      for (let i = 0; i < times; i++) keys.push(key);
      prev = { kind: 'c', key };
    } else if (u.kind === 'v') {
      if (prev?.kind === 'v') keys.push('right');
      for (const s of VOWEL_TO_STROKES[u.ch]) keys.push(STROKE_TO_KEY[s]);
      prev = { kind: 'v' };
    } else if (u.kind === 'sym') {
      const { page, key } = SYM_AT[u.ch];
      while (symPage !== page) {
        keys.push('0');
        symPage = (symPage + 1) % SYMBOL_PAGES.length;
      }
      keys.push(key);
      prev = null;
    } else if (u.kind === 'num') {
      keys.push(u.ch as InputKey);
      prev = null;
    } else {
      const { key, times } = EN_TO_KEY[u.ch];
      if (prev?.kind === 'en' && prev.key === key) keys.push('right');
      for (let i = 0; i < times; i++) keys.push(key);
      prev = { kind: 'en', key };
    }
  }
  return keys;
}

/** 키를 stepMs 간격으로 누른다. 간격이 1초보다 짧으면 자동 넘김이 일어나지 않는다. */
export function typeKeys(keys: InputKey[], { start = 1_000_000, stepMs = 120, state = emptyInput() } = {}) {
  let s: InputState = state;
  let blocked = 0;
  keys.forEach((k, i) => {
    const r = press(s, k, start + i * stepMs);
    s = r.state;
    if (r.blocked) blocked++;
  });
  return { state: s, text: inputText(s), blocked };
}

/** 봇 한 번: 문장을 키로 바꿔 쳐 보고, 결과와 누른 횟수를 돌려준다. */
export function runBot(sentence: string) {
  const keys = planKeys(sentence);
  const { text, blocked } = typeKeys(keys);
  return { sentence, text, ok: text === sentence && blocked === 0, presses: keys.length, keys };
}
