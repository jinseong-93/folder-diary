// 글 한 편 보기(받은 문자, 일기, 잠긴 문자): 제목줄, ↑↓로 넘기는 본문, 왼쪽 소프트키 메뉴. 메뉴 항목은 확인을 거쳐 실행할 수 있다.
import { useState } from 'react';
import { useKeys } from '../nav/Navigator';
import { BODY_LINES, LCD_COLS, LcdBox, LcdInverseLine, LcdText, LINE_H, lineTop, MARGIN_X, SoftKeys } from './Lcd';
import NumberMenu from './NumberMenu';

export type PageAction = {
  label: string;
  onSelect: () => void;
  /** 있으면 실행 전에 이 물음을 띄우고 확인을 받는다 (예: 삭제할까요?) */
  confirm?: string;
};

type Props = {
  title: string;
  right?: string;
  /** 이미 줄을 나눈 본문 */
  lines: string[];
  actions?: PageAction[];
  /** 본문을 앞에서부터 이만큼 줄만 보인다 (한 줄씩 나타나는 연출). 없으면 모두 */
  reveal?: number;
  /** 한 줄씩 나타나는 동안 아무 키나 누르면 부른다 (연출 건너뛰기) */
  onSkip?: () => void;
};

export default function TextPage({ title, right, lines, actions, reveal, onSkip }: Props) {
  const [top, setTop] = useState(0);
  const [menu, setMenu] = useState(false);
  const [asking, setAsking] = useState<PageAction | null>(null);
  const maxTop = Math.max(0, lines.length - BODY_LINES);

  if (asking) return <Confirm question={asking.confirm ?? ''} onYes={asking.onSelect} onNo={() => setAsking(null)} />;
  if (menu && actions) {
    return (
      <NumberMenu
        title="메뉴"
        onBack={() => setMenu(false)}
        items={actions.map((a) => ({
          label: a.label,
          onSelect: () => {
            setMenu(false);
            if (a.confirm) setAsking(a);
            else a.onSelect();
          },
        }))}
      />
    );
  }
  return <Body title={title} right={right} lines={reveal === undefined ? lines : lines.slice(0, reveal)} top={Math.min(top, maxTop)} maxTop={maxTop} setTop={setTop} onMenu={actions ? () => setMenu(true) : undefined} onSkip={onSkip} />;
}

type BodyProps = { title: string; right?: string; lines: string[]; top: number; maxTop: number; setTop: (f: (t: number) => number) => void; onMenu?: () => void; onSkip?: () => void };

function Body({ title, right, lines, top, maxTop, setTop, onMenu, onSkip }: BodyProps) {
  useKeys(({ key, type }) => {
    if (type !== 'down') return false;
    if (onSkip && key !== 'end') {
      onSkip();
      return true;
    }
    if (key === 'up' || key === 'down') {
      const d = key === 'up' ? -1 : 1;
      setTop((t) => Math.max(0, Math.min(maxTop, t + d)));
      return true;
    }
    if (key === 'softLeft' && onMenu) {
      onMenu();
      return true;
    }
    return false;
  });
  return (
    <>
      <LcdInverseLine line={0} text={title} right={right} />
      {lines.slice(top, top + BODY_LINES).map((l, i) => (
        <LcdText key={i} x={MARGIN_X} y={lineTop(i + 1)}>
          {l}
        </LcdText>
      ))}
      {/* 본문이 더 있으면 소프트키 줄 가운데에 ▼(아래로 더) 또는 ▲ */}
      <SoftKeys left={onMenu ? '메뉴' : undefined} center={maxTop > 0 ? (top < maxTop ? '▼' : '▲') : undefined} right="뒤로" />
    </>
  );
}

/** 예/아니오 묻기. 확인 = 왼쪽 소프트키·OK, 취소 = 오른쪽 소프트키 */
export function Confirm({ question, onYes, onNo }: { question: string; onYes: () => void; onNo: () => void }) {
  useKeys(({ key, type }) => {
    if (type !== 'down') return true;
    if (key === 'softLeft' || key === 'ok') onYes();
    else if (key === 'softRight') onNo();
    else if (key === 'end') return false;
    return true;
  });
  const y = lineTop(Math.floor(BODY_LINES / 2));
  return (
    <>
      <LcdBox x={0} y={y} w={LCD_COLS} h={LINE_H - 1}>
        <LcdText x={MARGIN_X} y={0} inverse>
          {question}
        </LcdText>
      </LcdBox>
      <SoftKeys left="확인" right="취소" />
    </>
  );
}
