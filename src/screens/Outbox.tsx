// 보낸문자함: 저장된 문자를 최신순 번호 목록으로 보여 주고, 고르면 내용을 연다.
import { useEffect, useState } from 'react';
import { loadMessages, shortDate, type SentMessage } from '../data/messages';
import { LcdInverseLine, LcdText, lineTop, MARGIN_X, SoftKeys, TEXT_WIDTH } from '../lcd/Lcd';
import NumberMenu from '../lcd/NumberMenu';
import { useNav } from '../nav/Navigator';
import { charWidth, wrapText } from '../text/measure';

/** 폭에 맞게 자르고 넘치면 ‥ 를 붙인다 */
function clip(text: string, width: number) {
  if (wrapText(text, width).length === 1) return text;
  let out = '';
  let w = 0;
  const dots = charWidth('‥') ?? 8;
  for (const ch of text) {
    const cw = charWidth(ch) ?? 8;
    if (w + cw + dots > width) break;
    out += ch;
    w += cw;
  }
  return out + '‥';
}

export default function Outbox() {
  const nav = useNav();
  const [list, setList] = useState<SentMessage[] | null>(null);

  useEffect(() => {
    loadMessages().then(setList);
  }, []);

  if (list === null) return <LcdInverseLine line={0} text="보낸문자함" />;
  if (list.length === 0) {
    return (
      <>
        <LcdInverseLine line={0} text="보낸문자함" right="0통" />
        <LcdText x={MARGIN_X} y={lineTop(2)}>
          보낸 문자가 없습니다
        </LcdText>
        <SoftKeys right="뒤로" />
      </>
    );
  }
  return (
    <NumberMenu
      title={`보낸문자함 ${list.length}통`}
      items={list.map((m, i) => ({
        // "1." 번호 폭을 빼고 날짜(월/일) 뒤에 내용 앞부분
        label: clip(`${shortDate(m.sentAt).slice(0, 5)} ${m.text}`, TEXT_WIDTH - (String(i + 1).length * 5 + 2)),
        onSelect: () => nav.push('message', { id: m.id }),
      }))}
    />
  );
}
