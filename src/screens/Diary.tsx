// 일기장(임시): 0단계에 보낸 문자를 옮겨 와 날짜순으로 보여 준다. 새 일기 쓰기·수정은 1-6에서.
import { useState } from 'react';
import { fullDate } from '../data/dates';
import { loadDiary, type DiaryEntry } from '../data/store';
import { LcdInverseLine, LcdText, lineTop, MARGIN_X, SoftKeys, TEXT_WIDTH } from '../lcd/Lcd';
import NumberMenu, { numberWidth } from '../lcd/NumberMenu';
import { useFocus, useNav } from '../nav/Navigator';
import { clipText } from '../text/measure';

export default function Diary() {
  const nav = useNav();
  const [list, setList] = useState<DiaryEntry[] | null>(null);

  useFocus(() => {
    loadDiary().then(setList);
  });

  if (list === null) return <LcdInverseLine line={0} text="일기장" />;
  if (list.length === 0) {
    return (
      <>
        <LcdInverseLine line={0} text="일기장" right="0개" />
        <LcdText x={MARGIN_X} y={lineTop(1)}>
          일기가 없습니다
        </LcdText>
        <SoftKeys right="뒤로" />
      </>
    );
  }
  return (
    <NumberMenu
      title="일기장"
      right={`${list.length}개`}
      items={list.map((e, i) => ({
        label: clipText(`${fullDate(e.createdAt).slice(5)} ${e.text}`, TEXT_WIDTH - numberWidth(i + 1)),
        onSelect: () => nav.push('diaryEntry', { id: e.id }),
      }))}
    />
  );
}
