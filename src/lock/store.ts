// 비밀번호 보관(아이폰 키체인, 웹 시험은 AsyncStorage), 지금 잠겨 있는지, Face ID로 풀기.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { getSettings, setSetting, useSettings } from '../data/settings';

const PIN_KEY = 'lock.pin';
// 웹에는 키체인이 없다. 웹은 화면 검사용이라 그냥 저장한다
const web = Platform.OS === 'web';

/** 저장된 비밀번호. 없으면 null. 읽지 못하면 실패한다(없는 것으로 보면 잠금이 풀려 버린다) */
export async function readPin(): Promise<string | null> {
  return web ? AsyncStorage.getItem(PIN_KEY) : SecureStore.getItemAsync(PIN_KEY);
}

/** 비밀번호를 정하고 잠금을 켠다. 지금은 풀린 상태로 둔다 */
export async function enableLock(pin: string) {
  if (web) await AsyncStorage.setItem(PIN_KEY, pin);
  else await SecureStore.setItemAsync(PIN_KEY, pin);
  unlock();
  setSetting('lock', true);
}

export async function disableLock() {
  setSetting('lock', false);
  setSetting('faceId', false);
  try {
    if (web) await AsyncStorage.removeItem(PIN_KEY);
    else await SecureStore.deleteItemAsync(PIN_KEY);
  } catch {
    // 지우지 못해도 잠금은 꺼져 있다
  }
}

// 이번 실행에서 잠겨 있는지. 켤 때는 잠긴 채로 시작하고, 실제로 잠글지는 설정(lock)이 정한다
let locked = true;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export function lockNow() {
  if (!locked) {
    locked = true;
    emit();
  }
}
export function unlock() {
  if (locked) {
    locked = false;
    emit();
  }
}

/** 잠금 화면을 보여야 하는지 */
export function useLocked() {
  const s = useSettings();
  const l = useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => locked,
  );
  return s.lock && l;
}
export const isLocked = () => getSettings().lock && locked;

/** 이 기기에서 Face ID(또는 지문)를 쓸 수 있는지 */
export async function canUseBiometric() {
  if (web) return false;
  try {
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  } catch {
    return false;
  }
}

/** Face ID로 잠금 풀기를 시도한다. 취소하면 false (키패드로 비밀번호를 넣으면 된다) */
export async function tryBiometric(): Promise<boolean> {
  if (!(await canUseBiometric())) return false;
  try {
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: '잠금 풀기', cancelLabel: '비밀번호 입력', disableDeviceFallback: true });
    return r.success;
  } catch {
    return false;
  }
}

/** 테스트용 */
export const resetLockForTest = () => {
  locked = true;
};
