// 도착한 문자 하나 보기: 보낸 날과 내용. 처음 열 때만 봉투가 열리고 본문이 한 줄씩 나타난다. 열면 읽음으로 바뀐다. 메뉴에서 공유, 삭제.
import { useEffect, useState } from 'react';
import { fullDate } from '../data/dates';
import { deleteLetter, letterText, loadLetters, markRead, type Letter } from '../data/store';
import { BODY_LINES, LCD_COLS, LCD_ROWS, LcdInverseLine, LcdSprite, SoftKeys, TEXT_WIDTH } from '../lcd/Lcd';
import { ENVELOPE } from '../lcd/sprites.generated';
import TextPage from '../lcd/TextPage';
import { useKeys, useNav } from '../nav/Navigator';
import { shareCard } from '../share/share';
import { wrapText } from '../text/measure';

// 처음 열 때의 연출 (클라이맥스의 마지막 단계): 닫힌 봉투 → 열린 봉투 → 본문이 한 줄씩. 아무 키나 누르면 바로 전부 보인다
const TICK_MS = 50;
const CLOSED_UNTIL = 300;
const OPEN_UNTIL = 700;
const LINE_MS = 150;
const ENV_SCALE = 2;

export default function LetterView() {
  const nav = useNav();
  const id = String(nav.route.params?.id ?? '');
  const [letter, setLetter] = useState<Letter | null>(null);
  const [now] = useState(() => new Date());
  /** 처음 여는 연출의 지난 시간(ms). null이면 연출 없음 */
  const [t, setT] = useState<number | null>(null);

  useEffect(() => {
    loadLetters().then((list) => {
      const found = list.find((l) => l.id === id) ?? null;
      setLetter(found);
      if (found && !found.read && letterText(found, new Date()) !== null) {
        markRead(id);
        setT(0);
      }
    });
  }, [id]);

  const text = letter ? letterText(letter, now) : null;
  const lines = text === null ? [] : wrapText(text, TEXT_WIDTH);
  const shownLines = Math.min(lines.length, BODY_LINES);
  const introDone = t === null || t >= OPEN_UNTIL + shownLines * LINE_MS;

  useEffect(() => {
    if (introDone) return;
    const timer = setTimeout(() => setT((v) => (v === null ? null : v + TICK_MS)), TICK_MS);
    return () => clearTimeout(timer);
  }, [t, introDone]);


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
  if (t !== null && t < OPEN_UNTIL) {
    return <Opening title={title} open={t >= CLOSED_UNTIL} onSkip={() => setT(null)} />;
  }
  return (
    <TextPage
      title={title}
      lines={lines}
      reveal={introDone ? undefined : Math.floor((t - OPEN_UNTIL) / LINE_MS) + 1}
      onSkip={introDone ? undefined : () => setT(null)}
      actions={[
        { label: '공유', onSelect: () => shareCard({ title, text }) },
        {
          label: '삭제',
          confirm: '삭제할까요?',
          onSelect: () => {
            deleteLetter(id).then(() => nav.replace('done', { text: '삭제되었습니다' }));
          },
        },
      ]}
    />
  );
}

/** 봉투가 열리는 두 장면. 아무 키나 누르면 건너뛴다 */
function Opening({ title, open, onSkip }: { title: string; open: boolean; onSkip: () => void }) {
  useKeys(({ key, type }) => {
    if (type !== 'down' || key === 'end') return false;
    onSkip();
    return true;
  });
  const sprite = open ? ENVELOPE.open : ENVELOPE.closed;
  return (
    <>
      <LcdInverseLine line={0} text={title} />
      <LcdSprite sprite={sprite} x={Math.round((LCD_COLS - sprite.w * ENV_SCALE) / 2)} y={Math.round((LCD_ROWS - sprite.h * ENV_SCALE) / 2) + 2} scale={ENV_SCALE} />
    </>
  );
}
