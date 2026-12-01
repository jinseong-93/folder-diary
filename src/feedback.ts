// 키를 누를 때의 버튼음과 진동. 무음 모드에서는 소리가 꺼지고 진동만 남는다.
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';

const keyBeep = createAudioPlayer(require('../assets/sounds/key-beep.wav'));
const warnBeep = createAudioPlayer(require('../assets/sounds/warn-beep.wav'));
const sendDone = createAudioPlayer(require('../assets/sounds/send-done.wav'));

let audioReady = false;
function ensureAudioMode() {
  if (audioReady) return;
  audioReady = true;
  // playsInSilentMode: false → 아이폰 무음 스위치를 따른다 (당시 매너 모드처럼)
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
}

function play(player: ReturnType<typeof createAudioPlayer>) {
  ensureAudioMode();
  try {
    player.seekTo(0);
    player.play();
  } catch {
    // 소리를 못 내도 입력은 계속된다
  }
}

export function keyFeedback() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  play(keyBeep);
}

/** 80바이트에 닿아 입력이 막혔을 때 */
export function warnFeedback() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  play(warnBeep);
}

/** 전송 완료 */
export function sendDoneFeedback() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  play(sendDone);
}
