// 전송 연출: 덮개가 닫히고 → 편지봉투가 점 단위로 날아가고 → "전송되었습니다". 그동안 문자를 저장하고 도착 알림을 예약한다.
import { useEffect, useRef, useState } from 'react';
import { scheduleArrival } from '../arrival/notify';
import { fullDate } from '../data/dates';
import { addLetter } from '../data/store';
import { sendDoneFeedback } from '../feedback';
import { LCD_COLS, LCD_ROWS, LcdBox, LcdSprite, LcdText, LINE_H, lineTop, LINE_COUNT } from '../lcd/Lcd';
import { ENVELOPE } from '../lcd/sprites.generated';
import { useKeys, useNav } from '../nav/Navigator';
import { textWidth } from '../text/measure';

const TICK_MS = 80; // 약 12장/초: 당시 액정처럼 뚝뚝 끊기게
const OPEN_UNTIL = 480;
const CLOSE_UNTIL = 720;
const FLY_UNTIL = 1680;
const HOLD_AFTER_DONE = 1200;
const SKIP_AFTER = 500;

const FLY_STEPS = Math.floor((FLY_UNTIL - CLOSE_UNTIL) / TICK_MS);
const centered = (s: string) => Math.round((LCD_COLS - textWidth(s)) / 2);

export default function Sending() {
  // 봉투는 액정 가운데쯤, 진행 막대는 아래쪽에. 액정 크기(글자 크기 설정)에 맞춰 정한다.
  const START_X = Math.round((LCD_COLS - ENVELOPE.closed.w) / 2);
  const START_Y = Math.round(LCD_ROWS / 2 - ENVELOPE.closed.h / 2) - 4;
  const BAR = { x: 8, y: LCD_ROWS - 16, w: LCD_COLS - 16, h: 5 };
  // 날아가는 동안 액정 오른쪽 밖까지 나가도록 한 틱에 움직일 칸 수
  const FLY_DX = Math.ceil((LCD_COLS - START_X + 2) / FLY_STEPS);
  const nav = useNav();
  const text = String(nav.route.params?.text ?? '');
  const arriveAt = String(nav.route.params?.arriveAt ?? '');
  const [t, setT] = useState(0);
  const [saved, setSaved] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    addLetter(text, new Date(arriveAt))
      .then(scheduleArrival)
      .finally(() => setSaved(true));
    const start = Date.now();
    const id = setInterval(() => setT(Date.now() - start), TICK_MS);
    return () => clearInterval(id);
  }, [text, arriveAt]);

  const done = saved && (t >= FLY_UNTIL || skipped);

  useEffect(() => {
    if (!done || doneRef.current) return;
    doneRef.current = true;
    sendDoneFeedback();
    const id = setTimeout(nav.home, HOLD_AFTER_DONE);
    return () => clearTimeout(id);
  }, [done, nav.home]);

  // 처음 0.5초는 키를 막는다(전송 키를 두 번 눌러 연출이 바로 끝나지 않게).
  // 그 뒤에는 아무 키로나 연출을 건너뛰고, 끝난 뒤에는 처음 화면으로. 키가 안 먹는 시간이 길면 멈춘 것처럼 느껴진다.
  useKeys(({ type }) => {
    if (type !== 'down') return true;
    if (done) nav.home();
    else if (t >= SKIP_AFTER) setSkipped(true);
    return true;
  });

  if (done) {
    const when = `${fullDate(arriveAt)} 도착`;
    const y = lineTop(Math.floor((LINE_COUNT - 1) / 2));
    return (
      <>
        <LcdText x={centered('전송되었습니다')} y={y}>
          전송되었습니다
        </LcdText>
        <LcdText x={centered(when)} y={y + LINE_H}>
          {when}
        </LcdText>
      </>
    );
  }

  let envelope = null;
  if (t < OPEN_UNTIL) envelope = <LcdSprite sprite={ENVELOPE.open} x={START_X} y={START_Y} />;
  else if (t < CLOSE_UNTIL) envelope = <LcdSprite sprite={ENVELOPE.closed} x={START_X} y={START_Y} />;
  else if (t < FLY_UNTIL) {
    // 오른쪽 위로 한 틱에 FLY_DX칸·1칸씩. 점 단위로만 움직인다. 제목 글자와 겹치지 않게 완만하게.
    const step = Math.floor((t - CLOSE_UNTIL) / TICK_MS);
    const x = START_X + step * FLY_DX;
    const y = START_Y - step;
    envelope = (
      <>
        <LcdSprite sprite={ENVELOPE.closed} x={x} y={y} />
        {/* 속도선: 봉투 왼쪽 뒤에 짧은 가로줄 셋 */}
        <LcdBox x={x - 7} y={y + 9} w={4} h={1} />
        <LcdBox x={x - 9} y={y + 11} w={5} h={1} />
        <LcdBox x={x - 6} y={y + 13} w={3} h={1} />
      </>
    );
  }

  const progress = Math.min(1, t / FLY_UNTIL);
  return (
    <>
      <LcdText x={centered('전송 중입니다')} y={lineTop(0)}>
        전송 중입니다
      </LcdText>
      {envelope}
      {/* 진행 막대: 테두리 + 채움 */}
      <LcdBox x={BAR.x} y={BAR.y} w={BAR.w} h={1} />
      <LcdBox x={BAR.x} y={BAR.y + BAR.h - 1} w={BAR.w} h={1} />
      <LcdBox x={BAR.x} y={BAR.y} w={1} h={BAR.h} />
      <LcdBox x={BAR.x + BAR.w - 1} y={BAR.y} w={1} h={BAR.h} />
      <LcdBox x={BAR.x + 2} y={BAR.y + 2} w={Math.floor((BAR.w - 4) * progress)} h={1} />
    </>
  );
}
