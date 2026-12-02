// 열린 폰을 정수배로 화면에 띄우고, 키 누름을 알려 주고, 액정 영역에 자식 화면을 올린다.
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { Image, PixelRatio, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KEY_LABELS, useKeyLabelMode } from './keyLabels';
import { LABEL_INK } from './keyLabels.generated';
import { DIGIT_BOX, KEY_AREAS, LABEL_BOX, LCD, LCD_DOTS, PHONE_H, PHONE_W, VIEW, type KeyId, type Rect } from './layout';

const PHONE_IMAGES: Record<number, number> = {
  2: require('../../assets/phone/phone-open-x2.png'),
  3: require('../../assets/phone/phone-open-x3.png'),
  4: require('../../assets/phone/phone-open-x4.png'),
  5: require('../../assets/phone/phone-open-x5.png'),
  6: require('../../assets/phone/phone-open-x6.png'),
  7: require('../../assets/phone/phone-open-x7.png'),
  8: require('../../assets/phone/phone-open-x8.png'),
  9: require('../../assets/phone/phone-open-x9.png'),
  10: require('../../assets/phone/phone-open-x10.png'),
  11: require('../../assets/phone/phone-open-x11.png'),
  12: require('../../assets/phone/phone-open-x12.png'),
  13: require('../../assets/phone/phone-open-x13.png'),
  14: require('../../assets/phone/phone-open-x14.png'),
  15: require('../../assets/phone/phone-open-x15.png'),
  16: require('../../assets/phone/phone-open-x16.png'),
};

export const BG_COLOR = '#e3cbb3';
const LONG_PRESS_MS = 600;
/** 아주 빠른 탭도 눌림이 보이도록 최소 이만큼은 어둡게 둔다 */
const MIN_PRESSED_MS = 80;

// 키 이벤트 처리 중에만 부르는 시계 (렌더 중에는 부르지 않는다)
const nowMs = () => Date.now();

/** 액정 도트 하나가 몇 pt인지. 액정 안 화면은 이 값으로 좌표를 잡는다. */
const CellContext = createContext(2);
export const useCell = () => useContext(CellContext);

/**
 * 기기 물리 픽셀 기준 정수 배율. 보여 줄 부분(VIEW)이 노치·홈 바를 뺀 영역에 들어가는 가장 큰 정수배.
 * 미리 키워 둔 이미지를 물리 픽셀 1:1로 보여 주므로 기기가 다시 확대하지 않고, 보간으로 흐려지지 않는다.
 */
export function phoneScale(width: number, height: number, pixelRatio: number) {
  const k = Math.min(Math.floor((width * pixelRatio) / VIEW.w), Math.floor((height * pixelRatio) / VIEW.h));
  return Math.max(2, Math.min(16, k));
}

type Props = {
  children?: ReactNode;
  onKeyDown?: (key: KeyId) => void;
  onKeyUp?: (key: KeyId) => void;
  /** 600ms 이상 누르고 있으면 한 번 불린다 */
  onKeyLong?: (key: KeyId) => void;
};

