// data_save_load, message_locked_until_arrival: 일기·문자 저장과 도착 전 잠김.
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addLetter,
  arrivedLetters,
  addDiary,
  dayKey,
  deleteDiary,
  deleteLetter,
  diaryOn,
  editDiary,
  ensureWelcome,
  WELCOME_TEXTS,
  letterText,
  loadDiary,
  loadLetters,
  markAnnounced,
  markRead,
  pendingLetters,
  resetForTest,
  unannounced,
} from '../store';
import { textBytes } from '../../text/measure';

// jest.mock은 파일 맨 위로 끌어올려지므로 import 대신 require로 불러야 한다.
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const sent = new Date(2026, 11, 7, 23, 0);
const arrive = new Date(2026, 11, 14, 9, 0);

beforeEach(async () => {
  await AsyncStorage.clear();
  resetForTest();
});

describe('data_save_load', () => {
  test('보낸 문자가 저장되고 다시 읽어도 그대로', async () => {
    const a = await addLetter('일주일 뒤의 나 ★', arrive, sent);
    const list = await loadLetters();
    expect(list).toHaveLength(1);
    expect(list[0]).toEqual(a);
    expect(list[0]).toMatchObject({ read: false, announced: false, arriveAt: arrive.toISOString(), createdAt: sent.toISOString() });
  });

  test('동시에 저장해도 둘 다 남는다', async () => {
    await Promise.all([addLetter('하나', arrive, sent), addLetter('둘', arrive, sent)]);
    expect((await loadLetters()).map((l) => l.text).sort()).toEqual(['둘', '하나']);
  });

  test('읽음·삭제가 저장된다', async () => {
    const a = await addLetter('하나', arrive, sent);
    const b = await addLetter('둘', arrive, sent);
    await markRead(a.id);
    await deleteLetter(b.id);
    const list = await loadLetters();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: a.id, read: true });
  });

  test('0단계 보낸 문자는 일기장으로 한 번만 옮긴다', async () => {
    await AsyncStorage.setItem(
      'messages.v0',
      JSON.stringify([
        { id: 'b', text: '둘째', sentAt: new Date(2026, 11, 2).toISOString() },
        { id: 'a', text: '첫째', sentAt: new Date(2026, 11, 1).toISOString() },
      ]),
    );
    expect((await loadDiary()).map((e) => e.text)).toEqual(['둘째', '첫째']);
    expect(await AsyncStorage.getItem('messages.v0')).toBeNull();
    resetForTest();
    expect(await loadDiary()).toHaveLength(2);
    expect(await loadLetters()).toEqual([]);
  });

  test('저장소 내용이 깨져 있으면 빈 목록', async () => {
    await AsyncStorage.setItem('letters.v1', '{깨짐');
    expect(await loadLetters()).toEqual([]);
  });
});

describe('data_save_load 일기', () => {
  test('쓰기·고치기·지우기가 저장되고 최신순', async () => {
    const a = await addDiary('첫 일기', new Date(2026, 11, 6, 22, 0));
    const b = await addDiary('둘째 일기 ♪', new Date(2026, 11, 7, 21, 3));
    expect((await loadDiary()).map((e) => e.text)).toEqual(['둘째 일기 ♪', '첫 일기']);
    await editDiary(a.id, '고친 첫 일기', new Date(2026, 11, 8, 9, 0));
    resetForTest();
    const list = await loadDiary();
    expect(list.find((e) => e.id === a.id)).toMatchObject({ text: '고친 첫 일기', createdAt: a.createdAt });
    await deleteDiary(b.id);
    expect((await loadDiary()).map((e) => e.id)).toEqual([a.id]);
  });

  test('날짜별로 모은다 (기기 시간대 기준)', async () => {
    await addDiary('밤', new Date(2026, 11, 7, 23, 59));
    await addDiary('새벽', new Date(2026, 11, 8, 0, 1));
    const list = await loadDiary();
    expect(diaryOn(list, '2026-12-07').map((e) => e.text)).toEqual(['밤']);
    expect(diaryOn(list, dayKey(new Date(2026, 11, 8))).map((e) => e.text)).toEqual(['새벽']);
  });

  test('옮겨 온 0단계 문자와 새 일기가 함께 남는다', async () => {
    await AsyncStorage.setItem('messages.v0', JSON.stringify([{ id: 'a', text: '옛 문자', sentAt: new Date(2026, 11, 1).toISOString() }]));
    await addDiary('새 일기', new Date(2026, 11, 7));
    expect((await loadDiary()).map((e) => e.text)).toEqual(['새 일기', '옛 문자']);
  });
});

describe('data_save_load 개통 안내', () => {
  test('처음 한 번만 두 통, 80바이트 안, 첫 통이 맨 위', async () => {
    expect(await ensureWelcome(sent)).toBe(true);
    expect(await ensureWelcome(sent)).toBe(false);
    const later = new Date(sent.getTime() + 60000);
    const inbox = arrivedLetters(await loadLetters(), later);
    expect(inbox.map((l) => l.text)).toEqual(WELCOME_TEXTS);
    expect(inbox.every((l) => l.from === 'guide' && !l.read)).toBe(true);
    for (const t of WELCOME_TEXTS) expect(textBytes(t)).toBeLessThanOrEqual(80);
    expect(arrivedLetters(await loadLetters(), sent)).toHaveLength(0);
  });
});

describe('message_locked_until_arrival', () => {
  test('도착 1초 전에는 잠기고, 도착 시각부터 열린다', async () => {
    const a = await addLetter('비밀', arrive, sent);
    const before = new Date(arrive.getTime() - 1000);
    expect(letterText(a, before)).toBeNull();
    expect(letterText(a, arrive)).toBe('비밀');
  });

  test('도착 전에는 보낸문자함에만, 도착 후에는 받은문자함에만', async () => {
    await addLetter('비밀', arrive, sent);
    const list = await loadLetters();
    const before = new Date(arrive.getTime() - 1);
    expect(pendingLetters(list, before)).toHaveLength(1);
    expect(arrivedLetters(list, before)).toHaveLength(0);
    expect(unannounced(list, before)).toHaveLength(0);
    expect(pendingLetters(list, arrive)).toHaveLength(0);
    expect(arrivedLetters(list, arrive)).toHaveLength(1);
  });

  test('새 메시지 알림은 한 번만', async () => {
    const a = await addLetter('비밀', arrive, sent);
    expect(unannounced(await loadLetters(), arrive).map((l) => l.id)).toEqual([a.id]);
    await markAnnounced([a.id]);
    expect(unannounced(await loadLetters(), arrive)).toHaveLength(0);
  });
});
