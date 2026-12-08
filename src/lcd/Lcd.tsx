// 액정 안에 갈무리7 글자를 폰 픽셀 격자에 맞춰 그리는 부품들.
import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LCD_DOTS, LCD_GRIDS, type TextSize } from '../phone/layout';
import { useCell } from '../phone/Phone';
import { textWidth } from '../text/measure';
import type { Sprite } from './sprites.generated';

export const LCD_INK = '#34420e';
export const LCD_INK_INVERSE = '#e8ee8c';

/** 지금 액정 색(설정)의 글자색과 반전 글자색. 폰이 액정마다 알려 준다 */
export const InkContext = createContext({ ink: LCD_INK, inverse: LCD_INK_INVERSE });
const useInk = () => useContext(InkContext);
export const FONT_FAMILY = 'Galmuri7';

/**
 * 액정 안의 줄 배치 (칸 단위). 한 줄은 10칸, 글자는 줄 위에서 1칸 아래부터 7칸 높이.
 * 격자 크기는 글자 크기 설정으로 바뀐다(applyTextSize). 그래서 let으로 두고, 쓰는 쪽은 모듈 맨 위가 아니라 그릴 때 읽는다.
 */
export let LCD_COLS = LCD_DOTS.w;
export let LCD_ROWS = LCD_DOTS.h;
export const LINE_H = 10;
export const MARGIN_X = 2;
export const lineTop = (i: number) => 3 + i * LINE_H;
/** 액정에 들어가는 줄 수 (위아래 여백 3칸씩). 맨 아래 줄은 소프트키 이름 */
export let LINE_COUNT = Math.floor((LCD_ROWS - 6) / LINE_H);
/** 제목줄과 소프트키 줄 사이 본문 줄 수 */
export let BODY_LINES = LINE_COUNT - 2;
/** 본문 폭(글꼴 픽셀): 좌우 여백 2칸씩 뺀 폭 */
export let TEXT_WIDTH = LCD_COLS - MARGIN_X * 2;
/** 지금 글자 크기 */
export let TEXT_SIZE: TextSize = 'normal';

/** 글자 크기(액정 격자)를 바꾼다. 화면을 다시 그리기 전에 부른다 */
export function applyTextSize(size: TextSize) {
  const g = LCD_GRIDS[size] ?? LCD_GRIDS.normal;
  TEXT_SIZE = LCD_GRIDS[size] ? size : 'normal';
  LCD_DOTS.w = g.w;
  LCD_DOTS.h = g.h;
  LCD_COLS = g.w;
  LCD_ROWS = g.h;
  LINE_COUNT = Math.floor((LCD_ROWS - 6) / LINE_H);
  BODY_LINES = LINE_COUNT - 2;
  TEXT_WIDTH = LCD_COLS - MARGIN_X * 2;
}

type TextProps = {
  /** 액정 왼쪽 위 기준 칸 좌표 */
  x: number;
  y: number;
  children: string;
  inverse?: boolean;
};

/**
 * 글자 한 줄. 글꼴 1픽셀 = 폰 1칸이 되도록 크기를 맞춘다(갈무리7은 8픽셀 = 1em).
 * 줄 높이를 글꼴의 ascent+descent(9픽셀)와 같게 두면 기준선이 줄 위에서 8칸 아래에 놓인다.
 */
export function LcdText({ x, y, children, inverse }: TextProps) {
  const cell = useCell();
  const ink = useInk();
  return (
    <Text
      numberOfLines={1}
      style={[
        styles.text,
        {
          left: x * cell,
          top: y * cell,
          fontSize: 8 * cell,
          lineHeight: 9 * cell,
          height: 9 * cell,
          color: inverse ? ink.inverse : ink.ink,
        },
      ]}
    >
      {children}
    </Text>
  );
}

/** 칸 단위 사각형. 반전 줄 바탕, 커서, 구분선 등에 쓴다. */
export function LcdBox({ x, y, w, h, color, children }: { x: number; y: number; w: number; h: number; color?: string; children?: ReactNode }) {
  const cell = useCell();
  const ink = useInk();
  return (
    <View style={[styles.abs, { left: x * cell, top: y * cell, width: w * cell, height: h * cell, backgroundColor: color ?? ink.ink }]}>
      {children}
    </View>
  );
}

/** 반전된 한 줄 (제목줄, 선택된 메뉴 등). 줄 전체 폭에 바탕을 깔고 글자를 밝게 쓴다. */
export function LcdInverseLine({ line, text, right }: { line: number; text: string; right?: string }) {
  const y = lineTop(line);
  return (
    <>
      <LcdBox x={0} y={y} w={LCD_COLS} h={LINE_H - 1} />
      <LcdText x={MARGIN_X} y={y} inverse>
        {text}
      </LcdText>
      {right ? <RightText y={y} text={right} inverse /> : null}
    </>
  );
}

/** 맨 아래 줄의 소프트키 이름. 왼쪽·오른쪽 소프트키 버튼 바로 위에 놓인다. */
export function SoftKeys({ left, center, right }: { left?: string; center?: string; right?: string }) {
  // 액정 맨 아래에 붙인다 (본문 마지막 줄과 띄우려고). 글자 아래 여백 2도트
  const y = LCD_ROWS - LINE_H + 1;
  return (
    <>
      {left ? (
        <LcdText x={MARGIN_X} y={y}>
          {left}
        </LcdText>
      ) : null}
      {center ? (
        <LcdText x={Math.round((LCD_COLS - textWidth(center)) / 2)} y={y}>
          {center}
        </LcdText>
      ) : null}
      {right ? <RightText y={y} text={right} /> : null}
    </>
  );
}

/** 1비트 스프라이트를 칸 좌표 (x, y)에 그린다. scale은 정수배(도트 하나를 scale×scale칸으로). */
export function LcdSprite({ sprite, x, y, scale = 1, inverse }: { sprite: Sprite; x: number; y: number; scale?: number; inverse?: boolean }) {
  const ink = useInk();
  return (
    <>
      {sprite.runs.map(([rx, ry, len], i) => (
        <LcdBox key={i} x={x + rx * scale} y={y + ry * scale} w={len * scale} h={scale} color={inverse ? ink.inverse : ink.ink} />
      ))}
    </>
  );
}

/** 오른쪽 끝에 붙여 쓰는 글자 */
export function RightText({ y, text, inverse }: { y: number; text: string; inverse?: boolean }) {
  return (
    <LcdText x={LCD_COLS - MARGIN_X - textWidth(text)} y={y} inverse={inverse}>
      {text}
    </LcdText>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  text: {
    position: 'absolute',
    fontFamily: FONT_FAMILY,
    includeFontPadding: false,
    textAlignVertical: 'top',
  },
});
