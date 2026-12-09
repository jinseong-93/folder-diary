// 끝났다는 한 줄 알림("삭제되었습니다" 등): 가운데에 잠깐 보여 주고 이전 화면으로. 아무 키나 누르면 바로 넘어간다.
import { useEffect } from 'react';
import { BODY_LINES, LCD_COLS, LcdText, lineTop } from '../lcd/Lcd';
import { useKeys, useNav } from '../nav/Navigator';
import { textWidth } from '../text/measure';

const HOLD_MS = 800;

export default function Done() {
  const nav = useNav();
  const text = String(nav.route.params?.text ?? '');

  useEffect(() => {
    const id = setTimeout(nav.pop, HOLD_MS);
    return () => clearTimeout(id);
  }, [nav.pop]);

  useKeys(({ key, type }) => {
    if (type !== 'down' || key === 'end') return false;
    nav.pop();
    return true;
  });

  return (
    <LcdText x={Math.round((LCD_COLS - textWidth(text)) / 2)} y={lineTop(Math.ceil(BODY_LINES / 2))}>
      {text}
    </LcdText>
  );
}
