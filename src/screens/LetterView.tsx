// 도착한 문자 하나 보기: 보낸 날과 내용. 열면 읽음으로 바뀐다. 메뉴에서 공유, 삭제.
import { useEffect, useState } from 'react';
import { fullDate } from '../data/dates';
import { deleteLetter, letterText, loadLetters, markRead, type Letter } from '../data/store';
import { LcdInverseLine, SoftKeys, TEXT_WIDTH } from '../lcd/Lcd';
import TextPage from '../lcd/TextPage';
import { useNav } from '../nav/Navigator';
import { shareCard } from '../share/share';
import { wrapText } from '../text/measure';

export default function LetterView() {
  const nav = useNav();
  const id = String(nav.route.params?.id ?? '');
  const [letter, setLetter] = useState<Letter | null>(null);
  const [now] = useState(() => new Date());

  useEffect(() => {
    loadLetters().then((list) => {
      const found = list.find((l) => l.id === id) ?? null;
      setLetter(found);
      if (found && !found.read && letterText(found, new Date()) !== null) markRead(id);
    });
  }, [id]);

  const text = letter ? letterText(letter, now) : null;
  if (!letter || text === null) {
    // 도착 전 문자는 이 화면으로 열리지 않는다 (잠김)
    return (
      <>
        <LcdInverseLine line={0} text="문자" />
        <SoftKeys right="뒤로" />
      </>
    );
  }
  const title = letter.from === 'guide' ? '개통 안내' : `${fullDate(letter.createdAt)}의 나`;
  return (
    <TextPage
      title={title}
      lines={wrapText(text, TEXT_WIDTH)}
      actions={[
        { label: '공유', onSelect: () => shareCard({ title, text }) },
        {
          label: '삭제',
          confirm: '삭제할까요?',
          onSelect: () => {
            deleteLetter(id).then(nav.pop);
          },
        },
      ]}
    />
  );
}
