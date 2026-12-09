// 문자 쓰기의 도착일 고르기: 1주·1개월·100일·1년·직접 지정. 직접 지정은 숫자 키로 날짜를 덮어쓴다.
import { useEffect, useState } from 'react';
import { arrivalFor, dateDigits, parseArrival, tomorrow, type ArrivalChoice } from '../data/dates';
import { warnFeedback } from '../feedback';
import { LCD_COLS, LcdBox, LcdInverseLine, LcdText, LINE_H, lineTop, MARGIN_X, SoftKeys } from '../lcd/Lcd';
import NumberMenu from '../lcd/NumberMenu';
import { useKeys } from '../nav/Navigator';
import type { KeyId } from '../phone/layout';
import { charWidth, textWidth } from '../text/measure';

const CHOICES: { key: ArrivalChoice; label: string }[] = [
  { key: 'week', label: '1주 뒤' },
  { key: 'month', label: '1개월 뒤' },
  { key: 'days100', label: '100일 뒤' },
  { key: 'year', label: '1년 뒤' },
];

/** 지금부터 n분 뒤 (키를 누른 순간에만 부른다) */
function minutesFromNow(n: number) {
  return new Date(Date.now() + n * 60 * 1000);
}

const short = (d: Date) => `${String(d.getFullYear()).slice(2)}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;

/** 도착일 목록. 개발 중(Expo Go)에는 도착을 바로 시험할 "1분 뒤"가 붙는다. */
/** onKey: 목록보다 먼저 키를 받는다 (쓰던 글이 있을 때 종료 키 확인 등). true면 목록은 그 키를 무시 */
type KeyFirst = { onKey?: (key: KeyId) => boolean };

export function ArrivalMenu({ onPick, onCustom, onBack, onKey }: { onPick: (at: Date) => void; onCustom: () => void; onBack: () => void } & KeyFirst) {
  const [now] = useState(() => new Date());
  const items = CHOICES.map((c) => {
    const at = arrivalFor(c.key, now);
    return { label: `${c.label} ${short(at)}`, onSelect: () => onPick(arrivalFor(c.key, new Date())) };
  });
  items.push({ label: '날짜 직접 지정', onSelect: onCustom });
  if (__DEV__) items.push({ label: '1분 뒤(시험)', onSelect: () => onPick(minutesFromNow(1)) });
  return <NumberMenu title="언제 받을까요?" items={items} onBack={onBack} onKey={onKey} />;
}

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
const REASON = { invalid: '없는 날짜입니다', past: '내일부터 됩니다', far: '2099년까지 됩니다' } as const;
// YYYY.MM.DD에서 숫자 8개가 놓이는 글자 자리
const SLOTS = [0, 1, 2, 3, 5, 6, 8, 9];

/** 날짜 직접 지정: 숫자를 누르면 그 자리를 덮어쓰고 다음 자리로. ←→로 자리 이동, OK·확인으로 정한다. */
export function DateEntry({ onDone, onBack, onKey }: { onDone: (at: Date) => void; onBack: () => void } & KeyFirst) {
  // 키가 화면이 다시 그려지기 전에 연달아 들어와도 자리를 잃지 않게 숫자와 자리를 함께 바꾼다
  const [{ digits, pos }, setEntry] = useState(() => ({ digits: dateDigits(tomorrow(new Date())), pos: 0 }));
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 1500);
    return () => clearTimeout(id);
  }, [notice]);

  useKeys(({ key, type }) => {
    if (type !== 'down') return false;
    if (onKey?.(key)) return true;
    if (key >= '0' && key <= '9' && key.length === 1) {
      setEntry((e) => ({ digits: e.digits.slice(0, e.pos) + key + e.digits.slice(e.pos + 1), pos: Math.min(7, e.pos + 1) }));
      return true;
    }
    if (key === 'left' || key === 'right') {
      setEntry((e) => ({ ...e, pos: Math.max(0, Math.min(7, e.pos + (key === 'left' ? -1 : 1))) }));
      return true;
    }
    if (key === 'ok' || key === 'softLeft' || key === 'call') {
      const r = parseArrival(digits, new Date());
      if (r.ok) onDone(r.date);
      else {
        warnFeedback();
        setNotice(REASON[r.reason]);
      }
      return true;
    }
    if (key === 'softRight') {
      onBack();
      return true;
    }
    return false;
  });

  const shown = `${digits.slice(0, 4)}.${digits.slice(4, 6)}.${digits.slice(6)}`;
  const check = parseArrival(digits, new Date());
  const day = check.ok ? `(${WEEKDAY[check.date.getDay()]})` : '';
  const line = `${shown} ${day}`;
  const x0 = Math.round((LCD_COLS - textWidth(line)) / 2);
  const slot = SLOTS[pos];
  const before = textWidth(shown.slice(0, slot));
  const cw = charWidth(shown[slot]) ?? 5;
  const y = lineTop(2);

  return (
    <>
      <LcdInverseLine line={0} text="날짜 직접 지정" />
      <LcdText x={x0} y={y}>
        {line}
      </LcdText>
      {/* 지금 고칠 자리: 숫자를 반전 */}
      <LcdBox x={x0 + before} y={y} w={cw} h={LINE_H - 1}>
        <LcdText x={0} y={0} inverse>
          {shown[slot]}
        </LcdText>
      </LcdBox>
      <LcdText x={MARGIN_X} y={lineTop(3)}>
        {notice ?? '아침 9시에 도착'}
      </LcdText>
      <SoftKeys left="확인" right="뒤로" />
    </>
  );
}
