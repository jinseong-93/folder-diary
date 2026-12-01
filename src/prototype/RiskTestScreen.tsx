// 준비 단계 시험 화면: 키 반응 속도·진동·버튼음·날짜 지정 알림이 실제 아이폰에서 되는지 확인한다.
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
const isWeb = Platform.OS === 'web';

if (!isWeb) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

const keyBeep = createAudioPlayer(require('../../assets/sounds/key-beep.wav'));

// 이벤트 처리 중에만 부르는 시계. 렌더 중에는 부르지 않는다.
function nowMs() {
  return performance.now();
}

export default function RiskTestScreen({ onClose }: { onClose?: () => void }) {
  const [typed, setTyped] = useState('');
  const [hapticsOn, setHapticsOn] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [latencies, setLatencies] = useState<number[]>([]);
  const [notiLog, setNotiLog] = useState<string[]>([]);
  const pressedAt = useRef<number | null>(null);

  useEffect(() => {
    // 무음 모드에서는 버튼음을 끈다. 당시 폰의 매너 모드처럼 진동만 남는다.
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
  }, []);

  // 글자가 바뀐 뒤 다음 프레임이 그려질 때까지의 시간을 잰다.
  useEffect(() => {
    if (pressedAt.current === null) return;
    const start = pressedAt.current;
    pressedAt.current = null;
    requestAnimationFrame(() => {
      const ms = nowMs() - start;
      setLatencies((prev) => [...prev.slice(-49), ms]);
    });
  }, [typed]);

  const onKeyPressIn = (key: string) => {
    pressedAt.current = nowMs();
    if (hapticsOn) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (soundOn) {
      keyBeep.seekTo(0);
      keyBeep.play();
    }
    setTyped((prev) => (prev + key).slice(-24));
  };

  const log = (line: string) =>
    setNotiLog((prev) => [`${new Date().toLocaleTimeString()} ${line}`, ...prev].slice(0, 8));

  const scheduleAt = async (minutes: number) => {
    if (isWeb) return log('웹에서는 알림을 시험할 수 없습니다.');
    const perm = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: false, allowSound: true },
    });
    if (!perm.granted) return log('알림 권한이 거부되었습니다.');
    const date = new Date(Date.now() + minutes * 60 * 1000);
    await Notifications.scheduleNotificationAsync({
      content: { title: '새 메시지 1건', body: `${minutes}분 전의 내가 보낸 문자가 도착했습니다.` },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
    log(`${date.toLocaleTimeString()} 도착 예약`);
  };

  const cancelAll = async () => {
    if (isWeb) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
    log('예약 모두 취소');
  };

  const avg = latencies.length ? latencies.reduce((a, b) => a + b, 0) / latencies.length : 0;
  const max = latencies.length ? Math.max(...latencies) : 0;
  const last = latencies.length ? latencies[latencies.length - 1] : 0;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>준비 단계 시험</Text>
      {onClose ? <Toggle label="폰 화면으로 돌아가기" on={false} onPress={onClose} /> : null}

      <Text style={styles.section}>1. 키 반응 · 진동 · 버튼음</Text>
      <View style={styles.lcd}>
        <Text style={styles.lcdText}>{typed || ' '}</Text>
      </View>
      <Text style={styles.small}>
        누름→화면 반영: 최근 {last.toFixed(1)}ms · 평균 {avg.toFixed(1)}ms · 최대 {max.toFixed(1)}ms ({latencies.length}회)
      </Text>
      <Text style={styles.hint}>손가락이 닿은 순간부터 앱이 알아챌 때까지의 시간은 포함되지 않습니다. 체감은 직접 눌러 보고 판단합니다.</Text>
      <View style={styles.keypad}>
        {KEYS.map((key) => (
          <KeyButton key={key} label={key} onDown={() => onKeyPressIn(key)} />
        ))}
      </View>
      <View style={styles.row}>
        <Toggle label="진동" on={hapticsOn} onPress={() => setHapticsOn((v) => !v)} />
        <Toggle label="버튼음" on={soundOn} onPress={() => setSoundOn((v) => !v)} />
        <Toggle label="지우기" on={false} onPress={() => { setTyped(''); setLatencies([]); }} />
      </View>

      <Text style={styles.section}>2. 날짜 지정 알림</Text>
      <Text style={styles.hint}>예약 후 앱을 닫거나 화면을 꺼 두고, 정한 시각에 알림이 오는지 확인합니다.</Text>
      <View style={styles.row}>
        <Toggle label="1분 뒤" on={false} onPress={() => scheduleAt(1)} />
        <Toggle label="10분 뒤" on={false} onPress={() => scheduleAt(10)} />
        <Toggle label="모두 취소" on={false} onPress={cancelAll} />
      </View>
      {notiLog.map((line) => (
        <Text key={line} style={styles.small}>{line}</Text>
      ))}
    </ScrollView>
  );
}

// 손가락이 닿는 즉시 반응하는 키. 아이폰은 터치 이벤트, 웹은 포인터 이벤트 (src/phone/Phone.tsx와 같은 이유).
function KeyButton({ label, onDown }: { label: string; onDown: () => void }) {
  const [down, setDown] = useState(false);
  const press = () => {
    setDown(true);
    onDown();
  };
  const release = () => setDown(false);
  const handlers =
    Platform.OS === 'web'
      ? { onPointerDown: press, onPointerUp: release, onPointerCancel: release, onPointerLeave: release }
      : { onTouchStart: press, onTouchEnd: release, onTouchCancel: release };
  return (
    <View
      {...handlers}
      style={[styles.key, down && styles.keyPressed]}
    >
      <Text style={styles.keyText} selectable={false}>{label}</Text>
    </View>
  );
}

function Toggle({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.toggle, on && styles.toggleOn]}>
      <Text style={[styles.toggleText, on && styles.toggleTextOn]}>{label}</Text>
    </Pressable>
  );
}

// 색은 디자인 스펙 팔레트에서 가져온다.
const styles = StyleSheet.create({
  container: { padding: 16, paddingTop: 64, backgroundColor: '#e3cbb3', flexGrow: 1 },
  title: { fontSize: 20, fontWeight: '700', color: '#413d4a', marginBottom: 8 },
  section: { fontSize: 16, fontWeight: '700', color: '#413d4a', marginTop: 20, marginBottom: 8 },
  lcd: { backgroundColor: '#dce188', borderColor: '#413d4a', borderWidth: 2, padding: 12, minHeight: 56 },
  lcdText: { color: '#34420e', fontSize: 22, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) },
  small: { fontSize: 13, color: '#413d4a', marginTop: 6 },
  hint: { fontSize: 12, color: '#746c7e', marginTop: 4 },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, gap: 8 },
  key: {
    width: '31%',
    height: 56,
    backgroundColor: '#f0e4e2',
    borderColor: '#413d4a',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: { backgroundColor: '#c7bfc3' },
  keyText: { fontSize: 22, color: '#413d4a', fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8, marginTop: 12 },
  toggle: { flex: 1, paddingVertical: 10, borderWidth: 2, borderColor: '#413d4a', backgroundColor: '#fdf6ef', alignItems: 'center' },
  toggleOn: { backgroundColor: '#34420e' },
  toggleText: { color: '#413d4a', fontWeight: '700' },
  toggleTextOn: { color: '#e8ee8c' },
});
