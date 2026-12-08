// 숫자 키 오른쪽에 작게 찍는 글자. 지금 입력 모드에 따라 바뀐다(한글이 기본).
import { useSyncExternalStore } from 'react';
import { SYMBOL_PAGES } from '../input/symbols';
import type { KeyId } from './layout';

/** sym0, sym1…: 기호 모드의 각 쪽 */
export type LabelMode = 'ko' | 'en' | 'num' | `sym${number}`;

/** 위에서 아래로 쌓는 줄들. 'DOT'은 아래아(ㆍ) 자리의 점이다(갈무리7에 아래아 글자가 없다). */
export const KEY_LABELS: Record<string, Partial<Record<KeyId, string[]>>> = {
  // 숫자 옆에 나란히. 새 폰(v2)은 키가 넓어 폰 그림 1칸 크기로 들어간다
  ko: {
    '1': ['ㅣ'],
    '2': ['DOT'],
    '3': ['ㅡ'],
    '4': ['ㄱㅋ'],
    '5': ['ㄴㄹ'],
    '6': ['ㄷㅌ'],
    '7': ['ㅂㅍ'],
    '8': ['ㅅㅎ'],
    '9': ['ㅈㅊ'],
    '0': ['ㅇㅁ'],
  },
  // 당시 키패드처럼 대문자로 찍는다 (입력은 소문자부터)
  en: {
    '1': ['.,?'],
    '2': ['ABC'],
    '3': ['DEF'],
    '4': ['GHI'],
    '5': ['JKL'],
    '6': ['MNO'],
    '7': ['PQRS'],
    '8': ['TUV'],
    '9': ['WXYZ'],
    '0': ['@:/'],
  },
  num: {},
  // 기호: 키마다 그 키로 들어가는 기호 하나, 0에는 쪽 번호
  ...Object.fromEntries(
    SYMBOL_PAGES.map((page, p) => [
      `sym${p}`,
      { ...Object.fromEntries(page.map((ch, i) => [String(i + 1), [ch]])), '0': [`${p + 1}/${SYMBOL_PAGES.length}`] },
    ]),
  ),
};

let mode: LabelMode = 'ko';
const listeners = new Set<() => void>();

export function setKeyLabelMode(next: LabelMode) {
  if (next === mode) return;
  mode = next;
  listeners.forEach((l) => l());
}

export function useKeyLabelMode() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => mode,
  );
}
