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
// 세로 배치 (액정 도트 66줄): 표시줄 1~7, 시계 13~27, 날짜 32, 인사말 44, 소프트키 57
// 큰 글자 격자(57줄): 시계 11, 날짜 28, 인사말 38, 소프트키 48. 인사말과 소프트키 사이가 비어 위로 쏠려 보이지 않게 고르게 띄운다(처음 화면 검토, 2026-12-09)
const BAR_Y = 1;
// 대기화면에서 할 일이 없는 키를 누르면 인사말 자리에 잠깐 안내 (반응이 없으면 고장처럼 보인다)
const HINT = '메뉴 키를 누르세요';
const HINT_MS = 1000;
// 76줄(보통, 2026-12-09 액정을 키운 뒤): 시계 16, 날짜 37, 인사말 51, 소프트키 67
const layoutY = () =>
  LCD_ROWS >= 76 ? { clock: 16, date: 37, greet: 51 } : LCD_ROWS >= 66 ? { clock: 13, date: 32, greet: 44 } : { clock: 11, date: 28, greet: 38 };
// 세그먼트 숫자에서 잉크가 시작하는 칸 ("1"은 오른쪽 두 칸뿐이라 맨 앞에 오면 오전/오후와 벌어져 보인다)
const inkLeft = (d: string) => Math.min(...CLOCK_DIGIT[d].runs.map(([x]) => x));

/** 시간대별 한 줄 인사말 */
export function greeting(h: number) {
  if (h >= 5 && h < 11) return '좋은 아침이에요';
  if (h >= 11 && h < 17) return '오늘 하루 어때요?';
  if (h >= 17 && h < 22) return '오늘 하루 어땠어요?';
  return '오늘도 수고했어요'; // 밤에 일기를 쓰러 온 사람에게 "잘 자요"는 맞지 않는다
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
  const [hint, setHint] = useState(0);

  useEffect(() => {
    if (!hint) return;
    const id = setTimeout(() => setHint(0), HINT_MS);
    return () => clearTimeout(id);
  }, [hint]);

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
    // 그 밖의 키는 할 일이 없다 (뒤로 갈 곳도 없다). 종료 키는 이미 처음 화면이라 조용히 둔다
    if (key !== 'end') setHint((n) => n + 1);
    return true;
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
  // 시의 첫 자리 앞 빈 칸은 폭에서 빼고, 그만큼 왼쪽에 그려 오전/오후에 붙인다
  const lead = inkLeft(hh[0]);
  const clockW = digitsW(hh.length) - lead + COLON_W + digitsW(2);
  const ampmW = textWidth(ampm) + 2;
  const { clock: CLOCK_Y, date: DATE_Y, greet: GREET_Y } = layoutY();
  const x0 = Math.round((LCD_COLS - ampmW - clockW) / 2) + ampmW - lead;
  const digit = (d: string, x: number) => <LcdSprite key={`${x}`} sprite={CLOCK_DIGIT[d]} x={x} y={CLOCK_Y} />;
  const hourX = (i: number) => x0 + i * (DIGIT_W + DIGIT_GAP);
  const colonX = x0 + digitsW(hh.length) + (COLON_W - 2) / 2;
  const minX = x0 + digitsW(hh.length) + COLON_W;

  const date = `${now.getMonth() + 1}월 ${now.getDate()}일 ${WEEKDAY[now.getDay()]}요일`;
  const showEnvelope = counts.unread > 0 && !hint;
  const line = hint ? HINT : counts.unread ? `새 메시지 ${counts.unread}건` : greeting(h);
  const lineX = Math.round((LCD_COLS - textWidth(line) - (showEnvelope ? 10 : 0)) / 2);

  return (
    <>
      {/* 상단 표시줄 */}
      <LcdSprite sprite={STATUS_ICON.antenna} x={MARGIN_X} y={BAR_Y} />
      {counts.unread ? <LcdSprite sprite={ICON.unread} x={MARGIN_X + 17} y={BAR_Y} /> : null}
      {counts.pending ? <LcdSprite sprite={STATUS_ICON.alarm} x={MARGIN_X + (counts.unread ? 27 : 17)} y={BAR_Y} /> : null}
      <LcdSprite sprite={STATUS_ICON[`battery${batteryBars(battery)}` as 'battery3']} x={LCD_COLS - MARGIN_X - STATUS_ICON.battery3.w} y={BAR_Y} />

      {/* 시계 */}
      <LcdText x={x0 + lead - ampmW} y={CLOCK_Y + 15 - 8}>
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
      {showEnvelope && colonOn ? <LcdSprite sprite={ICON.unread} x={lineX} y={GREET_Y + 1} /> : null}
      <LcdText x={lineX + (showEnvelope ? 10 : 0)} y={GREET_Y}>
        {line}
      </LcdText>
      <SoftKeys left="메뉴" right="문자함" />
    </>
  );
}
