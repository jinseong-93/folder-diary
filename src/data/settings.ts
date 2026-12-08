// 설정 값(지금은 키보드 종류 하나). 기기에만 저장하고, 바뀌면 보고 있는 화면에 바로 알린다.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/** keypad: 폰 키패드(천지인), modern: 요즘 키보드(아이폰 기본 키보드) */
export type Keyboard = 'keypad' | 'modern';
export const KEYBOARD_KEY = 'keyboard.v1';

let keyboard: Keyboard = 'keypad';
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** 앱을 켤 때 한 번 불러온다 */
export async function loadSettings() {
  try {
    const v = await AsyncStorage.getItem(KEYBOARD_KEY);
    if (v === 'modern' || v === 'keypad') {
      keyboard = v;
      emit();
    }
  } catch {
    // 못 읽으면 기본값(키패드)
  }
}

export function setKeyboard(next: Keyboard) {
  if (next === keyboard) return;
  keyboard = next;
  emit();
  AsyncStorage.setItem(KEYBOARD_KEY, next).catch(() => {});
}

export const getKeyboard = () => keyboard;

export function useKeyboard() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => keyboard,
  );
}
