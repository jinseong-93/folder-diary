// 보낸 문자 하나 보기: 보낸 날짜와 내용.
import { useEffect, useState } from 'react';
import { loadMessages, shortDate, type SentMessage } from '../data/messages';
import { BODY_LINES, LcdInverseLine, LcdText, lineTop, MARGIN_X, SoftKeys, TEXT_WIDTH } from '../lcd/Lcd';
import { useNav } from '../nav/Navigator';
import { wrapText } from '../text/measure';

export default function MessageView() {
  const { route } = useNav();
  const [msg, setMsg] = useState<SentMessage | null>(null);

  useEffect(() => {
    loadMessages().then((list) => setMsg(list.find((m) => m.id === route.params?.id) ?? null));
  }, [route.params?.id]);

  return (
    <>
      <LcdInverseLine line={0} text={msg ? shortDate(msg.sentAt) : '문자'} />
      {msg
        ? wrapText(msg.text, TEXT_WIDTH)
            .slice(0, BODY_LINES)
            .map((l, i) => (
              <LcdText key={i} x={MARGIN_X} y={lineTop(i + 1)}>
                {l}
              </LcdText>
            ))
        : null}
      <SoftKeys right="뒤로" />
    </>
  );
}
