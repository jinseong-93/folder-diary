// 전송: 문자를 저장하고 "전송되었습니다"를 보여 준 뒤 처음 화면으로 돌아간다. (0-6에서 연출을 더한다)
import { useEffect, useState } from 'react';
import { saveMessage } from '../data/messages';
import { LcdText, lineTop, LCD_COLS } from '../lcd/Lcd';
import { useKeys, useNav } from '../nav/Navigator';
import { textWidth } from '../text/measure';

export default function Sending() {
  const nav = useNav();
  const [done, setDone] = useState(false);
  const text = String(nav.route.params?.text ?? '');

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    saveMessage(text).then(() => {
      setDone(true);
      timer = setTimeout(nav.home, 1500);
    });
    return () => clearTimeout(timer);
  }, [text, nav.home]);

  // 전송 중에는 키를 막는다. 끝나면 아무 키로나 바로 넘어간다.
  useKeys(({ type }) => {
    if (type === 'down' && done) nav.home();
    return true;
  });

  const label = done ? '전송되었습니다' : '전송 중입니다';
  return (
    <LcdText x={Math.round((LCD_COLS - textWidth(label)) / 2)} y={lineTop(3)}>
      {label}
    </LcdText>
  );
}
