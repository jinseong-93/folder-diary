// 도착 지켜보기: 앱을 열 때, 앱이 다시 앞으로 올 때, 켜 둔 동안 몇 초마다 도착한 문자를 찾아 "새 메시지" 화면을 띄운다.
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { ensureWelcome, loadLetters, markAnnounced, unannounced, WELCOME_DELAY_MS } from '../data/store';
import { receiveFeedback } from '../feedback';
import { useNav } from '../nav/Navigator';
import { DONT_INTERRUPT } from './interrupt';
import { onArrivalNotice } from './notify';

const CHECK_EVERY_MS = 5000;

// 앱을 켤 때 첫 도착 검사의 결과. 새 문자를 알렸으면(true) 폴더를 저절로 열지 않고 닫힌 채 울린다 (App.tsx)
let resolveFirstCheck: (announced: boolean) => void = () => {};
export const firstCheck = new Promise<boolean>((r) => (resolveFirstCheck = r));

// 새 문자를 알린 순간을 듣는다. 폴더가 닫혀 있으면 App이 열 때까지 다시 울린다
const announceListeners = new Set<() => void>();
export function onAnnounced(fn: () => void) {
  announceListeners.add(fn);
  return () => {
    announceListeners.delete(fn);
  };
}

export default function ArrivalWatcher() {
  const nav = useNav();
  const navRef = useRef(nav);
  useEffect(() => {
    navRef.current = nav;
  });

  useEffect(() => {
    let busy = false;
    const check = async () => {
      if (busy || DONT_INTERRUPT.has(navRef.current.topName)) return;
      busy = true;
      let announced = false;
      try {
        const fresh = unannounced(await loadLetters(), new Date());
        if (fresh.length === 0 || DONT_INTERRUPT.has(navRef.current.topName)) return;
        await markAnnounced(fresh.map((l) => l.id));
        receiveFeedback();
        navRef.current.push('arrival', { ids: fresh.map((l) => l.id) });
        announced = true;
        announceListeners.forEach((l) => l());
      } finally {
        busy = false;
        // 두 번째부터는 이미 정해진 약속이라 아무 일도 없다
        resolveFirstCheck(announced);
      }
    };
    // 처음 실행이면 개통 안내 문자를 넣고, 도착 시각에 맞춰 한 번 더 본다
    let welcomeTimer: ReturnType<typeof setTimeout> | undefined;
    ensureWelcome()
      .then((added) => {
        if (added) welcomeTimer = setTimeout(check, WELCOME_DELAY_MS + 100);
      })
      .catch(() => {})
      .finally(check);
    const id = setInterval(check, CHECK_EVERY_MS);
    const app = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    const off = onArrivalNotice(check);
    return () => {
      clearInterval(id);
      clearTimeout(welcomeTimer);
      app.remove();
      off();
    };
  }, []);

  return null;
}
