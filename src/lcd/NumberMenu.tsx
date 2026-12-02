// 번호 메뉴: 숫자 키로 바로 고르고, 방향키로 움직이고, OK·왼쪽 소프트키로 연다. 고른 줄은 반전된다.
import { useState } from 'react';
import { useKeys } from '../nav/Navigator';
import type { KeyId } from '../phone/layout';
import { BODY_LINES, LCD_COLS, LcdBox, LcdInverseLine, LcdText, LINE_H, lineTop, MARGIN_X, SoftKeys } from './Lcd';

export type MenuItem = { label: string; onSelect: () => void };

// 제목줄 아래, 소프트키 줄 위에 보이는 항목 수 (본문 마지막 줄은 비워 숨 쉴 틈)
const VISIBLE = BODY_LINES - 1;

type Props = {
  title: string;
  items: MenuItem[];
  /** 오른쪽 소프트키 '뒤로' 표시 */
  back?: boolean;
  /** 뒤로를 직접 처리할 때 (화면 안에 띄운 메뉴). 없으면 화면을 하나 뒤로 간다. */
  onBack?: () => void;
  /** 메뉴보다 먼저 키를 받아 처리한다 (true면 처리함) */
  onKey?: (key: KeyId) => boolean;
};

export default function NumberMenu({ title, items, back = true, onBack, onKey }: Props) {
  const [index, setIndex] = useState(0);
  const first = Math.min(Math.max(0, index - VISIBLE + 1), Math.max(0, items.length - VISIBLE));

  useKeys(({ key, type }) => {
    if (type !== 'down') return false;
    if (onKey?.(key)) return true;
    if (key === 'softRight' && onBack) {
      onBack();
      return true;
    }
    if (key === 'up') {
      setIndex((i) => (i - 1 + items.length) % items.length);
      return true;
    }
    if (key === 'down') {
      setIndex((i) => (i + 1) % items.length);
      return true;
    }
    if (key === 'ok' || key === 'softLeft') {
      items[index]?.onSelect();
      return true;
    }
    const n = Number(key);
    if (key >= '1' && key <= '9' && n <= items.length) {
      setIndex(n - 1);
      items[n - 1].onSelect();
      return true;
    }
    return false;
  });

  return (
    <>
      <LcdInverseLine line={0} text={title} />
      {items.slice(first, first + VISIBLE).map((item, i) => {
        const n = first + i;
        const selected = n === index;
        const y = lineTop(i + 1) + 1;
        return selected ? (
          <LcdBox key={n} x={0} y={y} w={LCD_COLS} h={LINE_H - 1}>
            <LcdText x={MARGIN_X} y={0} inverse>
              {`${n + 1}.${item.label}`}
            </LcdText>
          </LcdBox>
        ) : (
          <LcdText key={n} x={MARGIN_X} y={y}>
            {`${n + 1}.${item.label}`}
          </LcdText>
        );
      })}
      <SoftKeys left="선택" right={back ? '뒤로' : undefined} />
    </>
  );
}
