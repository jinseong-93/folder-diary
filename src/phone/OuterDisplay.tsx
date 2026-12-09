// 닫힌 폰의 바깥 액정: 시각과 날짜, 안 읽은 문자가 있으면 봉투와 개수. 수신 램프 깜빡임도 여기서 정한다.
import { useEffect, useState } from 'react';
import { arrivedLetters, loadLetters, onLettersChanged } from '../data/store';
import { LcdSprite, LcdText } from '../lcd/Lcd';
import { ICON } from '../lcd/sprites.generated';
import { textWidth } from '../text/measure';

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
/** 램프가 켜지고 꺼지는 시간. 켜짐이 짧아야 당시 수신 램프처럼 "반짝" 보인다 */
const LAMP_ON_MS = 300;
const LAMP_CYCLE_MS = 1500;

/** 닫혀 있는 동안만 시각과 안 읽은 문자 수를 갱신한다 */
export function useOuterInfo(active: boolean) {
  const [now, setNow] = useState(() => new Date());
  const [unread, setUnread] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!active) return;
    const read = () =>
      loadLetters().then((all) => {
        const t = new Date();
        setNow(t);
        setUnread(arrivedLetters(all, t).filter((l) => !l.read).length);
      });
    read();
    // 시각을 갱신하고, 혹시 놓친 변경도 잡도록 5초마다 다시 읽는다
    const slow = setInterval(read, 5000);
    const fast = setInterval(() => setTick((n) => n + 1), 100);
    // 도착을 알리는 순간(수신음과 함께) 바로 램프가 켜지게
    const off = onLettersChanged(read);
    return () => {
      off();
      clearInterval(slow);
      clearInterval(fast);
    };
  }, [active]);

  const lampOn = unread > 0 && (tick * 100) % LAMP_CYCLE_MS < LAMP_ON_MS;
  return { now, unread, lampOn };
}

export function outerTime(d: Date) {
  const h = d.getHours();
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function OuterDisplay({ dots, now, unread }: { dots: { w: number; h: number }; now: Date; unread: number }) {
  const time = outerTime(now);
  const second = unread > 0 ? String(unread) : `${now.getMonth() + 1}.${now.getDate()} ${WEEKDAY[now.getDay()]}`;
  const icon = ICON.unread;
  const secondW = unread > 0 ? icon.w + 2 + textWidth(second) : textWidth(second);
  const x2 = Math.floor((dots.w - secondW) / 2);
  const y1 = Math.floor(dots.h / 2) - 10; // 두 줄(9+12도트)이 위아래 같은 여백으로
  const y2 = y1 + 12;
  return (
    <>
      <LcdText x={Math.floor((dots.w - textWidth(time)) / 2)} y={y1}>
        {time}
      </LcdText>
      {unread > 0 ? (
        <>
          <LcdSprite sprite={icon} x={x2} y={y2 + Math.floor((9 - icon.h) / 2)} />
          <LcdText x={x2 + icon.w + 2} y={y2}>
            {second}
          </LcdText>
        </>
      ) : (
        <LcdText x={x2} y={y2}>
          {second}
        </LcdText>
      )}
    </>
  );
}
