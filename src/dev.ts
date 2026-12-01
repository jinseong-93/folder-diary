// 개발용 연결: 준비 단계 기기 시험 화면(R3)을 연다. 0단계 판정 뒤 지운다.
import { createContext } from 'react';

export const DevContext = createContext<{ openRiskTest: () => void }>({ openRiskTest: () => {} });
