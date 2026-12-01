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

/** 폭 maxWidth(글꼴 픽셀) 안에 들어가게 글자 단위로 줄을 나눈다. 당시 폰처럼 단어가 아니라 글자에서 끊는다. */
export function wrapText(text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  let w = 0;
  for (const ch of text) {
    const cw = charWidth(ch) ?? 8;
    if (w + cw > maxWidth && line) {
      lines.push(line);
      line = '';
      w = 0;
      if (ch === ' ') continue; // 줄 첫머리 띄어쓰기는 버린다
    }
    line += ch;
    w += cw;
  }
  lines.push(line);
  return lines;
}
