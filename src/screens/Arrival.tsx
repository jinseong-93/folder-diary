// 미래 문자 도착: 하던 화면 위로 "새 메시지 N건"과 깜빡이는 편지봉투. 확인 = 바로 열기, 나중에 = 하던 화면으로.
import { useEffect, useState } from 'react';
import { LCD_COLS, LcdSprite, LcdText, lineTop, SoftKeys } from '../lcd/Lcd';
import { ENVELOPE } from '../lcd/sprites.generated';
import { useKeys, useNav } from '../nav/Navigator';
import { textWidth } from '../text/measure';

const BLINK_MS = 400;
const SCALE = 2;
// 닫힌 봉투는 위 7줄이 비어 있다. 보이는 부분이 제목 아래 가운데쯤 오게 올린다.
const ENV_Y = 2 - 7 * SCALE + 6;

export default function Arrival() {
  const ENV_X = Math.round((LCD_COLS - ENVELOPE.closed.w * SCALE) / 2);
  const nav = useNav();
  const ids = (nav.route.params?.ids as string[] | undefined) ?? [];
  const [on, setOn] = useState(true);

  useEffect(() => {
    const id = setInterval(() => setOn((v) => !v), BLINK_MS);
    return () => clearInterval(id);
  }, []);

  useKeys(({ key, type }) => {
    if (type !== 'down') return true;
    if (key === 'softLeft' || key === 'ok' || key === 'call') {
      if (ids.length === 1) nav.replace('letter', { id: ids[0] });
      else nav.replace('inbox');
      return true;
    }
    if (key === 'softRight') {
      nav.pop();
      return true;
    }
    return key !== 'end'; // 종료 키는 처음 화면으로. 그 밖의 키는 잘못 눌러도 넘어가지 않게 막는다
  });

  const title = `새 메시지 ${ids.length}건`;
  return (
    <>
      {on ? <LcdSprite sprite={ENVELOPE.closed} x={ENV_X} y={ENV_Y} scale={SCALE} /> : null}
      <LcdText x={Math.round((LCD_COLS - textWidth(title)) / 2)} y={lineTop(3)}>
        {title}
      </LcdText>
      <SoftKeys left="확인" right="나중에" />
    </>
  );
}
