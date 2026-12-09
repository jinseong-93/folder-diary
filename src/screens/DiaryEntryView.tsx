// 일기 하나 보기: 쓴 날짜·시각과 내용. 메뉴에서 고치기, 공유, 삭제.
import { useState } from 'react';
import { fullDate } from '../data/dates';
import { deleteDiary, loadDiary, type DiaryEntry } from '../data/store';
import { TEXT_WIDTH } from '../lcd/Lcd';
import TextPage from '../lcd/TextPage';
import { useFocus, useNav } from '../nav/Navigator';
import { shareCard } from '../share/share';
import { wrapText } from '../text/measure';
import { timeOf } from './DiaryList';

export default function DiaryEntryView() {
  const nav = useNav();
  const id = String(nav.route.params?.id ?? '');
  const [entry, setEntry] = useState<DiaryEntry | null>(null);

  // 고치고 돌아오면 고친 글로 다시 읽는다
  useFocus(() => {
    loadDiary().then((list) => setEntry(list.find((e) => e.id === id) ?? null));
  });

  if (!entry) return <TextPage title="일기" lines={[]} />;
  return (
    <TextPage
      title={fullDate(entry.createdAt)}
      right={timeOf(entry.createdAt)}
      lines={wrapText(entry.text, TEXT_WIDTH)}
      actions={[
        { label: '고치기', onSelect: () => nav.push('compose', { kind: 'diary', id, text: entry.text }) },
        { label: '공유', onSelect: () => shareCard({ title: fullDate(entry.createdAt), right: timeOf(entry.createdAt), text: entry.text }) },
        {
          label: '삭제',
          confirm: '삭제할까요?',
          onSelect: () => {
            deleteDiary(id).then(() => nav.replace('done', { text: '삭제되었습니다' }));
          },
        },
      ]}
    />
  );
}
