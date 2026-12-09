// 액정이 지금 사람 눈에 보이는지(폴더가 열려 있고 잠겨 있지 않음). 닫힌 동안에도 화면은 살아 있으므로, 보일 때 시작해야 하는 연출이 쓴다.
import { useSyncExternalStore } from 'react';

let visible = false;
const listeners = new Set<() => void>();

export function setLcdVisible(v: boolean) {
  if (v === visible) return;
  visible = v;
  listeners.forEach((l) => l());
}

export function useLcdVisible() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => visible,
    () => visible,
  );
}
