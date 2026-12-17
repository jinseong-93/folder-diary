// 폰을 정수배로 화면에 띄우고, 키 누름을 알려 주고, 액정 영역에 자식 화면을 올린다. 닫힌 폰에는 바깥 액정과 수신 램프.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, PixelRatio, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { InkContext } from '../lcd/Lcd';
import { LCD_BASE, LCD_INNER, LCD_SHADE_RUNS, LCD_THEMES } from '../lcd/lcdThemes.generated';
import { KEY_LABELS, labelBand, useKeyLabelMode } from './keyLabels';
import { LABEL_INK } from './keyLabels.generated';
import { LAMP, OUTER_LCD } from './fold.generated';
import type { FoldFrame } from './fold';
import { BG_COLOR, BODY_BASE, BODY_INK, LAMP_COLOR, PHONE_BODIES } from './phoneImages.generated';
import { DIGIT_BOX, KEY_AREAS, LABEL_BOX, LCD, LCD_DOTS, PHONE_H, PHONE_W, VIEW, type KeyId, type Rect } from './layout';


export { BG_COLOR };
const FRAME_NAMES = Object.keys(PHONE_BODIES[BODY_BASE]) as FoldFrame[];
/**
 * 액정 색별 글자색 묶음. 렌더마다 새로 만들면 키를 누를 때마다(눌림 표시로 폰이 다시 그려짐)
 * 액정 안 글자가 모두 다시 그려져 키 반응이 약 2ms 느려졌다(2026-12-08 perf_key_latency).
 */
const INKS: Record<string, { ink: string; inverse: string }> = Object.fromEntries(Object.entries(LCD_THEMES).map(([k, t]) => [k, { ink: t.ink, inverse: t.inverse }]));
const LONG_PRESS_MS = 600;
/** 아주 빠른 탭도 눌림이 보이도록 최소 이만큼은 어둡게 둔다 */
const MIN_PRESSED_MS = 80;

// 키 이벤트 처리 중에만 부르는 시계 (렌더 중에는 부르지 않는다)
const nowMs = () => Date.now();

/** 액정 도트 하나가 몇 pt인지. 액정 안 화면은 이 값으로 좌표를 잡는다. */
const CellContext = createContext(2);
export const useCell = () => useContext(CellContext);
/** 폰 밖에서 액정 부품을 그릴 때(공유 이미지) 도트 크기를 정한다 */
export const CellProvider = CellContext.Provider;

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
  /** 지금 보여 줄 폴더 그림 (기본 open). open이 아니면 액정 화면은 숨기고 키는 받지 않는다 */
  fold?: FoldFrame;
  /** 닫힌 폰의 바깥 액정 내용. 바깥 액정 도트 크기를 받는다 */
  outer?: (dots: { w: number; h: number }) => ReactNode;
  /** 수신 램프 켜짐 */
  lampOn?: boolean;
  /** 닫힌 폰을 눌렀을 때 */
  onOpen?: () => void;
  /** 액정 색 (src/lcd/lcdThemes.generated.ts의 이름). 기본은 폰 그림 그대로 */
  lcdTheme?: string;
  /** 본체 색 (phoneImages.generated.ts의 BODY_COLORS). 기본은 은색(그림 그대로) */
  body?: string;
};

