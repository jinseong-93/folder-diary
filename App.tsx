// 앱 진입점: 글꼴을 불러온 뒤 닫힌 폰을 띄워 폴더를 열고(새 문자가 와 있으면 닫힌 채 울리고 눌러야 열림), 키 입력을 버튼음·진동과 함께 액정 화면에 넘긴다.
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ArrivalWatcher, { firstCheck, onAnnounced } from './src/arrival/ArrivalWatcher';
import { loadSettings, useSettings } from './src/data/settings';
import { DevContext } from './src/dev';
import { flipFeedback, keyFeedback, receiveFeedback } from './src/feedback';
import { applyTextSize, FONT_FAMILY } from './src/lcd/Lcd';
import LockScreen from './src/lock/LockScreen';
import { isLocked, lockNow, useLocked } from './src/lock/store';
import Navigator, { type KeyEvent } from './src/nav/Navigator';
import { FOLD_STEP_MS, LAUNCH_CLOSED_MS, OPEN_FRAMES, RING_AGAIN_MS, type FoldFrame } from './src/phone/fold';
import { OuterDisplay, useOuterInfo } from './src/phone/OuterDisplay';
import Phone, { BG_COLOR } from './src/phone/Phone';
import { setLcdVisible } from './src/phone/visible';
import RiskTestScreen from './src/prototype/RiskTestScreen';
import ShareHost from './src/share/ShareHost';
import { ROOT_SCREEN, SCREENS } from './src/screens';


export default function App() {
  const [fontsLoaded] = useFonts({ [FONT_FAMILY]: require('galmuri/dist/Galmuri7.ttf') });
  const dispatchRef = useRef<((e: KeyEvent) => void) | null>(null);
  const bindDispatch = useCallback((d: (e: KeyEvent) => void) => {
    dispatchRef.current = d;
  }, []);

  const [riskTest, setRiskTest] = useState(false);

  // 잠금: 잠긴 동안 키는 잠금 화면으로 가고, 화면 쌓기는 그대로 둔 채 가린다.
  // 앱이 뒤로 가거나 폴더를 닫으면 다시 잠근다 (Face ID 창이 뜰 때는 뒤로 가지 않아 잠기지 않는다)
  const locked = useLocked();
  const lockKeysRef = useRef<((e: KeyEvent) => void) | null>(null);
  const sendKey = useCallback((e: KeyEvent) => (isLocked() ? lockKeysRef.current : dispatchRef.current)?.(e), []);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => state === 'background' && lockNow());
    return () => sub.remove();
  }, []);

  useEffect(() => {
    loadSettings();
  }, []);

  // 폴더: 켜면 닫힌 폰으로 시작해 잠깐 뒤 열린다. 종료 키를 길게 누르면 닫히고, 닫힌 폰을 누르면 열린다.
  const [fold, setFold] = useState<FoldFrame>('closed');
  const foldRef = useRef<FoldFrame>('closed');
  /** 닫힌 채 새 문자를 알리는 중 (열 때까지 다시 울림) */
  const [ringing, setRinging] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const play = useCallback((frames: FoldFrame[]) => {
    if (timer.current) clearTimeout(timer.current);
    const step = (i: number) => {
      foldRef.current = frames[i];
      setFold(frames[i]);
      if (i === frames.length - 1) {
        timer.current = null;
        flipFeedback(frames[i] === 'open');
        return;
      }
      timer.current = setTimeout(() => step(i + 1), FOLD_STEP_MS);
    };
    step(0);
  }, []);
  const openPhone = useCallback(() => {
    if (foldRef.current === 'closed' && !timer.current) {
      setRinging(false);
      play(OPEN_FRAMES.slice(1));
    }
  }, [play]);
  const closePhone = useCallback(() => {
    if (foldRef.current === 'open' && !timer.current) {
      lockNow();
      play([...OPEN_FRAMES].reverse().slice(1));
    }
  }, [play]);
  // 켤 때 새 문자가 와 있으면 저절로 열지 않는다: 닫힌 채 수신음·램프·바깥 액정 봉투로 울리고, 눌러서 열면 "새 메시지".
  // (저절로 열면 클라이맥스가 0.4초 만에 지나가고 열림 딸깍이 수신음에 묻힌다. 연출 검토 2차)
  useEffect(() => {
    if (!fontsLoaded) return;
    let cancelled = false;
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
    // 첫 검사가 늦어지더라도 폰이 영영 닫혀 있지 않게 3초 뒤에는 연다
    const first = Promise.race([firstCheck, wait(3000).then(() => false)]);
    Promise.all([first, wait(LAUNCH_CLOSED_MS)]).then(([announced]) => {
      if (!cancelled && !announced) openPhone();
    });
    return () => {
      cancelled = true;
    };
  }, [fontsLoaded, openPhone]);
  useEffect(() => {
    setLcdVisible(fold === 'open' && !locked);
  }, [fold, locked]);
  // 닫혀 있는 동안 새 문자를 알렸으면, 열 때까지 몇 초마다 수신음·진동을 다시 울린다 (당시 폰의 문자 재알림)
  useEffect(() => onAnnounced(() => foldRef.current !== 'open' && setRinging(true)), []);
  const ringNow = ringing && fold === 'closed';
  useEffect(() => {
    if (!ringNow) return;
    const id = setInterval(receiveFeedback, RING_AGAIN_MS);
    return () => clearInterval(id);
  }, [ringNow]);
  const outer = useOuterInfo(fold === 'closed');
  const settings = useSettings();
  // 글자 크기 = 액정 격자 크기. 아래 화면들이 그리기 전에 맞춰 둔다
  applyTextSize(settings.textSize);

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: BG_COLOR }} />;
  if (riskTest) return <RiskTestScreen onClose={() => setRiskTest(false)} />;
  return (
    <SafeAreaProvider>
      <DevContext.Provider value={{ openRiskTest: () => setRiskTest(true) }}>
        {/* 공유 이미지는 폰 뒤에 그려 찍는다 */}
        <ShareHost />
        <Phone
          fold={fold}
          lcdTheme={settings.lcd}
          body={settings.body}
          outer={(dots) => <OuterDisplay dots={dots} now={outer.now} unread={outer.unread} />}
          lampOn={outer.lampOn}
          onOpen={openPhone}
          onKeyDown={(key) => {
            keyFeedback(key);
            sendKey({ key, type: 'down' });
          }}
          onKeyUp={(key) => sendKey({ key, type: 'up' })}
          onKeyLong={(key) => {
            // 종료 키 길게 = 폴더 닫기 (짧게 누를 때 이미 대기화면으로 돌아가 있다)
            if (key === 'end') closePhone();
            else sendKey({ key, type: 'long' });
          }}
        >
          <View style={[StyleSheet.absoluteFill, locked && styles.hidden]}>
            <Navigator screens={SCREENS} root={ROOT_SCREEN} bindDispatch={bindDispatch}>
              <ArrivalWatcher />
            </Navigator>
          </View>
          {locked && fold === 'open' ? <LockScreen keysRef={lockKeysRef} faceId={settings.faceId} /> : null}
        </Phone>
        <StatusBar style="dark" />
      </DevContext.Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ hidden: { display: 'none' } });
