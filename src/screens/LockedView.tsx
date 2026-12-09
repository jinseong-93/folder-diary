// 도착 전 문자 하나: 도착일과 보낸 날만 보이고 내용은 열 수 없다. 삭제하면 예약한 알림도 지운다.
import { useEffect, useState } from 'react';
import { cancelArrival } from '../arrival/notify';
import { fullDate } from '../data/dates';
import { deleteLetter, loadLetters, type Letter } from '../data/store';
import { LcdInverseLine, SoftKeys } from '../lcd/Lcd';
import TextPage from '../lcd/TextPage';
import { useNav } from '../nav/Navigator';

export default function LockedView() {
  const nav = useNav();
  const id = String(nav.route.params?.id ?? '');
  const [letter, setLetter] = useState<Letter | null>(null);

  useEffect(() => {
    loadLetters().then((list) => setLetter(list.find((l) => l.id === id) ?? null));
  }, [id]);

  if (!letter) {
    return (
      <>
        <LcdInverseLine line={0} text="도착 예정" />
        <SoftKeys right="뒤로" />
      </>
    );
  }
  return (
    <TextPage
      title="도착 예정"
      lines={[`${fullDate(letter.arriveAt)} 도착`, `${fullDate(letter.createdAt)} 보냄`, '', '도착하면 열립니다']}
      actions={[
        {
          label: '삭제',
          confirm: '삭제할까요?',
          onSelect: () => {
            cancelArrival(id);
            deleteLetter(id).then(() => nav.replace('done', { text: '삭제되었습니다' }));
          },
        },
      ]}
    />
  );
}
