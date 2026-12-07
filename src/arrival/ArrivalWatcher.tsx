// 도착 지켜보기: 앱을 열 때, 앱이 다시 앞으로 올 때, 켜 둔 동안 몇 초마다 도착한 문자를 찾아 "새 메시지" 화면을 띄운다.
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { ensureWelcome, loadLetters, markAnnounced, unannounced, WELCOME_DELAY_MS } from '../data/store';
import { receiveFeedback } from '../feedback';
import { useNav } from '../nav/Navigator';
import { onArrivalNotice } from './notify';

const CHECK_EVERY_MS = 5000;
// 이 화면 위에는 끼어들지 않는다: 이미 알리는 중이거나, 전송 연출 중(끝나면 처음 화면으로 돌아가며 지워진다)
const DONT_INTERRUPT = new Set(['arrival', 'sending']);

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
      try {
        const fresh = unannounced(await loadLetters(), new Date());
        if (fresh.length === 0 || DONT_INTERRUPT.has(navRef.current.topName)) return;
        await markAnnounced(fresh.map((l) => l.id));
        receiveFeedback();
        navRef.current.push('arrival', { ids: fresh.map((l) => l.id) });
      } finally {
        busy = false;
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
