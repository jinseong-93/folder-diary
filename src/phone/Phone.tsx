// 열린 폰을 정수배로 화면에 띄우고, 키 누름을 알려 주고, 액정 영역에 자식 화면을 올린다.
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { Image, PixelRatio, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { KEY_AREAS, LCD, PHONE_H, PHONE_W, type KeyId, type Rect } from './layout';

const PHONE_IMAGES: Record<number, number> = {
  2: require('../../assets/phone/phone-open-x2.png'),
  3: require('../../assets/phone/phone-open-x3.png'),
  4: require('../../assets/phone/phone-open-x4.png'),
  5: require('../../assets/phone/phone-open-x5.png'),
  6: require('../../assets/phone/phone-open-x6.png'),
  7: require('../../assets/phone/phone-open-x7.png'),
  8: require('../../assets/phone/phone-open-x8.png'),
  9: require('../../assets/phone/phone-open-x9.png'),
};

export const BG_COLOR = '#e3cbb3';
const LONG_PRESS_MS = 600;
/** 아주 빠른 탭도 눌림이 보이도록 최소 이만큼은 어둡게 둔다 */
const MIN_PRESSED_MS = 80;

// 키 이벤트 처리 중에만 부르는 시계 (렌더 중에는 부르지 않는다)
const nowMs = () => Date.now();

/** 1x 폰 픽셀 하나가 몇 pt인지. 액정 안 화면은 이 값으로 좌표를 잡는다. */
const CellContext = createContext(2);
export const useCell = () => useContext(CellContext);

/**
 * 기기 물리 픽셀 기준 정수 배율. 미리 키워 둔 이미지를 물리 픽셀 1:1로 보여 주므로
 * 기기가 다시 확대하지 않고, 따라서 보간으로 흐려지지 않는다.
 */
export function phoneScale(width: number, height: number, pixelRatio: number) {
  const k = Math.min(Math.floor((width * pixelRatio) / PHONE_W), Math.floor((height * pixelRatio) / PHONE_H));
  return Math.max(2, Math.min(9, k));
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
  const pr = PixelRatio.get();
  const k = phoneScale(width, height, pr);
  const cell = k / pr;
  const [pressed, setPressed] = useState<KeyId | null>(null);
  const longTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const downAt = useRef(0);

  // 가운데 두되, 위치도 물리 픽셀 경계에 맞춘다. 반 픽셀에 놓이면 전체가 흐려진다.
  const phoneW = PHONE_W * cell;
  const phoneH = PHONE_H * cell;
  const offsetX = Math.floor(((width - phoneW) / 2) * pr) / pr;
  const offsetY = Math.max(0, Math.floor(((height - phoneH) / 2) * pr) / pr);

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
      <View style={{ position: 'absolute', left: offsetX, top: offsetY, width: phoneW, height: phoneH }} testID="phone">
        <Image source={PHONE_IMAGES[k]} style={[{ width: phoneW, height: phoneH }, webPixelated]} />
        <View style={[styles.abs, box(LCD), styles.lcd]} testID="lcd">
          <CellContext.Provider value={cell}>{children}</CellContext.Provider>
        </View>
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
});
