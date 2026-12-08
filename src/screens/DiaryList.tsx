// 일기 목록: 쓴 날짜 최신순. 달력에서 날을 고르면 그날 일기만 보여 준다(params.day = 2026-12-07).
import { useState } from 'react';
import { fullDate } from '../data/dates';
import { diaryOn, loadDiary, type DiaryEntry } from '../data/store';
import { LcdInverseLine, LcdText, lineTop, MARGIN_X, SoftKeys, TEXT_WIDTH } from '../lcd/Lcd';
import NumberMenu, { numberWidth } from '../lcd/NumberMenu';
import { useFocus, useNav } from '../nav/Navigator';
import { clipText } from '../text/measure';

export default function DiaryList() {
  const nav = useNav();
  const day = nav.route.params?.day as string | undefined;
  const [list, setList] = useState<DiaryEntry[] | null>(null);

  // 일기를 고치거나 지우고 돌아오면 다시 읽는다
  useFocus(() => {
    loadDiary().then((all) => setList(day ? diaryOn(all, day) : all));
  });

  const title = day ? `${Number(day.slice(5, 7))}월 ${Number(day.slice(8))}일 일기` : '일기 목록';
  if (list === null) return <LcdInverseLine line={0} text={title} />;
  if (list.length === 0) {
    return (
      <>
        <LcdInverseLine line={0} text={title} right="0개" />
        <LcdText x={MARGIN_X} y={lineTop(1)}>
          일기가 없습니다
        </LcdText>
        <SoftKeys right="뒤로" />
      </>
    );
  }
  return (
    <NumberMenu
      title={title}
      right={`${list.length}개`}
      items={list.map((e, i) => ({
        // 목록은 날짜(월.일), 그날 목록은 시각(21:03)을 앞에
        label: clipText(`${day ? timeOf(e.createdAt) : fullDate(e.createdAt).slice(5)} ${e.text}`, TEXT_WIDTH - numberWidth(i + 1)),
        onSelect: () => nav.push('diaryEntry', { id: e.id }),
      }))}
    />
  );
}

export function timeOf(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
