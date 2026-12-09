// 도착일 로컬 알림 예약·취소. 알림에는 문자 내용을 넣지 않는다(잠금 화면에 보이지 않게).
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getSettings } from '../data/settings';
import { loadLetters, pendingLetters, type Letter } from '../data/store';

const native = Platform.OS !== 'web';

if (native) {
  // 앱이 켜져 있을 때는 시스템 알림 대신 액정 안의 "새 메시지" 화면으로 알린다.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** 도착 시각에 알림을 예약한다. 권한이 없으면 예약하지 않고, 앱을 열 때 받은문자함으로 옮겨진다. */
export async function scheduleArrival(letter: Letter) {
  if (!native || !getSettings().notify) return;
  try {
    const perm = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: true } });
    if (!perm.granted) return;
    await Notifications.scheduleNotificationAsync({
      identifier: letter.id,
      content: { title: '새 메시지 1건', body: '과거의 내가 보낸 문자가 도착했습니다.', data: { letterId: letter.id }, sound: 'default' }, // 소리를 정하지 않으면 조용히 올 수 있다
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(letter.arriveAt) },
    });
  } catch {
    // 알림이 실패해도 문자는 저장되어 있고 도착 시각이 지나면 앱에서 열린다
  }
}

/** 문자를 지우면 예약한 알림도 지운다 */
export async function cancelArrival(id: string) {
  if (!native) return;
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}

/** 앱이 켜진 채 알림 시각이 되었을 때 */
export function onArrivalNotice(listener: () => void) {
  if (!native) return () => {};
  const sub = Notifications.addNotificationReceivedListener(listener);
  return () => sub.remove();
}

/** 설정에서 알림을 끄면 예약을 모두 지우고, 켜면 아직 도착하지 않은 문자를 다시 예약한다 */
export async function syncArrivalNotices(on: boolean) {
  if (!native) return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  if (!on) return;
  const pending = pendingLetters(await loadLetters(), new Date());
  for (const l of pending) await scheduleArrival(l);
}
