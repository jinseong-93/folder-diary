// 일기장 메뉴: 새 일기 쓰기, 일기 목록, 달력 보기.
import { useState } from 'react';
import { loadDiary } from '../data/store';
import NumberMenu from '../lcd/NumberMenu';
import { useFocus, useNav } from '../nav/Navigator';

export default function Diary() {
  const nav = useNav();
  const [count, setCount] = useState<number | null>(null);

  useFocus(() => {
    loadDiary().then((list) => setCount(list.length));
  });

  return (
    <NumberMenu
      title="일기장"
      right={count === null ? undefined : `${count}개`}
      items={[
        { label: '새 일기 쓰기', onSelect: () => nav.push('compose', { kind: 'diary' }) },
        { label: '일기 목록', onSelect: () => nav.push('diaryList') },
        { label: '달력 보기', onSelect: () => nav.push('calendar') },
      ]}
    />
  );
}