export default function Phone({ children, onKeyDown, onKeyUp, onKeyLong }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const availH = height - insets.top - insets.bottom;
  const pr = PixelRatio.get();
  const k = phoneScale(width, availH, pr);
  const cell = k / pr;
  // 액정 글자 격자: 액정 도트 한 칸 = lcdPx 물리 픽셀. 액정 가운데에 물리 픽셀 경계로 맞춰 놓는다.
  const lcdPx = Math.max(1, Math.floor(Math.min((LCD.w * k) / LCD_DOTS.w, (LCD.h * k) / LCD_DOTS.h)));
  const lcdLeft = (LCD.x * k + Math.floor((LCD.w * k - LCD_DOTS.w * lcdPx) / 2)) / pr;
  const lcdTop = (LCD.y * k + Math.floor((LCD.h * k - LCD_DOTS.h * lcdPx) / 2)) / pr;
  const [pressed, setPressed] = useState<KeyId | null>(null);
  const labelMode = useKeyLabelMode();
  const labels = Object.entries(KEY_LABELS[labelMode]) as [KeyId, string[]][];
  // 같은 모드의 글자는 모두 같은 크기로: 가장 빡빡한 키에 맞춘다
  const labelLp = Math.min(k, ...labels.map(([id, lines]) => labelFit(id, lines, k)));
  const longTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const downAt = useRef(0);

  // 보여 줄 부분을 노치·홈 바 사이 가운데에 두되, 위치도 물리 픽셀 경계에 맞춘다. 반 픽셀에 놓이면 전체가 흐려진다.
  const phoneW = PHONE_W * cell;
  const phoneH = PHONE_H * cell;
  const viewW = VIEW.w * cell;
  const viewH = VIEW.h * cell;
  const offsetX = Math.floor(((width - viewW) / 2) * pr) / pr;
  const offsetY = Math.floor((insets.top + Math.max(0, (availH - viewH) / 2)) * pr) / pr;

  const box = (r: Rect) => ({ left: r.x * cell, top: r.y * cell, width: r.w * cell, height: r.h * cell });

  const release = (key: KeyId) => {
    if (longTimer.current) clearTimeout(longTimer.current);
    longTimer.current = null;
    const left = MIN_PRESSED_MS - (nowMs() - downAt.current);
    const unpress = () => setPressed((p) => (p === key ? null : p));
    if (left > 0) setTimeout(unpress, left);
    else unpress();
    onKeyUp?.(key);
  };

  return (
    <View style={styles.screen}>
      <View style={{ position: 'absolute', left: offsetX, top: offsetY, width: viewW, height: viewH, overflow: 'hidden' }} testID="phone-view">
        <View style={{ position: 'absolute', left: -VIEW.x * cell, top: -VIEW.y * cell, width: phoneW, height: phoneH }} testID="phone">
          <Image source={PHONE_IMAGES[k]} style={[{ width: phoneW, height: phoneH }, webPixelated]} />
          <View
            style={[styles.abs, styles.lcd, { left: lcdLeft, top: lcdTop, width: (LCD_DOTS.w * lcdPx) / pr, height: (LCD_DOTS.h * lcdPx) / pr }]}
            testID="lcd"
          >
            <CellContext.Provider value={lcdPx / pr}>{children}</CellContext.Provider>
          </View>
          {labels.map(([id, lines]) => (
            <KeyLabel key={`${labelMode}-${id}`} id={id} lines={lines} k={k} pr={pr} lp={labelLp} />
          ))}
          {pressed &&
            KEY_AREAS.filter((a) => a.id === pressed).map((a) => (
              <View key={a.id} pointerEvents="none" style={[styles.abs, box(a.visual), styles.pressed]} />
            ))}
          {KEY_AREAS.map((a) => {
            const down = () => {
              downAt.current = nowMs();
              setPressed(a.id);
              onKeyDown?.(a.id);
              if (longTimer.current) clearTimeout(longTimer.current);
              longTimer.current = setTimeout(() => {
                longTimer.current = null;
                onKeyLong?.(a.id);
              }, LONG_PRESS_MS);
            };
            const up = () => release(a.id);
            return (
              <View
                key={a.id}
                testID={`key-${a.id}`}
                style={[styles.abs, box(a.touch)]}
                {...(IS_WEB
                  ? { onPointerDown: down, onPointerUp: up, onPointerCancel: up, onPointerLeave: pressed === a.id ? up : undefined }
                  : { onTouchStart: down, onTouchEnd: up, onTouchCancel: up })}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

/**
 * 숫자 오른쪽에 찍는 글자. 글꼴 1픽셀을 기기 물리 픽셀 정수배(lp)로 맞춰 흐려지지 않게 하고,
 * 숫자 옆 빈칸에 들어가는 가장 큰 크기로 쓴다(폰 픽셀보다 커지지는 않게).
 */
/** 이 글자 묶음이 숫자 옆 글자 자리(오른쪽 1도트 여유)에 들어가는 가장 큰 글꼴 픽셀 크기(물리 픽셀). 폰 그림 1칸보다 커지지는 않는다. */
function labelFit(id: KeyId, lines: string[], k: number) {
  const room = LABEL_BOX[id];
  if (!room || lines[0] === 'DOT') return k;
  const inks = lines.map((l) => LABEL_INK[l]);
  const maxW = Math.max(...inks.map((i) => i[1]));
  const totalH = inks.reduce((h, i) => h + i[3], 0) + (lines.length - 1);
  return Math.max(1, Math.min(k, Math.floor(((room.w - 1) * k) / maxW), Math.floor((room.h * k) / totalH)));
}

/** 숫자 오른쪽 글자 자리에, 숫자와 세로 가운데를 맞춰 글자를 쓴다 */
function KeyLabel({ id, lines, k, pr, lp }: { id: KeyId; lines: string[]; k: number; pr: number; lp: number }) {
  const d = DIGIT_BOX[id];
  const room = LABEL_BOX[id];
  if (!d || !room) return null;
  const roomX = room.x * k;
  const centerY = (d.y + d.h / 2) * k;

  if (lines[0] === 'DOT') {
    const size = 2 * lp; // 자모 획(글꼴 1픽셀)의 두 배 크기 점
    return <View pointerEvents="none" style={[styles.dot, { left: roomX / pr, top: Math.round(centerY - size / 2) / pr, width: size / pr, height: size / pr }]} />;
  }

  const inks = lines.map((l) => LABEL_INK[l]);
  const totalH = inks.reduce((h, i) => h + i[3], 0) + (lines.length - 1); // 줄 사이 1픽셀
  const startY = Math.round(centerY - (totalH * lp) / 2);
  // 줄마다 잉크가 시작하는 높이: 앞 줄들의 높이 + 줄 사이 1픽셀
  const inkTops = inks.map((_, i) => startY + inks.slice(0, i).reduce((h, ink) => h + (ink[3] + 1) * lp, 0));
  return (
    <>
      {lines.map((line, i) => {
        const [inkLeft, , inkTop] = inks[i];
        const top = inkTops[i] - inkTop * lp;
        return (
          <Text
            key={line}
            pointerEvents="none"
            numberOfLines={1}
            style={[styles.label, { left: (roomX - inkLeft * lp) / pr, top: top / pr, fontSize: (8 * lp) / pr, lineHeight: (9 * lp) / pr }]}
          >
            {line}
          </Text>
        );
      })}
    </>
  );
}

/**
 * 키는 손가락이 닿는 즉시 반응해야 한다.
 * 아이폰: 터치 이벤트(onTouchStart). 포인터 이벤트(onPointerDown)는 아이폰에서 오지 않았다(2026-12-01 확인).
 * 웹: 포인터 이벤트. 마우스로도 눌러야 하고, Pressable은 아주 빠른 탭을 놓친다.
 */
const IS_WEB = Platform.OS === 'web';

// 웹에서 브라우저가 소수 단위로 다시 그릴 때도 흐려지지 않게 최근접 방식으로 그린다.
const webPixelated = IS_WEB ? ({ imageRendering: 'pixelated' } as object) : null;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG_COLOR },
  abs: { position: 'absolute' },
  lcd: { overflow: 'hidden' },
  // 키 눌림: 폰 윤곽선 색(#413d4a)을 옅게 덮어 어둡게 보이게 한다.
  pressed: { backgroundColor: 'rgba(65, 61, 74, 0.28)' },
  label: { position: 'absolute', fontFamily: 'Galmuri7', color: '#413d4a', includeFontPadding: false },
  dot: { position: 'absolute', backgroundColor: '#413d4a' },
});
