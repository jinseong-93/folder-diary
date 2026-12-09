// 글자별 바이트 수(옛 문자 기준, CP949)와 갈무리7 폭(글꼴 픽셀)을 잰다.
import { ASCII_WIDTHS, WIDE_BY_WIDTH } from './charset.generated';

export const MAX_BYTES = 80;

const WIDE_WIDTH = new Map<string, number>();
for (const [w, chars] of Object.entries(WIDE_BY_WIDTH)) {
  for (const ch of chars) WIDE_WIDTH.set(ch, Number(w));
}

const isHangulSyllable = (ch: string) => {
  const c = ch.codePointAt(0)!;
  return c >= 0xac00 && c <= 0xd7a3;
};

/** 글꼴 픽셀 폭. 입력할 수 없는 글자면 undefined. */
export function charWidth(ch: string): number | undefined {
  if (ch in ASCII_WIDTHS) return ASCII_WIDTHS[ch];
  if (isHangulSyllable(ch)) return 8;
  return WIDE_WIDTH.get(ch);
}

/** 바이트 수: ASCII 1, 그 밖의 허용 글자 2. 입력할 수 없는 글자면 undefined. */
export function charBytes(ch: string): 1 | 2 | undefined {
  if (ch in ASCII_WIDTHS) return 1;
  if (isHangulSyllable(ch) || WIDE_WIDTH.has(ch)) return 2;
  return undefined;
}

export const isAllowedChar = (ch: string) => charBytes(ch) !== undefined;

/** 문자열 바이트 수. 허용되지 않는 글자가 섞여 있으면 undefined. */
export function textBytes(text: string): number | undefined {
  let n = 0;
  for (const ch of text) {
    const b = charBytes(ch);
    if (b === undefined) return undefined;
    n += b;
  }
  return n;
}

export function textWidth(text: string): number {
  let w = 0;
  for (const ch of text) w += charWidth(ch) ?? 8;
  return w;
}

export type Caret = { line: number; x: number };

/**
 * 폭 maxWidth(글꼴 픽셀) 안에 들어가게 글자 단위로 줄을 나눈다. 당시 폰처럼 단어가 아니라 글자에서 끊는다.
 * caret[i]는 i번째 글자 앞 커서 자리, caret[글자 수]는 끝 자리. 끝 자리가 줄 끝에 꽉 차면 다음 줄 첫머리.
 */
export function layoutText(text: string, maxWidth: number): { lines: string[]; caret: Caret[] } {
  const lines: string[] = [];
  const caret: Caret[] = [];
  let line = '';
  let w = 0;
  for (const ch of text) {
    const cw = charWidth(ch) ?? 8;
    if (w + cw > maxWidth && line) {
      lines.push(line);
      line = '';
      w = 0;
      if (ch === ' ') {
        // 줄 첫머리 띄어쓰기는 그리지 않는다
        caret.push({ line: lines.length, x: 0 });
        continue;
      }
    }
    caret.push({ line: lines.length, x: w });
    line += ch;
    w += cw;
  }
  lines.push(line);
  caret.push(w + 1 > maxWidth ? { line: lines.length, x: 0 } : { line: lines.length - 1, x: w });
  return { lines, caret };
}

/**
 * 읽기 화면용 줄 나누기. 쓰는 중(layoutText)과 달리 띄어쓰기에서 끊어 낱말이 갈라지지 않게 한다.
 * 한 줄보다 긴 낱말만 글자에서 끊는다.
 */
export function wrapText(text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const joined = line ? `${line} ${word}` : word;
    if (textWidth(joined) <= maxWidth) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    const parts = layoutText(word, maxWidth).lines;
    lines.push(...parts.slice(0, -1));
    line = parts[parts.length - 1];
  }
  lines.push(line);
  return lines;
}

/** 한 줄 위·아래에서 가로 위치가 가장 가까운 커서 자리. 없으면 -1. */
export function caretOnLine(caret: Caret[], from: number, dLine: number): number {
  const target = caret[from].line + dLine;
  let best = -1;
  caret.forEach((c, i) => {
    if (c.line !== target) return;
    if (best === -1 || Math.abs(c.x - caret[from].x) < Math.abs(caret[best].x - caret[from].x)) best = i;
  });
  return best;
}

/** 한 줄 폭에 맞게 자르고 넘치면 ‥ 를 붙인다 (목록 한 줄 미리보기) */
export function clipText(text: string, width: number) {
  if (textWidth(text) <= width) return text;
  const dots = charWidth('‥') ?? 8;
  let out = '';
  let w = 0;
  for (const ch of text) {
    const cw = charWidth(ch) ?? 8;
    if (w + cw + dots > width) break;
    out += ch;
    w += cw;
  }
  return out + '‥';
}
