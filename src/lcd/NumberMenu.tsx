// 번호 메뉴: 숫자 키로 바로 고르고, 방향키로 움직이고, OK·왼쪽 소프트키로 연다. 고른 줄은 반전된다.
import { useState, type ReactNode } from 'react';
import { useKeys } from '../nav/Navigator';
import type { KeyId } from '../phone/layout';
import { textWidth } from '../text/measure';
import { BODY_LINES, LCD_COLS, LcdBox, LcdInverseLine, LcdSprite, LcdText, LINE_H, lineTop, MARGIN_X, SoftKeys } from './Lcd';
import type { Sprite } from './sprites.generated';

/** icon: 번호와 글 사이에 그리는 작은 그림(봉투, 자물쇠). 폭 ICON_GAP 안 */
export type MenuItem = { label: string; onSelect: () => void; icon?: Sprite };

/** 아이콘 자리 폭 (앞 띄움 1칸 + 아이콘 7칸 + 뒤 띄움 3칸) */
export const ICON_GAP = 11;
/** n번 항목의 번호("1.")가 차지하는 폭 */
export const numberWidth = (n: number) => textWidth(`${n}.`);

// 제목줄 아래, 소프트키 줄 위에 보이는 항목 수

type Props = {
  title: string;
  /** 제목줄 오른쪽 글 */
  right?: string;
  items: MenuItem[];
  /** 오른쪽 소프트키 '뒤로' 표시 */
  back?: boolean;
  /** 뒤로를 직접 처리할 때 (화면 안에 띄운 메뉴). 없으면 화면을 하나 뒤로 간다. */
  onBack?: () => void;
  /** 메뉴보다 먼저 키를 받아 처리한다 (true면 처리함) */
  onKey?: (key: KeyId) => boolean;
};

export default function NumberMenu({ title, right, items, back = true, onBack, onKey }: Props) {
  const [rawIndex, setIndex] = useState(0);
  // 항목이 줄어들어도(삭제) 고른 줄이 목록 안에 있게
  const clamp = (i: number) => Math.max(0, Math.min(i, items.length - 1));
  const index = clamp(rawIndex);
  const first = Math.min(Math.max(0, index - BODY_LINES + 1), Math.max(0, items.length - BODY_LINES));

  useKeys(({ key, type }) => {
    if (type !== 'down') return false;
    if (onKey?.(key)) return true;
    if (key === 'softRight' && onBack) {
      onBack();
      return true;
    }
    if (key === 'up') {
      setIndex((i) => (clamp(i) - 1 + items.length) % items.length);
      return true;
    }
    if (key === 'down') {
      setIndex((i) => (clamp(i) + 1) % items.length);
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
      {/* 한 화면에 다 안 들어가는 메뉴는 제목줄 오른쪽에 지금 위치(3/6) */}
      <LcdInverseLine line={0} text={title} right={right ?? (items.length > BODY_LINES ? `${index + 1}/${items.length}` : undefined)} />
      {items.slice(first, first + BODY_LINES).map((item, i) => {
        const n = first + i;
        const selected = n === index;
        const y = lineTop(i + 1) + 1;
        const num = `${n + 1}.`;
        const nx = numberWidth(n + 1);
        const row = (
          <>
            <LcdText x={MARGIN_X} y={0} inverse={selected}>
              {item.icon ? num : `${num}${item.label}`}
            </LcdText>
            {item.icon ? (
              <>
                <LcdSprite sprite={item.icon} x={MARGIN_X + nx + 1} y={1} inverse={selected} />
                <LcdText x={MARGIN_X + nx + ICON_GAP} y={0} inverse={selected}>
                  {item.label}
                </LcdText>
              </>
            ) : null}
          </>
        );
        return selected ? (
          <LcdBox key={n} x={0} y={y} w={LCD_COLS} h={LINE_H - 1}>
            {row}
          </LcdBox>
        ) : (
          <LcdBoxless key={n} y={y}>
            {row}
          </LcdBoxless>
        );
      })}
      <SoftKeys left="선택" right={back ? '뒤로' : undefined} />
    </>
  );
}

/** 바탕 없이 줄 위치만 잡는 틀 */
function LcdBoxless({ y, children }: { y: number; children: ReactNode }) {
  return (
    <LcdBox x={0} y={y} w={LCD_COLS} h={LINE_H - 1} color="transparent">
      {children}
    </LcdBox>
  );
}
