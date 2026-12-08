// 사용법: 키 역할과 천지인 모음 조합을 세 쪽으로 보여 준다. 처음 문자를 쓸 때 한 번 자동으로 뜬다.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { HELP_SEEN_KEY } from '../data/flags';
import { BODY_LINES, LcdInverseLine, LcdText, lineTop, MARGIN_X, SoftKeys } from '../lcd/Lcd';
import { useKeys, useNav } from '../nav/Navigator';
import { HELP_PAGES } from './helpPages';

// 액정 본문 줄 수에 맞춰 쪽을 나눈다 (넘치는 줄은 같은 제목의 다음 쪽으로)
const pagesOf = (bodyLines: number) => HELP_PAGES.flatMap((p) =>
  Array.from({ length: Math.ceil(p.lines.length / bodyLines) }, (_, i) => ({ title: p.title, lines: p.lines.slice(i * bodyLines, (i + 1) * bodyLines) })),
);


export default function Help() {
  const nav = useNav();
  const [page, setPage] = useState(0);
  const PAGES = pagesOf(BODY_LINES);
  const last = page === PAGES.length - 1;

  // 한 번이라도 보면 다음부터 자동으로 띄우지 않는다
  useEffect(() => {
    AsyncStorage.setItem(HELP_SEEN_KEY, '1').catch(() => {});
  }, []);

  useKeys(({ key, type }) => {
    if (type !== 'down') return true;
    if (key === 'down' || key === 'right' || key === 'ok' || key === 'softLeft') {
      if (last) nav.pop();
      else setPage((p) => p + 1);
      return true;
    }
    if (key === 'up' || key === 'left') {
      setPage((p) => Math.max(0, p - 1));
      return true;
    }
    if (key === 'softRight') {
      nav.pop();
      return true;
    }
    return false; // 종료 키는 처음 화면으로
  });

  const { title, lines } = PAGES[page];
  return (
    <>
      <LcdInverseLine line={0} text={title} right={`${page + 1}/${PAGES.length}`} />
      {lines.map((l, i) => (
        <LcdText key={i} x={MARGIN_X} y={lineTop(i + 1)}>
          {l}
        </LcdText>
      ))}
      <SoftKeys left={last ? '확인' : '다음'} right="닫기" />
    </>
  );
}
