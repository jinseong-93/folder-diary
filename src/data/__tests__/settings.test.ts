// data_save_load(설정): 설정이 저장되고 다시 켜도 그대로, 예전 키보드 설정도 이어받는다.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, getSettings, loadSettings, resetSettingsForTest, setSetting, SETTINGS_KEY } from '../settings';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const flush = () => new Promise((r) => setTimeout(r, 0));

beforeEach(async () => {
  await AsyncStorage.clear();
  resetSettingsForTest();
});

describe('data_save_load 설정', () => {
  test('처음에는 기본값', async () => {
    await loadSettings();
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  test('바꾼 값이 다시 켜도 남는다', async () => {
    setSetting('notify', false);
    setSetting('ringtone', 2);
    await flush();
    resetSettingsForTest();
    await loadSettings();
    expect(getSettings()).toMatchObject({ notify: false, ringtone: 2, keyboard: 'keypad' });
  });

  test('예전에 따로 저장한 키보드 설정을 이어받는다', async () => {
    await AsyncStorage.setItem('keyboard.v1', 'modern');
    await loadSettings();
    expect(getSettings().keyboard).toBe('modern');
  });

  test('저장된 값이 깨져 있으면 기본값', async () => {
    await AsyncStorage.setItem(SETTINGS_KEY, '{깨짐');
    await loadSettings();
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
  });
});