export default function Phone({ children, onKeyDown, onKeyUp, onKeyLong, fold = 'open', outer, lampOn, onOpen, lcdTheme = LCD_BASE, body = BODY_BASE }: Props) {
  const frames = PHONE_BODIES[body as keyof typeof PHONE_BODIES] ?? PHONE_BODIES[BODY_BASE];
  const bodyInk = BODY_INK[body] ?? BODY_INK[BODY_BASE];
  const theme = LCD_THEMES[lcdTheme] ?? LCD_THEMES[LCD_BASE];
  const paint = lcdTheme !== LCD_BASE && !!LCD_THEMES[lcdTheme];
  const ink = INKS[lcdTheme] ?? INKS[LCD_BASE];
  const open = fold === 'open';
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
  const band = labelBand(labels.map(([, lines]) => lines));
  const labelLp = Math.min(k, ...labels.map(([id, lines]) => labelFit(id, lines, k, band)));
  const longTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const downAt = useRef(0);
  // 키를 누른 채 폴더가 닫히면 키가 사라져 손을 떼는 이벤트가 오지 않는다. 길게 누르기 시계를 멈춘다.
  useEffect(() => {
    if (open) return;
    if (longTimer.current) clearTimeout(longTimer.current);
    longTimer.current = null;
  }, [open]);
  // 닫히는 순간 눌림 표시도 지운다 (그리는 중에 앞 상태와 비교해 맞추는 방식)
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) setPressed(null);
  }

  // 보여 줄 부분을 노치·홈 바 사이 가운데에 두되, 위치도 물리 픽셀 경계에 맞춘다. 반 픽셀에 놓이면 전체가 흐려진다.
  const phoneW = PHONE_W * cell;
  const phoneH = PHONE_H * cell;
  const viewW = VIEW.w * cell;
  const viewH = VIEW.h * cell;
  // 웹은 CSS 픽셀 경계까지 맞춘다. 반 CSS 픽셀에 놓이면 브라우저가 폰 그림과 액정 색 칠을 서로 다르게 반올림해 1px 어긋났다(2026-12-09)
  const snap = (v: number) => (IS_WEB ? Math.floor(v) : Math.floor(v * pr) / pr);
  const offsetX = snap((width - viewW) / 2);
  const offsetY = snap(insets.top + Math.max(0, (availH - viewH) / 2));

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
          {/* 폴더 그림을 모두 미리 올려 두고 지금 그림만 보인다. 바꿀 때 불러오느라 빈 화면이 끼지 않게 */}
          {FRAME_NAMES.map((f) => (
            <Image
              key={f}
              source={frames[f][k]}
              style={[styles.abs, { left: 0, top: 0, width: phoneW, height: phoneH, opacity: f === fold ? 1 : 0 }, webPixelated]}
            />
          ))}
          {/* 액정 색: 폰 그림의 액정 안쪽을 테마 바탕색으로 덮고, 그늘 칸은 같은 비율로 어둡게 */}
          {paint && open ? (
            <View pointerEvents="none" style={[styles.abs, { left: LCD_INNER.x * cell, top: LCD_INNER.y * cell, width: LCD_INNER.w * cell, height: LCD_INNER.h * cell, backgroundColor: theme.screen }]}>
              {LCD_SHADE_RUNS.map(([x, y, len, shade], i) => (
                <View
                  key={i}
                  style={[styles.abs, { left: (x - LCD_INNER.x) * cell, top: (y - LCD_INNER.y) * cell, width: len * cell, height: cell, backgroundColor: theme.shades[shade] }]}
                />
              ))}
            </View>
          ) : null}
          {/* 닫혀 있어도 액정 화면은 그대로 두고 숨기기만 한다 (쓰던 글·화면 쌓기가 남도록) */}
          <View
            style={[styles.abs, styles.lcd, { left: lcdLeft, top: lcdTop, width: (LCD_DOTS.w * lcdPx) / pr, height: (LCD_DOTS.h * lcdPx) / pr }, !open && styles.hidden]}
            testID="lcd"
          >
            <InkContext.Provider value={ink}>
              <CellContext.Provider value={lcdPx / pr}>{children}</CellContext.Provider>
            </InkContext.Provider>
          </View>
          {fold === 'closed' ? (
            <InkContext.Provider value={ink}>
              <Closed k={k} pr={pr} lcdPx={lcdPx} outer={outer} lampOn={lampOn} onOpen={onOpen} screen={paint ? theme.screen : undefined} />
            </InkContext.Provider>
          ) : null}
          {open && labels.map(([id, lines]) => (
            <KeyLabel key={`${labelMode}-${id}`} id={id} lines={lines} k={k} pr={pr} lp={labelLp} band={band} color={bodyInk.label} />
          ))}
          {open &&
            pressed &&
            KEY_AREAS.filter((a) => a.id === pressed).map((a) => (
              <View key={a.id} pointerEvents="none" style={[styles.abs, box(a.visual), styles.pressed, { backgroundColor: bodyInk.line }]} />
            ))}
          {open && KEY_AREAS.map((a) => {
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
function labelFit(id: KeyId, lines: string[], k: number, band: [number, number]) {
  const room = LABEL_BOX[id];
  if (!room || lines[0] === 'DOT') return k;
  const inks = lines.map((l) => LABEL_INK[l]);
  const maxW = Math.max(...inks.map((i) => i[1]));
  const totalH = lines.length === 1 ? band[1] : inks.reduce((h, i) => h + i[3], 0) + (lines.length - 1);
  return Math.max(1, Math.min(k, Math.floor(((room.w - 1) * k) / maxW), Math.floor((room.h * k) / totalH)));
}

/** 숫자 오른쪽 글자 자리에, 숫자와 세로 가운데를 맞춰 글자를 쓴다 */
function KeyLabel({ id, lines, k, pr, lp, band, color }: { id: KeyId; lines: string[]; k: number; pr: number; lp: number; band: [number, number]; color: string }) {
  const d = DIGIT_BOX[id];
  const room = LABEL_BOX[id];
  if (!d || !room) return null;
  const roomX = room.x * k;
  const centerY = (d.y + d.h / 2) * k;

  if (lines[0] === 'DOT') {
    const size = 2 * lp; // 자모 획(글꼴 1픽셀)의 두 배 크기 점
    return <View pointerEvents="none" style={[styles.dot, { backgroundColor: color, left: roomX / pr, top: Math.round(centerY - size / 2) / pr, width: size / pr, height: size / pr }]} />;
  }

  const inks = lines.map((l) => LABEL_INK[l]);
  // 한 줄이면 모드 전체가 같은 띠(band)를 숫자 가운데에 맞춰 기준선이 같다. 여러 줄이면 잉크를 쌓는다.
  const single = lines.length === 1;
  const totalH = single ? band[1] : inks.reduce((h, i) => h + i[3], 0) + (lines.length - 1); // 줄 사이 1픽셀
  const startY = Math.round(centerY - (totalH * lp) / 2);
  // 줄마다 잉크가 시작하는 높이: 앞 줄들의 높이 + 줄 사이 1픽셀
  const inkTops = single
    ? [startY + (inks[0][2] - band[0]) * lp]
    : inks.map((_, i) => startY + inks.slice(0, i).reduce((h, ink) => h + (ink[3] + 1) * lp, 0));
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
            style={[styles.label, { color, left: (roomX - inkLeft * lp) / pr, top: top / pr, fontSize: (8 * lp) / pr, lineHeight: (9 * lp) / pr }]}
          >
            {line}
          </Text>
        );
      })}
    </>
  );
}

