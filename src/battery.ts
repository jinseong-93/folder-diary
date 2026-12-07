// 실제 배터리 잔량(0~1, 모르면 -1). 웹 빌드에서는 expo-battery의 리스너가 없어 앱이 멈추므로 아이폰에서만 읽는다.
import { useBatteryLevel } from 'expo-battery';
import { Platform } from 'react-native';

const unknown = () => -1;

export const useBattery: () => number = Platform.OS === 'web' ? unknown : useBatteryLevel;
