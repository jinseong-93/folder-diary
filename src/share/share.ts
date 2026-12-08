// 공유 요청: 화면이 공유할 글을 넘기면 ShareHost가 액정 모양 이미지로 만들어 아이폰 공유 창을 띄운다.
import { useSyncExternalStore } from 'react';

export type ShareCardData = { title: string; right?: string; text: string };

let pending: ShareCardData | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function shareCard(card: ShareCardData) {
  pending = card;
  emit();
}

export function clearShare() {
  pending = null;
  emit();
}

export function usePendingShare() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => pending,
  );
}
