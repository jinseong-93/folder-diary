// data_export: 내보낸 텍스트에 일기·도착한 문자는 들어가고, 도착 전 문자의 내용은 들어가지 않는다.
import { buildExportText, exportFileName } from '../exportText';
import type { DiaryEntry, Letter } from '../store';

// jest.mock은 맨 위로 끌어올려진다
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const letter = (id: string, text: string, createdAt: string, arriveAt: string, extra: Partial<Letter> = {}): Letter => ({
  id,
  text,
  createdAt,
  arriveAt,
  read: false,
  announced: false,
  ...extra,
});

describe('data_export', () => {
  const now = new Date(2026, 11, 8, 12, 0);
  const diary: DiaryEntry[] = [
    { id: 'b', text: '두 번째 일기', createdAt: new Date(2026, 11, 8, 9, 5).toISOString() },
    { id: 'a', text: '첫 일기', createdAt: new Date(2026, 11, 1, 21, 30).toISOString() },
  ];
  const letters = [
    letter('1', '도착한 문자 내용', new Date(2025, 11, 8).toISOString(), new Date(2026, 11, 8, 9).toISOString()),
    letter('2', '아직 비밀인 내용', new Date(2026, 11, 8).toISOString(), new Date(2027, 11, 8, 9).toISOString()),
    letter('g', '개통 안내 내용', new Date(2026, 11, 1).toISOString(), new Date(2026, 11, 1).toISOString(), { from: 'guide' }),
  ];
  const text = buildExportText(diary, letters, now);

  test('일기는 오래된 것부터 날짜·시각과 함께 들어간다', () => {
    expect(text).toContain('[일기] 2편');
    expect(text.indexOf('첫 일기')).toBeLessThan(text.indexOf('두 번째 일기'));
    expect(text).toContain('2026.12.01 21:30\n첫 일기');
  });

  test('도착한 문자는 내용이, 도착 전 문자는 날짜만 들어간다', () => {
    expect(text).toContain('[도착한 문자] 1통');
    expect(text).toContain('2025.12.08에 보냄 · 2026.12.08 도착\n도착한 문자 내용');
    expect(text).toContain('2026.12.08에 보냄 · 2027.12.08 도착 예정');
    expect(text).not.toContain('아직 비밀인 내용');
  });

  test('개통 안내 문자는 넣지 않는다', () => {
    expect(text).not.toContain('개통 안내 내용');
  });

  test('파일 이름에 날짜', () => {
    expect(exportFileName(now)).toBe('80byte-diary-20261208.txt');
  });
});
