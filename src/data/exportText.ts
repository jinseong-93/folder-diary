// 백업 내보내기: 일기와 문자를 사람이 읽을 수 있는 텍스트 파일로 만들어 공유 창으로 넘긴다. 도착 전 문자의 내용은 넣지 않는다.
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { fullDate } from './dates';
import { letterText, loadDiary, loadLetters, type DiaryEntry, type Letter } from './store';

const p2 = (n: number) => String(n).padStart(2, '0');
const stamp = (at: string | Date) => {
  const d = new Date(at);
  return `${fullDate(d)} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
};
const byOldest = <T extends { createdAt: string }>(list: T[]) => [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

/** 내보낼 글. 일기는 오래된 것부터, 문자는 도착한 것(내용 포함)과 도착 전(날짜만)으로 나눈다. 개통 안내 문자는 뺀다 */
export function buildExportText(diary: DiaryEntry[], letters: Letter[], now: Date) {
  const mine = byOldest(letters.filter((l) => l.from !== 'guide'));
  const arrived = mine.filter((l) => letterText(l, now) !== null);
  const waiting = mine.filter((l) => letterText(l, now) === null);
  const out = ['80바이트 일기 백업', `${stamp(now)} 기준`, ''];
  out.push(`[일기] ${diary.length}편`, '');
  for (const e of byOldest(diary)) out.push(stamp(e.createdAt), e.text, '');
  out.push(`[도착한 문자] ${arrived.length}통`, '');
  for (const l of arrived) out.push(`${fullDate(l.createdAt)}에 보냄 · ${fullDate(l.arriveAt)} 도착`, l.text, '');
  out.push(`[도착 전 문자] ${waiting.length}통 (내용은 도착한 뒤에 앱에서 볼 수 있어요)`, '');
  for (const l of waiting) out.push(`${fullDate(l.createdAt)}에 보냄 · ${fullDate(l.arriveAt)} 도착 예정`, '');
  return out.join('\n');
}

export const exportFileName = (now: Date) => `80byte-diary-${fullDate(now).replaceAll('.', '')}.txt`;

/** 파일을 만들고 공유 창을 띄운다 (파일 앱에 저장, 메일 보내기 등은 사용자가 고른다). 웹은 내려받기 */
export async function exportBackup() {
  const now = new Date();
  const text = buildExportText(await loadDiary(), await loadLetters(), now);
  const name = exportFileName(now);
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    a.download = name;
    a.click();
    return;
  }
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(text);
  // 공유 창을 띄울 수 없으면 실패로 알린다 (설정 화면이 경고음을 낸다. 아무 반응이 없으면 고장처럼 보인다)
  if (!(await Sharing.isAvailableAsync())) throw new Error('공유를 쓸 수 없음');
  await Sharing.shareAsync(file.uri, { mimeType: 'text/plain', UTI: 'public.plain-text' });
}
