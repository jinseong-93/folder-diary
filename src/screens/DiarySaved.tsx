// 일기 저장 연출: 수첩에 줄이 한 줄씩 그어지고 "저장되었습니다". 그동안 일기를 저장한다. 전송보다 짧게.
import { useEffect, useRef, useState } from 'react';
import { addDiary, editDiary } from '../data/store';
import { sendDoneFeedback } from '../feedback';
import { LCD_COLS, LcdBox, LcdSprite, LcdText, lineTop } from '../lcd/Lcd';
import { NOTEBOOK } from '../lcd/diarySprites.generated';
import { useKeys, useNav } from '../nav/Navigator';
import { textWidth } from '../text/measure';

const TICK_MS = 100;
const SCALE = 2;
const LINES = 5; // 수첩 안에 그을 줄 수
const WRITE_UNTIL = TICK_MS * (LINES + 1);
const HOLD_AFTER_DONE = 900;
const SKIP_AFTER = 300;
const Y = 4;

export default function DiarySaved() {
  const X = Math.round((LCD_COLS - NOTEBOOK.w * SCALE) / 2);
  const nav = useNav();
  const text = String(nav.route.params?.text ?? '');
  const editId = nav.route.params?.id as string | undefined;
  const [t, setT] = useState(0);
  const [saved, setSaved] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    (editId ? editDiary(editId, text) : addDiary(text)).finally(() => setSaved(true));
    const start = Date.now();
    const id = setInterval(() => setT(Date.now() - start), TICK_MS);
    return () => clearInterval(id);
  }, [text, editId]);

  const done = saved && (t >= WRITE_UNTIL || skipped);
  // 고친 일기는 그 일기 화면으로, 새 일기는 목록으로
  const leave = () => (editId ? nav.pop() : nav.replace('diaryList'));

  useEffect(() => {
    if (!done || doneRef.current) return;
    doneRef.current = true;
    sendDoneFeedback();
    const id = setTimeout(leave, HOLD_AFTER_DONE);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  useKeys(({ type }) => {
    if (type !== 'down') return true;
    if (done) leave();
    else if (t >= SKIP_AFTER) setSkipped(true);
    return true;
  });

  const drawn = done ? LINES : Math.min(LINES, Math.floor(t / TICK_MS));
  const label = done ? '저장되었습니다' : '저장 중입니다';
  return (
    <>
      <LcdSprite sprite={NOTEBOOK} x={X} y={Y} scale={SCALE} />
      {Array.from({ length: drawn }, (_, i) => (
        // 줄은 수첩 안쪽 2칸 여백, 2도트 간격. 마지막 줄은 짧게(글을 다 쓴 자리)
        <LcdBox key={i} x={X + 2 * SCALE} y={Y + (4 + i * 2) * SCALE} w={(i === LINES - 1 ? 6 : 11) * SCALE} h={1} />
      ))}
      <LcdText x={Math.round((LCD_COLS - textWidth(label)) / 2)} y={lineTop(4)}>
        {label}
      </LcdText>
    </>
  );
}
