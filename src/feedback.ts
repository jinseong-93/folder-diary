// 키를 누를 때의 버튼음과 진동. 무음 모드에서는 소리가 꺼지고 진동만 남는다.
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { getSettings } from './data/settings';

const keyBeep = createAudioPlayer(require('../assets/sounds/key-beep.wav'));
const warnBeep = createAudioPlayer(require('../assets/sounds/warn-beep.wav'));
const sendDone = createAudioPlayer(require('../assets/sounds/send-done.wav'));
const saveDone = createAudioPlayer(require('../assets/sounds/save-done.wav'));
// 수신음 (설정에서 고른다). 이름은 설정 화면에 그대로 쓴다
export const RINGTONES = [
  { name: '문자', player: createAudioPlayer(require('../assets/sounds/receive.wav')) },
  { name: '종소리', player: createAudioPlayer(require('../assets/sounds/receive-2.wav')) },
  { name: '삐삐', player: createAudioPlayer(require('../assets/sounds/receive-3.wav')) },
];
const flipOpen = createAudioPlayer(require('../assets/sounds/flip-open.wav'));
const flipClose = createAudioPlayer(require('../assets/sounds/flip-close.wav'));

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

// 숫자 키마다 다른 두 음(DTMF). 당시 폰 키패드 소리.
const dtmf: Record<string, ReturnType<typeof createAudioPlayer>> = {
  '1': createAudioPlayer(require('../assets/sounds/dtmf-1.wav')),
  '2': createAudioPlayer(require('../assets/sounds/dtmf-2.wav')),
  '3': createAudioPlayer(require('../assets/sounds/dtmf-3.wav')),
  '4': createAudioPlayer(require('../assets/sounds/dtmf-4.wav')),
  '5': createAudioPlayer(require('../assets/sounds/dtmf-5.wav')),
  '6': createAudioPlayer(require('../assets/sounds/dtmf-6.wav')),
  '7': createAudioPlayer(require('../assets/sounds/dtmf-7.wav')),
  '8': createAudioPlayer(require('../assets/sounds/dtmf-8.wav')),
  '9': createAudioPlayer(require('../assets/sounds/dtmf-9.wav')),
  '0': createAudioPlayer(require('../assets/sounds/dtmf-0.wav')),
  '*': createAudioPlayer(require('../assets/sounds/dtmf-star.wav')),
  '#': createAudioPlayer(require('../assets/sounds/dtmf-hash.wav')),
};

/** 키를 누른 순간: 가벼운 진동 + 숫자 키는 DTMF, 그 밖의 키는 짧은 삑 */
export function keyFeedback(key?: string) {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  play((key && dtmf[key]) || keyBeep);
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

/** 일기 저장 완료: 전송보다 한 단계 가볍게 (한 음 + 가벼운 진동). 전송이 더 특별하게 남도록 */
export function saveDoneFeedback() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  play(saveDone);
}

/** 전체 지우기처럼 한 번에 크게 바뀔 때: 한 단계 무거운 진동 */
export function heavyFeedback() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  play(keyBeep);
}

/** 미래 문자 도착: 이 앱에서 가장 강한 연출. 수신음 + 세 번 끊어 울리는 진동 */
export function receiveFeedback() {
  play((RINGTONES[getSettings().ringtone] ?? RINGTONES[0]).player);
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  for (const ms of [350, 700]) {
    setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}), ms);
  }
}

/** 폴더가 끝까지 열리거나 닫힌 순간: 딸깍 + 중간 진동 (연출 강도 "중요") */
export function flipFeedback(open: boolean) {
  play(open ? flipOpen : flipClose);
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

/** 설정에서 수신음을 고를 때 미리 듣기 (진동 없이 소리만) */
export function previewRingtone(i: number) {
  play((RINGTONES[i] ?? RINGTONES[0]).player);
}
