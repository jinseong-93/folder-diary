// 일기장 달력: 한 달을 7칸 격자로. 일기를 쓴 날은 숫자 밑줄, 고른 날은 반전. 방향키로 날을 옮기고 OK로 그날 일기를 연다.
import { useEffect, useState } from 'react';
import { daysInMonth, monthCells } from '../data/dates';
import { dayKey, diaryOn, loadDiary, type DiaryEntry } from '../data/store';
import { warnFeedback } from '../feedback';
import { LCD_COLS, LCD_INK_INVERSE, LcdBox, LcdInverseLine, LcdSprite, lineTop, SoftKeys } from '../lcd/Lcd';
import { TINY_DIGIT } from '../lcd/diarySprites.generated';
import { useFocus, useKeys, useNav } from '../nav/Navigator';

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
// 격자: 7칸 × 최대 6주. 칸 13×7 도트(작은 숫자 5줄 + 밑줄 1 + 띄움 1). 첫 칸은 일요일
const CELL_W = 13;
const CELL_H = 7;
const GRID_X = Math.round((LCD_COLS - CELL_W * 7) / 2);
const GRID_Y = lineTop(1);

export default function Calendar() {
  const nav = useNav();
  const [list, setList] = useState<DiaryEntry[]>([]);
  // 고른 날 (기기 시간대의 날짜). 처음에는 오늘
  const [sel, setSel] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  });
  const [notice, setNotice] = useState<string | null>(null);

  useFocus(() => {
    loadDiary().then(setList);
  });

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 1200);
    return () => clearTimeout(id);
  }, [notice]);

  const move = (days: number) => setSel((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));

  useKeys(({ key, type }) => {
    if (type !== 'down') return false;
    const step = { left: -1, right: 1, up: -7, down: 7 }[key as string];
    if (step) {
      move(step);
      return true;
    }
    // * 지난달, # 다음달 (같은 날, 없으면 그 달 마지막 날)
    if (key === '*' || key === '#') {
      const d = key === '*' ? -1 : 1;
      setSel((s) => new Date(s.getFullYear(), s.getMonth() + d, Math.min(s.getDate(), daysInMonth(s.getFullYear(), s.getMonth() + d))));
      return true;
    }
    if (key === 'ok' || key === 'softLeft') {
      const day = dayKey(sel);
      const n = diaryOn(list, day).length;
      if (n === 0) {
        warnFeedback();
        setNotice('일기가 없는 날');
      } else if (n === 1) nav.push('diaryEntry', { id: diaryOn(list, day)[0].id });
      else nav.push('diaryList', { day });
      return true;
    }
    return false;
  });

  const y = sel.getFullYear();
  const m = sel.getMonth();
  const written = new Set(list.map((e) => dayKey(e.createdAt)));
  const right = notice ?? `${sel.getDate()}일(${WEEKDAY[sel.getDay()]})`;

  return (
    <>
      <LcdInverseLine line={0} text={`${y}.${String(m + 1).padStart(2, '0')}`} right={right} />
      {monthCells(y, m).map(({ day, col, row }) => {
        const digits = String(day);
        const w = digits.length * 4 - 1;
        // 칸 안 오른쪽 정렬, 칸 오른쪽 띄움 2
        const x = GRID_X + col * CELL_W + CELL_W - 2 - w;
        const top = GRID_Y + row * CELL_H;
        const isSel = day === sel.getDate();
        const has = written.has(dayKey(new Date(y, m, day)));
        return (
          <LcdBox key={day} x={x - 1} y={top - 1} w={w + 2} h={CELL_H} color={isSel ? undefined : 'transparent'}>
            {[...digits].map((ch, i) => (
              <LcdSprite key={i} sprite={TINY_DIGIT[ch]} x={1 + i * 4} y={1} inverse={isSel} />
            ))}
            {has ? <LcdBox x={1} y={6} w={w} h={1} color={isSel ? LCD_INK_INVERSE : undefined} /> : null}
          </LcdBox>
        );
      })}
      {/* 가운데: * 지난달 · # 다음달 */}
      <SoftKeys left="보기" center="*◀ ▶#" right="뒤로" />
    </>
  );
}
