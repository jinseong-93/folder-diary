// 일기장 달력: 한 달을 7칸 격자로. 일기를 쓴 날은 반전, 고른 날은 깜빡임. 방향키로 날을 옮기고 OK로 그날 일기를 연다.
import { useEffect, useState } from 'react';
import { daysInMonth, monthCells } from '../data/dates';
import { dayKey, diaryOn, loadDiary, type DiaryEntry } from '../data/store';
import { warnFeedback } from '../feedback';
import { LCD_COLS, LCD_ROWS, LcdBox, LcdInverseLine, LcdSprite, LINE_H, lineTop, SoftKeys } from '../lcd/Lcd';
import { TINY_DIGIT } from '../lcd/diarySprites.generated';
import { useFocus, useKeys, useNav } from '../nav/Navigator';

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
// 격자: 7칸 × 5~6주. 칸 폭 13도트(큰 글자 격자에서는 12), 날짜 상자 9×7(작은 숫자 3×5 + 둘레 1). 첫 칸은 일요일.
// 5주인 달은 줄 사이를 1도트 띄우고(8), 6주인 달은 소프트키 줄과 겹치지 않게 붙인다(7).
// 큰 글자 격자의 6주인 달은 그래도 모자라서 한 칸 위에서 시작하고 상자 아래 둘레를 뺀다(6).
const BOX_W = 9;
const BOX_H = 7;

function gridOf(weeks: number) {
  const cellW = Math.min(13, Math.floor(LCD_COLS / 7));
  const softTop = LCD_ROWS - LINE_H + 1;
  let y = lineTop(1);
  let cellH = Math.min(8, Math.floor((softTop - y) / weeks));
  if (cellH < 6) {
    y -= 1;
    cellH = Math.floor((softTop - y) / weeks);
  }
  return { x: Math.round((LCD_COLS - cellW * 7) / 2), y, cellW, cellH, boxH: Math.min(BOX_H, cellH) };
}
const BLINK_MS = 400;

export default function Calendar() {
  const nav = useNav();
  const [list, setList] = useState<DiaryEntry[]>([]);
  // 고른 날 (기기 시간대의 날짜). 처음에는 오늘
  const [sel, setSel] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [blink, setBlink] = useState(true);

  // 고른 날 깜빡임. 날을 옮기면(키 처리에서 켜 둠) 켜진 채로 다시 시작
  useEffect(() => {
    const id = setInterval(() => setBlink((b) => !b), BLINK_MS);
    return () => clearInterval(id);
  }, [sel]);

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
    setBlink(true);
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
  const cells = monthCells(y, m);
  const grid = gridOf(Math.max(...cells.map((c) => c.row)) + 1);

  return (
    <>
      <LcdInverseLine line={0} text={`${y}.${String(m + 1).padStart(2, '0')}`} right={right} />
      {cells.map(({ day, col, row }) => {
        const digits = String(day);
        const w = digits.length * 4 - 1;
        // 상자는 칸 오른쪽에 붙이고, 숫자는 상자 안 오른쪽 정렬
        const bx = grid.x + col * grid.cellW + grid.cellW - 2 - BOX_W;
        const top = grid.y + row * grid.cellH;
        const has = written.has(dayKey(new Date(y, m, day)));
        // 고른 날은 깜빡일 때마다 반전이 뒤집힌다 (일기 있는 날이면 반전 ↔ 보통)
        const inverse = day === sel.getDate() && blink ? !has : has;
        return (
          <LcdBox key={day} x={bx} y={top} w={BOX_W} h={grid.boxH} color={inverse ? undefined : 'transparent'}>
            {[...digits].map((ch, i) => (
              <LcdSprite key={i} sprite={TINY_DIGIT[ch]} x={BOX_W - 1 - w + i * 4} y={1} inverse={inverse} />
            ))}
          </LcdBox>
        );
      })}
      {/* 가운데: * 지난달 · # 다음달 */}
      <SoftKeys left="보기" center="*◀ ▶#" right="뒤로" />
    </>
  );
}
