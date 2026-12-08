// 앱 진입점: 글꼴을 불러온 뒤 폰을 띄우고, 키 입력을 버튼음·진동과 함께 액정 화면에 넘긴다.
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ArrivalWatcher from './src/arrival/ArrivalWatcher';
import { loadSettings } from './src/data/settings';
import { DevContext } from './src/dev';
import { keyFeedback } from './src/feedback';
import { FONT_FAMILY } from './src/lcd/Lcd';
import Navigator, { type KeyEvent } from './src/nav/Navigator';
import Phone, { BG_COLOR } from './src/phone/Phone';
import RiskTestScreen from './src/prototype/RiskTestScreen';
import { ROOT_SCREEN, SCREENS } from './src/screens';


export default function App() {
  const [fontsLoaded] = useFonts({ [FONT_FAMILY]: require('galmuri/dist/Galmuri7.ttf') });
  const dispatchRef = useRef<((e: KeyEvent) => void) | null>(null);
  const bindDispatch = useCallback((d: (e: KeyEvent) => void) => {
    dispatchRef.current = d;
  }, []);

  const [riskTest, setRiskTest] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: BG_COLOR }} />;
  if (riskTest) return <RiskTestScreen onClose={() => setRiskTest(false)} />;
  return (
    <SafeAreaProvider>
      <DevContext.Provider value={{ openRiskTest: () => setRiskTest(true) }}>
        <Phone
          onKeyDown={(key) => {
            keyFeedback(key);
            dispatchRef.current?.({ key, type: 'down' });
          }}
          onKeyUp={(key) => dispatchRef.current?.({ key, type: 'up' })}
          onKeyLong={(key) => dispatchRef.current?.({ key, type: 'long' })}
        >
          <Navigator screens={SCREENS} root={ROOT_SCREEN} bindDispatch={bindDispatch}>
            <ArrivalWatcher />
          </Navigator>
        </Phone>
        <StatusBar style="dark" />
      </DevContext.Provider>
    </SafeAreaProvider>
  );
}
