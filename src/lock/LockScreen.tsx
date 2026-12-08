// 잠금 화면: 비밀번호 4자리를 키패드로 넣거나 Face ID로 연다. 잠긴 동안 앱이 키를 모두 여기로 보낸다.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { warnFeedback } from '../feedback';
import type { KeyEvent } from '../nav/Navigator';
import { EMPTY_ENTRY, eraseDigit, MAX_FAILS, unlockDigit, waitLeftSec } from './pin';
import PinView from './PinView';
import { readPin, tryBiometric, unlock } from './store';

const nowMs = () => Date.now();

export default function LockScreen({ keysRef, faceId }: { keysRef: RefObject<((e: KeyEvent) => void) | null>; faceId: boolean }) {
  const [entry, setEntry] = useState(EMPTY_ENTRY);
  const [message, setMessage] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const pin = useRef<string | null>(null);

  useEffect(() => {
    readPin().then(
      (p) => {
        pin.current = p;
        // 저장된 비밀번호가 없으면 잠글 수 없다
        if (p === null) unlock();
      },
      // 읽지 못하면 잠긴 채로 둔다 (Face ID나 다음에 열 때 다시)
      () => {},
    );
  }, []);

  // 폴더를 열면 Face ID를 한 번 띄운다. 취소하면 키패드로 넣으면 된다
  useEffect(() => {
    if (!faceId) return;
    tryBiometric().then((ok) => ok && unlock());
  }, [faceId]);

  // 너무 많이 틀려 기다리는 동안 남은 초를 1초마다 고친다
  const waiting = entry.waitUntil > 0;
  useEffect(() => {
    if (!waiting) return;
    const id = setInterval(() => {
      const t = nowMs();
      setNow(t);
      if (t >= entry.waitUntil) {
        setMessage(null);
        setEntry((e) => ({ ...e, waitUntil: 0 }));
      }
    }, 250);
    return () => clearInterval(id);
  }, [waiting, entry.waitUntil]);

  useEffect(() => {
    keysRef.current = ({ key, type }) => {
      if (type !== 'down') return;
      if (/^[0-9]$/.test(key)) {
        if (!pin.current) return;
        const t = nowMs();
        const r = unlockDigit(entry, key, pin.current, t);
        setEntry(r.entry);
        setNow(t);
        if (r.result === 'ok') unlock();
        else if (r.result === 'wrong') {
          warnFeedback();
          setMessage(`틀렸어요 ${r.entry.fails}/${MAX_FAILS}`);
        } else if (r.result === 'locked' || r.result === 'wait') {
          warnFeedback();
          setMessage('');
        } else setMessage(null);
      } else if (key === 'softRight') setEntry(eraseDigit(entry));
      else if (key === 'softLeft' && faceId) tryBiometric().then((ok) => ok && unlock());
      else warnFeedback();
    };
  });

  const msg = waiting ? `${waitLeftSec(entry, now)}초 뒤에 다시` : (message ?? '비밀번호 4자리');
  return <PinView title="잠금" message={msg} count={entry.digits.length} left={faceId ? 'Face ID' : undefined} right="지우기" />;
}
