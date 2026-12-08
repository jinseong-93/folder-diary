// 요즘 키보드로 친 글을 80바이트 문자에 맞춘다: 쓸 수 없는 글자(요즘 이모지 등)는 빼고, 80바이트를 넘는 뒷부분은 자른다.
import { charBytes, MAX_BYTES } from '../text/measure';

export function fitTyped(text: string): string {
  let out = '';
  let bytes = 0;
  for (const ch of text.replace(/\n/g, ' ')) {
    const b = charBytes(ch);
    if (b === undefined) continue;
    if (bytes + b > MAX_BYTES) break;
    out += ch;
    bytes += b;
  }
  return out;
}
