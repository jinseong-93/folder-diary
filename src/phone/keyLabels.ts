// 숫자 키 오른쪽에 작게 찍는 글자. 지금 입력 모드에 따라 바뀐다(한글이 기본).
import { useSyncExternalStore } from 'react';
import { SYMBOL_PAGES } from '../input/symbols';
import { LABEL_INK } from './keyLabels.generated';
import type { KeyId } from './layout';

/** sym0, sym1…: 기호 모드의 각 쪽 */
export type LabelMode = 'ko' | 'en' | 'num' | `sym${number}`;

/** *·# 옆 글자: 어느 모드든 *는 입력 모드 바꾸기, #은 띄어쓰기 (써 보기 전까지 몰랐다는 피드백, 2026-12-09) */
const EXTRA: Partial<Record<KeyId, string[]>> = { '*': ['모드'], '#': ['띄기'] };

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
    ...EXTRA,
  },
  // 입력이 소문자부터 나오므로 소문자로 찍는다 (대문자로 찍었더니 대·소문자가 섞여 깨져 보였다, 2026-12-09)
  en: {
    '1': ['.,?'],
    '2': ['abc'],
    '3': ['def'],
    '4': ['ghi'],
    '5': ['jkl'],
    '6': ['mno'],
    '7': ['pqrs'],
    '8': ['tuv'],
    '9': ['wxyz'],
    '0': ['@:/'],
    ...EXTRA,
  },
  num: { ...EXTRA },
  // 기호: 키마다 그 키로 들어가는 기호 하나, 0은 다음 쪽(쪽 번호는 액정 위 줄에)
  ...Object.fromEntries(
    SYMBOL_PAGES.map((page, p) => [
      `sym${p}`,
      { ...Object.fromEntries(page.map((ch, i) => [String(i + 1), [ch]])), '0': ['▶'], ...EXTRA },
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

/**
 * 한 모드의 글자들이 함께 쓰는 세로 띠 [줄 위에서의 시작, 높이] (글꼴 픽셀).
 * 키마다 잉크를 따로 가운데 맞추면 pqrs처럼 아래로 내려가는 글자가 위로 뜨고 _와 -가 똑같아 보였다(2026-12-16).
 * 모든 키가 이 띠를 숫자 가운데에 맞춰 같은 기준선에 앉는다.
 */
export function labelBand(labels: string[][]): [number, number] {
  const inks = labels.filter((l) => l.length === 1 && l[0] !== 'DOT').map((l) => LABEL_INK[l[0]]).filter(Boolean);
  if (!inks.length) return [0, 0];
  const top = Math.min(...inks.map((i) => i[2]));
  const bottom = Math.max(...inks.map((i) => i[2] + i[3]));
  return [top, bottom - top];
}
