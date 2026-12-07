// 보낸문자함: 아직 도착하지 않은 문자. 도착일만 보이고 내용은 잠겨 있다.
import { useState } from 'react';
import { fullDate } from '../data/dates';
import { loadLetters, pendingLetters, type Letter } from '../data/store';
import { LcdInverseLine, LcdText, lineTop, MARGIN_X, SoftKeys } from '../lcd/Lcd';
import NumberMenu from '../lcd/NumberMenu';
import { ICON } from '../lcd/sprites.generated';
import { useFocus, useNav } from '../nav/Navigator';

export default function Outbox() {
  const nav = useNav();
  const [list, setList] = useState<Letter[] | null>(null);

  useFocus(() => {
    loadLetters().then((all) => setList(pendingLetters(all, new Date())));
  });

  if (list === null) return <LcdInverseLine line={0} text="보낸문자함" />;
  if (list.length === 0) {
    return (
      <>
        <LcdInverseLine line={0} text="도착 예정 0통" />
        <LcdText x={MARGIN_X} y={lineTop(1)}>
          보낸 문자가 없습니다
        </LcdText>
        <SoftKeys right="뒤로" />
      </>
    );
  }
  return (
    <NumberMenu
      title={`도착 예정 ${list.length}통`}
      items={list.map((l) => ({
        icon: ICON.lock,
        label: `${fullDate(l.arriveAt)} 도착`,
        onSelect: () => nav.push('locked', { id: l.id }),
      }))}
    />
  );
}
