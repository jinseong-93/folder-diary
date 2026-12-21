// 닫힌 폰 바깥 액정이 글자 크기 두 단계 모두에서 시계("오후 10:01")와 날짜 두 줄을 담는지 검사한다.
import { LCD, LCD_GRIDS } from '../layout';
import { OUTER_LCD } from '../fold.generated';

// 아이폰 미니는 폰 8배. 바깥 액정 도트 크기는 안쪽 액정과 같다(Phone.tsx의 lcdPx 계산과 같은 식).
// 2026-12-21 액정 글자 도트를 9px로 키우자 바깥 액정 폭이 40칸으로 줄어 시계가 "오후 10:…"로 잘렸다.
const K = 8;
describe('outer_lcd_fits', () => {
  for (const [size, g] of Object.entries(LCD_GRIDS)) {
    it(`${size}: 46칸 × 20칸 이상`, () => {
      const lcdPx = Math.floor(Math.min((LCD.w * K) / g.w, (LCD.h * K) / g.h));
      expect(Math.floor((OUTER_LCD.w * K) / lcdPx)).toBeGreaterThanOrEqual(46);
      expect(Math.floor((OUTER_LCD.h * K) / lcdPx)).toBeGreaterThanOrEqual(20);
    });
  }
});
