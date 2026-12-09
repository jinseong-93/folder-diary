// 비밀번호 정하기(두 번 입력)와 끄기(지금 비밀번호 확인). 설정에서 연다.
import { useEffect, useRef, useState } from 'react';
import { warnFeedback } from '../feedback';
import { EMPTY_ENTRY, EMPTY_SETUP, eraseDigit, setupDigit, unlockDigit, waitLeftSec } from '../lock/pin';
import PinView from '../lock/PinView';
import { disableLock, enableLock, readPin } from '../lock/store';
import { useKeys, useNav } from '../nav/Navigator';

const nowMs = () => Date.now();

export default function PinSetup() {
  const nav = useNav();
  const off = nav.route.params?.mode === 'off';
  const [setup, setSetup] = useState(EMPTY_SETUP);
  const [entry, setEntry] = useState(EMPTY_ENTRY);
  const [message, setMessage] = useState<string | null>(null);
  // undefined: 아직 읽는 중, null: 저장된 비밀번호 없음
  const pin = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (off) readPin().then((p) => (pin.current = p), () => {});
  }, [off]);

  const digits = off ? entry.digits : setup.digits;

  useKeys(({ key, type }) => {
    if (type !== 'down') return true;
    if (/^[0-9]$/.test(key)) {
      if (off) {
        const p = pin.current;
        // 읽기 전에 누른 숫자는 무시한다 (없는 것으로 보고 꺼 버리면 안 된다)
        if (p === undefined) return true;
        if (p === null) {
          // 저장된 비밀번호가 없으면 그냥 끈다
          disableLock();
          nav.replace('done', { text: '잠금을 껐습니다' });
          return true;
        }
        const t = nowMs();
        const r = unlockDigit(entry, key, p, t);
        setEntry(r.entry);
        if (r.result === 'ok') {
          disableLock();
          nav.replace('done', { text: '잠금을 껐습니다' });
        } else if (r.result === 'wrong') {
          warnFeedback();
          setMessage('틀렸어요');
        } else if (r.result === 'locked' || r.result === 'wait') {
          warnFeedback();
          setMessage(`${waitLeftSec(r.entry, t)}초 뒤에 다시`);
        }
        return true;
      }
      const r = setupDigit(setup, key);
      setSetup(r.state);
      if (r.result === 'next') setMessage(null);
      else if (r.result === 'mismatch') {
        warnFeedback();
        setMessage('달라요. 처음부터');
      } else if (r.result === 'done' && r.pin) {
        enableLock(r.pin).then(() => nav.replace('done', { text: '잠금을 켰습니다' }));
      }
      return true;
    }
    if (key === 'softRight') {
      // 지울 숫자가 없으면 뒤로
      if (!digits) return false;
      if (off) setEntry(eraseDigit(entry));
      else setSetup(eraseDigit(setup));
      return true;
    }
    return false;
  });

  const prompt = off ? '지금 비밀번호' : setup.step === 'new' ? '새 비밀번호 4자리' : '한 번 더 입력';
  return <PinView title={off ? '비밀번호 끄기' : '비밀번호 설정'} message={message ?? prompt} count={digits.length} right={digits ? '지우기' : '뒤로'} />;
}
