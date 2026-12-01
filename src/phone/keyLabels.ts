// 숫자 키 오른쪽에 작게 찍는 글자. 지금 입력 모드에 따라 바뀐다(한글이 기본).
import { useSyncExternalStore } from 'react';
import type { KeyId } from './layout';

export type LabelMode = 'ko' | 'en' | 'num';

/** 위에서 아래로 쌓는 줄들. 'DOT'은 아래아(ㆍ) 자리의 점이다(갈무리7에 아래아 글자가 없다). */
export const KEY_LABELS: Record<LabelMode, Partial<Record<KeyId, string[]>>> = {
  // 한글 자음 둘은 나란히 두면 너무 작아져서 위아래로 쌓는다
  ko: {
    '1': ['ㅣ'],
    '2': ['DOT'],
    '3': ['ㅡ'],
    '4': ['ㄱ', 'ㅋ'],
    '5': ['ㄴ', 'ㄹ'],
    '6': ['ㄷ', 'ㅌ'],
    '7': ['ㅂ', 'ㅍ'],
    '8': ['ㅅ', 'ㅎ'],
    '9': ['ㅈ', 'ㅊ'],
    '0': ['ㅇ', 'ㅁ'],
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
