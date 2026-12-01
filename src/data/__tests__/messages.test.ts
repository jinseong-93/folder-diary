// data_save_load: 보낸 문자가 저장되고 다시 열어도 그대로다.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadMessages, saveMessage, shortDate } from '../messages';

// jest.mock은 파일 맨 위로 끌어올려지므로 import 대신 require로 불러야 한다.
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('data_save_load', () => {
  beforeEach(() => AsyncStorage.clear());

  test('저장한 문자를 최신순으로 다시 읽는다', async () => {
    await saveMessage('첫 문자', new Date(2026, 11, 1, 9, 0));
    await saveMessage('둘째 문자 ★', new Date(2026, 11, 1, 21, 3));
    const list = await loadMessages();
    expect(list.map((m) => m.text)).toEqual(['둘째 문자 ★', '첫 문자']);
    expect(shortDate(list[0].sentAt)).toBe('12/01 21:03');
  });

  test('저장소 내용이 깨져 있으면 빈 목록', async () => {
    await AsyncStorage.setItem('messages.v0', '{깨짐');
    expect(await loadMessages()).toEqual([]);
  });
});