/** 닫힌 폰: 바깥 액정(앱이 준 내용), 수신 램프, 폰 어디를 눌러도 열림 */
type ClosedProps = { k: number; pr: number; lcdPx: number; outer?: Props['outer']; lampOn?: boolean; onOpen?: () => void; screen?: string };

function Closed({ k, pr, lcdPx, outer, lampOn, onOpen, screen }: ClosedProps) {
  // 바깥 액정도 안쪽 액정과 같은 도트 크기로, 물리 픽셀 경계에 맞춰 가운데에
  const dots = { w: Math.floor((OUTER_LCD.w * k) / lcdPx), h: Math.floor((OUTER_LCD.h * k) / lcdPx) };
  const left = (OUTER_LCD.x * k + Math.floor((OUTER_LCD.w * k - dots.w * lcdPx) / 2)) / pr;
  const top = (OUTER_LCD.y * k + Math.floor((OUTER_LCD.h * k - dots.h * lcdPx) / 2)) / pr;
  const cell = k / pr;
  const press = onOpen ? (IS_WEB ? { onPointerDown: onOpen } : { onTouchStart: onOpen }) : {};
  return (
    <>
      {screen ? (
        <View style={[styles.abs, { left: OUTER_LCD.x * cell, top: OUTER_LCD.y * cell, width: OUTER_LCD.w * cell, height: OUTER_LCD.h * cell, backgroundColor: screen }]} />
      ) : null}
      <View style={[styles.abs, styles.lcd, { left, top, width: (dots.w * lcdPx) / pr, height: (dots.h * lcdPx) / pr }]} testID="outer-lcd">
        <CellContext.Provider value={lcdPx / pr}>{outer?.(dots)}</CellContext.Provider>
      </View>
      {lampOn ? (
        <View
          testID="lamp-on"
          pointerEvents="none"
          style={[styles.abs, styles.lamp, { left: LAMP.x * cell, top: LAMP.y * cell, width: LAMP.w * cell, height: LAMP.h * cell }]}
        />
      ) : null}
      <View testID="phone-closed" style={[styles.abs, { left: 0, top: 0, width: PHONE_W * cell, height: PHONE_H * cell }]} {...press} />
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
  hidden: { display: 'none' },
  // 수신 램프 켜짐: 폰 그림의 초록(통화 키 색)
  lamp: { backgroundColor: LAMP_COLOR },
  // 키 눌림: 본체 윤곽선 색을 옅게 덮어 어둡게 보이게 한다 (색은 본체 색을 따라 그릴 때 넣는다)
  pressed: { opacity: 0.28 },
  // 키 글자 색은 본체 색을 따라 그릴 때 넣는다 (scripts/body-palette.json의 label)
  label: { position: 'absolute', fontFamily: 'Galmuri7', includeFontPadding: false },
  dot: { position: 'absolute' },
});
