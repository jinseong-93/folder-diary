// 대기화면: 상단 표시줄(안테나, 새 문자 봉투, 도착 예정 알람, 배터리), 큰 시계, 날짜, 인사말. 메뉴·문자함으로 가는 첫 화면.
import { useBattery } from '../battery';
import { useEffect, useState } from 'react';
import { arrivedLetters, loadLetters, pendingLetters } from '../data/store';
import { LCD_COLS, LCD_ROWS, LcdBox, LcdSprite, LcdText, MARGIN_X, SoftKeys } from '../lcd/Lcd';
import { CLOCK_DIGIT, STATUS_ICON } from '../lcd/idleSprites.generated';
import { ICON } from '../lcd/sprites.generated';
import { useFocus, useKeys, useNav } from '../nav/Navigator';
import { textWidth } from '../text/measure';

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
const DIGIT_W = CLOCK_DIGIT['0'].w;
const DIGIT_GAP = 2;
const COLON_W = 6;
// 세로 배치 (액정 도트 66줄): 표시줄 1~7, 시계 12~26, 날짜 31, 인사말 42, 소프트키 57
// 큰 글자 격자(57줄)에서는 사이를 좁힌다: 시계 10, 날짜 27, 인사말 37, 소프트키 48
const BAR_Y = 1;
const layoutY = () => (LCD_ROWS >= 66 ? { clock: 12, date: 31, greet: 42 } : { clock: 10, date: 27, greet: 37 });

/** 시간대별 한 줄 인사말 */
export function greeting(h: number) {
  if (h >= 5 && h < 11) return '좋은 아침이에요';
  if (h >= 11 && h < 17) return '오늘 하루 어때요?';
  if (h >= 17 && h < 22) return '오늘 하루 어땠어요?';
  return '늦었어요, 잘 자요';
}

/** 배터리 0~1 → 막대 0~3. 모르면(-1) 가득으로 보인다 */
export function batteryBars(level: number) {
  if (level < 0) return 3;
  if (level > 0.66) return 3;
  if (level > 0.33) return 2;
  if (level > 0.1) return 1;
  return 0;
}

export default function Idle() {
  const nav = useNav();
  const battery = useBattery();
  const [{ now, tick }, setClock] = useState(() => ({ now: new Date(), tick: 0 }));
  const [counts, setCounts] = useState({ unread: 0, pending: 0 });

  // 시계와 콜론 깜빡임을 위해 0.5초마다 다시 그린다. 다른 화면 아래 숨어 있을 때는 멈춘다(글자 입력 반응을 늦추지 않게).
  useEffect(() => {
    if (!nav.focused) return;
    const id = setInterval(() => setClock((c) => ({ now: new Date(), tick: c.tick + 1 })), 500);
    return () => clearInterval(id);
  }, [nav.focused]);

  const reload = () =>
    loadLetters().then((all) => {
      const t = new Date();
      setCounts({ unread: arrivedLetters(all, t).filter((l) => !l.read).length, pending: pendingLetters(all, t).length });
    });
  useFocus(reload);
  // 켜 둔 채 문자가 도착하거나 날이 바뀌어도 표시줄이 맞게, 분이 바뀔 때마다 다시 읽는다
  const minute = now.getMinutes();
  useEffect(() => {
    if (nav.focused) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minute]);

  useKeys(({ key, type }) => {
    if (type === 'long' && key === 'call') {
      // 지름길: 통화 키를 길게 누르면 바로 문자 쓰기
      nav.push('compose');
      return true;
    }
    if (type !== 'down') return false;
    if (key === 'softLeft' || key === 'ok') {
      nav.push('menu');
      return true;
    }
    if (key === 'softRight') {
      nav.push('inbox');
      return true;
    }
    return true; // 대기화면에서 다른 키는 아무 일도 하지 않는다 (뒤로 갈 곳도 없다)
  });

  const h = now.getHours();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const ampm = h < 12 ? '오전' : '오후';
  const hh = String(h12);
  const mm = String(now.getMinutes()).padStart(2, '0');
  // 다시 그릴 때마다 켜고 끈다 (0.5초 켜짐, 0.5초 꺼짐)
  const colonOn = tick % 2 === 0;

  // 오전/오후 + 시계를 한 덩어리로 가운데에 놓는다
  const digitsW = (n: number) => n * DIGIT_W + (n - 1) * DIGIT_GAP;
  const clockW = digitsW(hh.length) + COLON_W + digitsW(2);
  const ampmW = textWidth(ampm) + 2;
  const { clock: CLOCK_Y, date: DATE_Y, greet: GREET_Y } = layoutY();
  const x0 = Math.round((LCD_COLS - ampmW - clockW) / 2) + ampmW;
  const digit = (d: string, x: number) => <LcdSprite key={`${x}`} sprite={CLOCK_DIGIT[d]} x={x} y={CLOCK_Y} />;
  const hourX = (i: number) => x0 + i * (DIGIT_W + DIGIT_GAP);
  const colonX = x0 + digitsW(hh.length) + (COLON_W - 2) / 2;
  const minX = x0 + digitsW(hh.length) + COLON_W;

  const date = `${now.getMonth() + 1}월 ${now.getDate()}일 ${WEEKDAY[now.getDay()]}요일`;
  const line = counts.unread ? `새 메시지 ${counts.unread}건` : greeting(h);
  const lineX = Math.round((LCD_COLS - textWidth(line) - (counts.unread ? 10 : 0)) / 2);

  return (
    <>
      {/* 상단 표시줄 */}
      <LcdSprite sprite={STATUS_ICON.antenna} x={MARGIN_X} y={BAR_Y} />
      {counts.unread ? <LcdSprite sprite={ICON.unread} x={MARGIN_X + 17} y={BAR_Y} /> : null}
      {counts.pending ? <LcdSprite sprite={STATUS_ICON.alarm} x={MARGIN_X + (counts.unread ? 27 : 17)} y={BAR_Y} /> : null}
      <LcdSprite sprite={STATUS_ICON[`battery${batteryBars(battery)}` as 'battery3']} x={LCD_COLS - MARGIN_X - STATUS_ICON.battery3.w} y={BAR_Y} />

      {/* 시계 */}
      <LcdText x={x0 - ampmW} y={CLOCK_Y + 15 - 8}>
        {ampm}
      </LcdText>
      {[...hh].map((d, i) => digit(d, hourX(i)))}
      {colonOn ? (
        <>
          <LcdBox x={colonX} y={CLOCK_Y + 3} w={2} h={2} />
          <LcdBox x={colonX} y={CLOCK_Y + 10} w={2} h={2} />
        </>
      ) : null}
      {[...mm].map((d, i) => digit(d, minX + i * (DIGIT_W + DIGIT_GAP)))}

      <LcdText x={Math.round((LCD_COLS - textWidth(date)) / 2)} y={DATE_Y}>
        {date}
      </LcdText>
      {/* 새 메시지 줄의 봉투는 시계 콜론과 같은 박자로 깜빡여 "나중에"로 미룬 문자를 알린다 (위 상태 줄 아이콘은 그대로) */}
      {counts.unread && colonOn ? <LcdSprite sprite={ICON.unread} x={lineX} y={GREET_Y + 1} /> : null}
      <LcdText x={lineX + (counts.unread ? 10 : 0)} y={GREET_Y}>
        {line}
      </LcdText>
      <SoftKeys left="메뉴" right="문자함" />
    </>
  );
}
