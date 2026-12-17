// 설정 값(키보드, 알림, 수신음, 액정 색, 본체 색, 글자 크기, 잠금). 기기에만 저장하고, 바뀌면 보고 있는 화면에 바로 알린다.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { LCD_BASE } from '../lcd/lcdThemes.generated';
import { BODY_BASE } from '../phone/phoneImages.generated';

/** keypad: 폰 키패드(천지인), modern: 요즘 키보드(아이폰 기본 키보드) */
export type Keyboard = 'keypad' | 'modern';

export type Settings = {
  keyboard: Keyboard;
  /** 도착 알림 (끄면 앱을 열 때만 도착을 알린다) */
  notify: boolean;
  /** 수신음 번호 (RINGTONES 순서) */
  ringtone: number;
  /** 액정 색 이름 (src/lcd/theme.ts) */
  lcd: string;
  /** 본체 색 이름 (src/phone/phoneImages.generated.ts) */
  body: string;
  /** 글자 크기 */
  textSize: 'normal' | 'large';
  /** 비밀번호 잠금 (비밀번호 자체는 src/lock/store.ts가 키체인에 둔다) */
  lock: boolean;
  /** 잠금을 Face ID로도 풀기 */
  faceId: boolean;
};

export const DEFAULT_SETTINGS: Settings = { keyboard: 'keypad', notify: true, ringtone: 0, lcd: LCD_BASE, body: BODY_BASE, textSize: 'normal', lock: false, faceId: false };
export const SETTINGS_KEY = 'settings.v1';
/** 처음 키보드 설정만 따로 저장하던 이름 (2026-12-08). 읽기만 한다 */
const LEGACY_KEYBOARD_KEY = 'keyboard.v1';

let settings: Settings = DEFAULT_SETTINGS;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** 앱을 켤 때 한 번 불러온다 */
export async function loadSettings() {
  try {
    const [raw, legacy] = await Promise.all([AsyncStorage.getItem(SETTINGS_KEY), AsyncStorage.getItem(LEGACY_KEYBOARD_KEY)]);
    const saved = raw ? (JSON.parse(raw) as Partial<Settings>) : {};
    if (!saved.keyboard && (legacy === 'modern' || legacy === 'keypad')) saved.keyboard = legacy;
    settings = { ...DEFAULT_SETTINGS, ...saved };
    emit();
  } catch {
    // 못 읽으면 기본값
  }
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  if (settings[key] === value) return;
  settings = { ...settings, [key]: value };
  emit();
  AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)).catch(() => {});
}

export const getSettings = () => settings;

export function useSettings() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => settings,
  );
}

export const useKeyboard = () => useSettings().keyboard;
export const setKeyboard = (k: Keyboard) => setSetting('keyboard', k);

/** 테스트용: 기본값으로 */
export function resetSettingsForTest() {
  settings = DEFAULT_SETTINGS;
}
