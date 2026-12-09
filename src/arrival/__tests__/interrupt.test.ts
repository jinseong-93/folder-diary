// 시간이 지나면 스스로 화면을 바꾸는 화면 위에는 "새 메시지"가 끼어들지 않는지 (일기 저장 중 도착이 지워지던 문제, 2026-12-09)
import fs from 'fs';
import path from 'path';
import { DONT_INTERRUPT } from '../interrupt';

const SCREENS_DIR = path.join(__dirname, '../../screens');

// screens/index.tsx의 "이름: 부품" 표에서 파일 이름 → 화면 이름
function screenNames(): Record<string, string> {
  const index = fs.readFileSync(path.join(SCREENS_DIR, 'index.tsx'), 'utf8');
  const imports = Object.fromEntries([...index.matchAll(/import (\w+) from '\.\/(\w+)'/g)].map((m) => [m[1], m[2]]));
  const out: Record<string, string> = {};
  for (const m of index.matchAll(/^\s+(\w+): (\w+),$/gm)) if (imports[m[2]]) out[imports[m[2]]] = m[1];
  return out;
}

// setTimeout이 nav를 부르거나, nav를 부르는 함수를 부르면 "스스로 화면을 바꾸는 화면"
function changesScreenByTimer(src: string): boolean {
  const navFns = new Set([...src.matchAll(/const (\w+) = \([^)]*\) =>[^\n]*\bnav\./g)].map((m) => m[1]));
  return [...src.matchAll(/setTimeout\(([^,]+),/g)].some((m) => /\bnav\./.test(m[1]) || navFns.has(m[1].trim()));
}

test('스스로 화면을 바꾸는 화면은 모두 DONT_INTERRUPT에 있다', () => {
  const names = screenNames();
  const timed = Object.entries(names)
    .filter(([file]) => changesScreenByTimer(fs.readFileSync(path.join(SCREENS_DIR, `${file}.tsx`), 'utf8')))
    .map(([, name]) => name);
  expect(timed.sort()).toEqual(['diarySaved', 'done', 'sending']);
  for (const name of timed) expect(DONT_INTERRUPT.has(name)).toBe(true);
});
