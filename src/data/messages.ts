// 보낸 문자 최소 저장(0단계): 기기 안 저장소에 목록 하나로 둔다. 1-1에서 정식 DB로 옮긴다.
import AsyncStorage from '@react-native-async-storage/async-storage';

export type SentMessage = { id: string; text: string; sentAt: string };

const KEY = 'messages.v0';

export async function loadMessages(): Promise<SentMessage[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as SentMessage[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** 맨 앞(최신)에 더하고 저장한다. 저장한 문자를 돌려준다. */
export async function saveMessage(text: string, now = new Date()): Promise<SentMessage> {
  const list = await loadMessages();
  const msg: SentMessage = { id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`, text, sentAt: now.toISOString() };
  await AsyncStorage.setItem(KEY, JSON.stringify([msg, ...list]));
  return msg;
}

/** 목록 표시용 날짜: 12/01 21:03 */
export function shortDate(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
