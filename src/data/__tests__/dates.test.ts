// 도착일 계산: 아침 9시, 달 끝·윤년·해 넘김, 직접 지정 검사.
import { arrivalFor, fullDate, monthCells, parseArrival } from '../dates';

const at = (y: number, m: number, d: number, h = 23) => new Date(y, m - 1, d, h, 0);
const show = (d: Date) => `${fullDate(d)} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;

describe('arrival_dates', () => {
  test('보낸 시각과 상관없이 그날 아침 9시', () => {
    expect(show(arrivalFor('week', at(2026, 12, 7, 23)))).toBe('2026.12.14 9:00');
    expect(show(arrivalFor('week', at(2026, 12, 7, 0)))).toBe('2026.12.14 9:00');
  });

  test('1주·100일은 해를 넘긴다', () => {
    expect(fullDate(arrivalFor('week', at(2026, 12, 28)))).toBe('2027.01.04');
    expect(fullDate(arrivalFor('days100', at(2026, 12, 7)))).toBe('2027.03.17');
  });

  test('1개월: 다음 달에 없는 날이면 그 달 마지막 날', () => {
    expect(fullDate(arrivalFor('month', at(2027, 1, 31)))).toBe('2027.02.28');
    expect(fullDate(arrivalFor('month', at(2028, 1, 31)))).toBe('2028.02.29');
    expect(fullDate(arrivalFor('month', at(2026, 12, 15)))).toBe('2027.01.15');
  });

  test('1년: 2월 29일은 다음 해 2월 28일', () => {
    expect(fullDate(arrivalFor('year', at(2028, 2, 29)))).toBe('2029.02.28');
    expect(fullDate(arrivalFor('year', at(2026, 12, 7)))).toBe('2027.12.07');
  });

  test('서머타임이 바뀌는 날 너머로 보내도 9시', () => {
    // 미국·유럽 시간대로 돌리면 3월·11월 시간 변경을 지난다 (TZ=America/New_York npx jest dates)
    expect(arrivalFor('week', at(2027, 3, 10)).getHours()).toBe(9);
    expect(arrivalFor('week', at(2027, 10, 30)).getHours()).toBe(9);
  });

  test('직접 지정: 없는 날·지난 날·너무 먼 날은 막는다', () => {
    const now = at(2026, 12, 7);
    expect(parseArrival('20261208', now)).toMatchObject({ ok: true });
    expect(parseArrival('20261207', now)).toEqual({ ok: false, reason: 'past' });
    expect(parseArrival('20270229', now)).toEqual({ ok: false, reason: 'invalid' });
    expect(parseArrival('20280229', now)).toMatchObject({ ok: true });
    expect(parseArrival('20271301', now)).toEqual({ ok: false, reason: 'invalid' });
    expect(parseArrival('21000101', now)).toEqual({ ok: false, reason: 'far' });
    const r = parseArrival('20270315', now);
    expect(r.ok && show(r.date)).toBe('2027.03.15 9:00');
  });
});

describe('diary_calendar', () => {
  test('2026년 12월: 1일은 화요일, 31일은 다섯째 주 목요일', () => {
    const cells = monthCells(2026, 11);
    expect(cells).toHaveLength(31);
    expect(cells[0]).toEqual({ day: 1, col: 2, row: 0 });
    expect(cells[30]).toEqual({ day: 31, col: 4, row: 4 });
  });

  test('6주가 필요한 달도 격자 안 (2026년 8월), 윤년 2월', () => {
    expect(Math.max(...monthCells(2026, 7).map((c) => c.row))).toBe(5);
    expect(monthCells(2028, 1)).toHaveLength(29);
  });
});
