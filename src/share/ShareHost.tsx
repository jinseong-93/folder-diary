// 공유 이미지: 액정 색 그대로 제목줄·본문 전체·구석의 앱 이름을 그려 PNG로 찍고 공유 창을 띄운다. 폰 그림 뒤에 숨겨 그린다.
import * as Sharing from 'expo-sharing';
import { useEffect, useRef } from 'react';
import { PixelRatio, Platform, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useSettings } from '../data/settings';
import { InkContext, LCD_COLS, LcdBox, LcdInverseLine, LcdText, LINE_H, lineTop, MARGIN_X, RightText, TEXT_WIDTH } from '../lcd/Lcd';
import { LCD_BASE, LCD_THEMES } from '../lcd/lcdThemes.generated';
import { CellProvider } from '../phone/Phone';
import { wrapText } from '../text/measure';
import { clearShare, usePendingShare } from './share';

export const APP_NAME = '80바이트 일기';
/** 이미지에서 액정 도트 한 칸 = 8 물리 픽셀 (정수라 흐려지지 않는다) */
const DOT_PX = 8;
/** 테두리 바깥 여백과 테두리 안쪽 여백 (도트) */
const PAD = 3;

export default function ShareHost() {
  const card = usePendingShare();
  const settings = useSettings();
  const ref = useRef<React.ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (!card || Platform.OS === 'web') return;
    // 그려진 다음 프레임에 찍는다
    const id = setTimeout(async () => {
      try {
        const uri = await captureRef(ref, { format: 'png', result: 'tmpfile' });
        if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
      } catch {
        // 공유 창을 닫거나 찍지 못하면 그냥 둔다
      } finally {
        clearShare();
      }
    }, 50);
    return () => clearTimeout(id);
  }, [card]);

  if (!card) return null;
  const theme = LCD_THEMES[settings.lcd] ?? LCD_THEMES[LCD_BASE];
  const lines = wrapText(card.text, TEXT_WIDTH);
  const footerY = lineTop(1 + lines.length) + 3;
  const inner = { w: LCD_COLS, h: footerY + LINE_H };
  const cell = DOT_PX / PixelRatio.get();
  const W = inner.w + PAD * 4 + 2;
  const H = inner.h + PAD * 4 + 2;
  return (
    // 웹에서는 찍지 않고 남겨 둔다 (화면 검사가 꺼내 본다)
    <View ref={ref} collapsable={false} testID="share-card" style={{ position: 'absolute', left: 0, top: 0, width: W * cell, height: H * cell, backgroundColor: theme.screen }}>
      <CellProvider value={cell}>
        <InkContext.Provider value={{ ink: theme.ink, inverse: theme.inverse }}>
          {/* 1도트 테두리: 액정 틀 */}
          <LcdBox x={PAD} y={PAD} w={W - PAD * 2} h={1} />
          <LcdBox x={PAD} y={H - PAD - 1} w={W - PAD * 2} h={1} />
          <LcdBox x={PAD} y={PAD} w={1} h={H - PAD * 2} />
          <LcdBox x={W - PAD - 1} y={PAD} w={1} h={H - PAD * 2} />
          <LcdBox x={PAD * 2 + 1} y={PAD * 2 + 1} w={inner.w} h={inner.h} color="transparent">
            <LcdInverseLine line={0} text={card.title} right={card.right} />
            {lines.map((l, i) => (
              <LcdText key={i} x={MARGIN_X} y={lineTop(i + 1)}>
                {l}
              </LcdText>
            ))}
            {/* 앱 이름은 구석에 흐리게: 액정 그늘색(테마의 가장 어두운 그늘)으로 쓴다 */}
            <InkContext.Provider value={{ ink: theme.shades[0], inverse: theme.inverse }}>
              <RightText y={footerY} text={APP_NAME} />
            </InkContext.Provider>
          </LcdBox>
        </InkContext.Provider>
      </CellProvider>
    </View>
  );
}
