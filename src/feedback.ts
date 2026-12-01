// 키를 누를 때의 버튼음과 진동. 무음 모드에서는 소리가 꺼지고 진동만 남는다.
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';

const keyBeep = createAudioPlayer(require('../assets/sounds/key-beep.wav'));

let audioReady = false;
function ensureAudioMode() {
  if (audioReady) return;
  audioReady = true;
  // playsInSilentMode: false → 아이폰 무음 스위치를 따른다 (당시 매너 모드처럼)
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
}

export function keyFeedback() {
  ensureAudioMode();
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  try {
    keyBeep.seekTo(0);
    keyBeep.play();
  } catch {
    // 소리를 못 내도 입력은 계속된다
  }
}
