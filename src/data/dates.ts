// 미래 문자 도착일 계산과 날짜 표시. 도착 시각은 그날 아침 9시(기기 시간대).

export const ARRIVE_HOUR = 9;

export type ArrivalChoice = 'week' | 'month' | 'days100' | 'year';

/** 그 날(기기 시간대) 아침 9시. 시간대·서머타임이 바뀌어도 그 지역의 9시가 된다. */
export function atArrivalHour(y: number, m: number, d: number) {
  return new Date(y, m, d, ARRIVE_HOUR, 0, 0, 0);
}

/** 그 달의 마지막 날 (m은 0부터) */
export function daysInMonth(y: number, m: number) {
  return new Date(y, m + 1, 0).getDate();
}

/** 달력 격자: 각 날이 놓이는 칸(col 0=일요일)과 주(row) */
export function monthCells(y: number, m: number) {
  const first = new Date(y, m, 1).getDay();
  return Array.from({ length: daysInMonth(y, m) }, (_, i) => ({ day: i + 1, col: (first + i) % 7, row: Math.floor((first + i) / 7) }));
}

/** 몇 달 뒤 같은 날. 그 달에 없는 날이면 그 달 마지막 날(1월 31일 → 2월 28·29일). */
function addMonths(y: number, m: number, d: number, months: number) {
  const total = y * 12 + m + months;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  return { y: ny, m: nm, d: Math.min(d, daysInMonth(ny, nm)) };
}

/** 고른 선택지의 도착 시각. 보낸 날 기준 날짜를 더하고 아침 9시로 맞춘다. */
export function arrivalFor(choice: ArrivalChoice, now: Date): Date {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  switch (choice) {
    case 'week':
      return atArrivalHour(y, m, d + 7);
    case 'days100':
      return atArrivalHour(y, m, d + 100);
    case 'month': {
      const t = addMonths(y, m, d, 1);
      return atArrivalHour(t.y, t.m, t.d);
    }
    case 'year': {
      const t = addMonths(y, m, d, 12);
      return atArrivalHour(t.y, t.m, t.d);
    }
  }
}

/** 직접 지정할 수 있는 가장 이른 날: 내일 */
export function tomorrow(now: Date) {
  return atArrivalHour(now.getFullYear(), now.getMonth(), now.getDate() + 1);
}

export const MAX_YEAR = 2099;

export type DateCheck = { ok: true; date: Date } | { ok: false; reason: 'invalid' | 'past' | 'far' };

/** 숫자 8자리(YYYYMMDD)를 도착 시각으로. 없는 날, 내일보다 이른 날, 너무 먼 날은 막는다. */
export function parseArrival(digits: string, now: Date): DateCheck {
  if (!/^\d{8}$/.test(digits)) return { ok: false, reason: 'invalid' };
  const y = Number(digits.slice(0, 4));
  const m = Number(digits.slice(4, 6)) - 1;
  const d = Number(digits.slice(6, 8));
  if (m < 0 || m > 11 || d < 1 || d > daysInMonth(y, m)) return { ok: false, reason: 'invalid' };
  if (y > MAX_YEAR) return { ok: false, reason: 'far' };
  const date = atArrivalHour(y, m, d);
  if (date.getTime() < tomorrow(now).getTime()) return { ok: false, reason: 'past' };
  return { ok: true, date };
}

const p2 = (n: number) => String(n).padStart(2, '0');

/** 2026.12.14 */
export function fullDate(at: Date | string) {
  const d = new Date(at);
  return `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())}`;
}

/** 20261214 (직접 지정 입력칸의 처음 값) */
export function dateDigits(at: Date) {
  return fullDate(at).replace(/\./g, '');
}

/** 목록 표시용: 12/01 21:03 */
export function shortDate(iso: string) {
  const d = new Date(iso);
  return `${p2(d.getMonth() + 1)}/${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}
