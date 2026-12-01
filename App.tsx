// 앱 진입점: 글꼴을 불러온 뒤 폰을 띄운다.
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { FONT_FAMILY, LcdInverseLine, LcdText, lineTop, MARGIN_X, RightText, TEXT_WIDTH } from './src/lcd/Lcd';
import Phone, { BG_COLOR } from './src/phone/Phone';
import { wrapText } from './src/text/measure';

const SAMPLE = '오늘은 비가 왔다 ^_^ 우산을 안 가져가서 편의점에서 하나 샀다. 내일은 맑기를 ★';

export default function App() {
  const [fontsLoaded] = useFonts({ [FONT_FAMILY]: require('galmuri/dist/Galmuri7.ttf') });
  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: BG_COLOR }} />;
  return (
    <>
      <Phone>
        <LcdInverseLine line={0} text="문자 쓰기" right="34/80" />
        {wrapText(SAMPLE, TEXT_WIDTH).slice(0, 5).map((l, i) => (
          <LcdText key={i} x={MARGIN_X} y={lineTop(i + 1)}>
            {l}
          </LcdText>
        ))}
        <LcdText x={MARGIN_X} y={lineTop(6)}>
          옵션
        </LcdText>
        <RightText y={lineTop(6)} text="지우기" />
      </Phone>
      <StatusBar style="dark" />
    </>
  );
}
