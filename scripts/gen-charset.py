# 입력할 수 있는 글자 표를 만든다: CP949(EUC-KR 계열)로 표현되고 갈무리7에 그림이 있는 글자.
# 결과: src/text/charset.generated.ts (글자별 바이트 수와 글꼴 폭)
# 실행: python3 scripts/gen-charset.py
from collections import defaultdict
from pathlib import Path

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
font = TTFont(ROOT / "node_modules/galmuri/dist/Galmuri7.ttf")
cmap = font.getBestCmap()
hmtx = font["hmtx"]
UNIT = 100  # 글꼴 1픽셀 = 100 단위 (unitsPerEm 800, 한글 폭 800 = 8픽셀)


def width(ch):
    w = hmtx[cmap[ord(ch)]][0]
    assert w % UNIT == 0, (ch, w)
    return w // UNIT


# 1바이트: 띄어쓰기와 출력 가능한 ASCII
ascii_chars = [chr(c) for c in range(0x20, 0x7F) if c in cmap]
# 2바이트 한글 완성형 11,172자: 모두 CP949에 있고 갈무리7 폭은 8로 같아야 한다
hangul_missing = [c for c in range(0xAC00, 0xD7A4) if c not in cmap]
assert not hangul_missing, len(hangul_missing)
assert all(width(chr(c)) == 8 for c in range(0xAC00, 0xD7A4))
# 2바이트 기호·자모·영문 전각 등: CP949 2바이트 영역에서 한자(0xCA~0xFD 첫 바이트)는 뺀다
wide = set()
for b1 in range(0x81, 0xFF):
    if 0xCA <= b1 <= 0xFD:
        continue
    for b2 in range(0x41, 0xFF):
        try:
            ch = bytes([b1, b2]).decode("cp949")
        except UnicodeDecodeError:
            continue
        if len(ch) == 1 and not (0xAC00 <= ord(ch) <= 0xD7A3) and ord(ch) in cmap:
            wide.add(ch)

by_width = defaultdict(list)
for ch in sorted(wide):
    by_width[width(ch)].append(ch)

lines = [
    "// 자동 생성 파일. 직접 고치지 말고 scripts/gen-charset.py를 실행한다.",
    "// 1바이트 글자(ASCII)와 2바이트 글자(CP949, 한글 완성형 제외)의 갈무리7 폭(글꼴 픽셀).",
    "",
    "export const ASCII_WIDTHS: Record<string, number> = " + "{"
    + ", ".join(f"{repr(c) if c != chr(39) else repr(c)}: {width(c)}" for c in ascii_chars) + "};",
    "",
    "/** 폭별 2바이트 글자 묶음. 한글 완성형(가~힣, 폭 8)은 범위로 따로 처리한다. */",
    "export const WIDE_BY_WIDTH: Record<number, string> = {",
]
for w in sorted(by_width):
    s = "".join(by_width[w]).replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")
    lines.append(f"  {w}: `{s}`,")
lines.append("};")
(ROOT / "src/text/charset.generated.ts").write_text("\n".join(lines) + "\n", encoding="utf-8")
print("ascii", len(ascii_chars), "wide", len(wide), {w: len(v) for w, v in by_width.items()})
