// 받은문자함: 도착한 미래 문자를 최근 도착순으로. 안 읽은 문자는 닫힌 봉투, 읽은 문자는 편지를 꺼낸 봉투.
import { useState } from 'react';
import { fullDate } from '../data/dates';
import { arrivedLetters, loadLetters, type Letter } from '../data/store';
import { LcdInverseLine, LcdText, lineTop, MARGIN_X, SoftKeys, TEXT_WIDTH } from '../lcd/Lcd';
import NumberMenu, { ICON_GAP, numberWidth } from '../lcd/NumberMenu';
import { ICON } from '../lcd/sprites.generated';
import { useFocus, useNav } from '../nav/Navigator';
import { clipText } from '../text/measure';

export default function Inbox() {
  const nav = useNav();
  const [list, setList] = useState<Letter[] | null>(null);

  // 문자를 열었다 돌아오면(읽음, 삭제) 다시 읽는다
  useFocus(() => {
    loadLetters().then((all) => setList(arrivedLetters(all, new Date())));
  });

  if (list === null) return <LcdInverseLine line={0} text="받은문자함" />;
  if (list.length === 0) {
    return (
      <>
        <LcdInverseLine line={0} text="받은문자함" right="0통" />
        <LcdText x={MARGIN_X} y={lineTop(1)}>
          받은 문자가 없습니다
        </LcdText>
        <LcdText x={MARGIN_X} y={lineTop(2)}>
          보낸 문자는 정한
        </LcdText>
        <LcdText x={MARGIN_X} y={lineTop(3)}>
          날 아침에 옵니다
        </LcdText>
        <SoftKeys right="뒤로" />
      </>
    );
  }
  const unread = list.filter((l) => !l.read).length;
  return (
    <NumberMenu
      title="받은문자함"
      right={unread ? `새 ${unread}` : `${list.length}통`}
      items={list.map((l, i) => ({
        icon: l.read ? ICON.read : ICON.unread,
        // 보낸 날(월.일, 개통 안내는 '안내') 뒤에 내용 앞부분
        label: clipText(`${l.from === 'guide' ? '안내' : fullDate(l.createdAt).slice(5)} ${l.text}`, TEXT_WIDTH - numberWidth(i + 1) - ICON_GAP),
        onSelect: () => nav.push('letter', { id: l.id }),
      }))}
    />
  );
}
