// 일기 하나 보기(읽기만). 수정·삭제는 1-6에서.
import { useEffect, useState } from 'react';
import { fullDate } from '../data/dates';
import { loadDiary, type DiaryEntry } from '../data/store';
import { TEXT_WIDTH } from '../lcd/Lcd';
import TextPage from '../lcd/TextPage';
import { useNav } from '../nav/Navigator';
import { wrapText } from '../text/measure';

export default function DiaryEntryView() {
  const nav = useNav();
  const id = String(nav.route.params?.id ?? '');
  const [entry, setEntry] = useState<DiaryEntry | null>(null);

  useEffect(() => {
    loadDiary().then((list) => setEntry(list.find((e) => e.id === id) ?? null));
  }, [id]);

  return <TextPage title={entry ? fullDate(entry.createdAt) : '일기'} lines={entry ? wrapText(entry.text, TEXT_WIDTH) : []} />;
}
