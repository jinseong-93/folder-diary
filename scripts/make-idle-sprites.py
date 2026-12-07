# 대기화면용 1비트 그림을 1x 격자에 직접 찍는다: 상단 표시줄 아이콘(안테나, 배터리 4단계, 알람)과 큰 시계 숫자.
# 결과: src/lcd/idleSprites.generated.ts, design/pixel/idle-sprites@8x.png (검토용 미리보기)
# 'X' = 액정 글자색, '.' = 비움. 흑백 액정이라 그림자·음영 없이 덩어리와 외곽선만 쓴다.
# 실행: python3 scripts/make-idle-sprites.py
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
INK = (0x34, 0x42, 0x0E)
LCD = (0xDC, 0xE1, 0x88)

# 안테나: 왼쪽 안테나 + 높아지는 막대 4개 (늘 가득. 실제 신호와는 상관없는 장식)
ANTENNA = """
XXXXX.......X
.XXX......X.X
..X.....X.X.X
..X.....X.X.X
..X...X.X.X.X
..X.X.X.X.X.X
..X.X.X.X.X.X
"""

# 알람(종): 아직 도착하지 않은 문자가 있으면 표시
ALARM = """
.X...X.
..XXX..
.XX.XX.
X..X..X
X..XX.X
.X...X.
..XXX..
"""


def battery(level):
    # 몸통 11칸 + 오른쪽 꼭지. 막대 3칸(level개 채움)
    rows = [list("XXXXXXXXXXX."), list("X.........X."), list("X.........XX"), list("X.........XX"), list("X.........XX"), list("X.........X."), list("XXXXXXXXXXX.")]
    for b in range(level):
        for y in (2, 3, 4):
            for x in (2 + b * 3, 3 + b * 3):
                rows[y][x] = "X"
    return "\n".join("".join(r) for r in rows)


# 큰 시계 숫자: 가로 9 × 세로 15, 획 두께 2. 당시 대기화면의 세그먼트 숫자처럼 모서리를 깎는다.
W, H, T = 9, 15, 2
MID = H // 2  # 가운데 가로획 윗줄


def segment_digit(segs):
    g = [["." for _ in range(W)] for _ in range(H)]

    def fill(x0, y0, x1, y1):
        for y in range(y0, y1):
            for x in range(x0, x1):
                g[y][x] = "X"

    if "a" in segs:
        fill(1, 0, W - 1, T)
    if "g" in segs:
        fill(1, MID - 1, W - 1, MID + 1)
    if "d" in segs:
        fill(1, H - T, W - 1, H)
    if "f" in segs:
        fill(0, 1, T, MID)
    if "b" in segs:
        fill(W - T, 1, W, MID)
    if "e" in segs:
        fill(0, MID, T, H - 1)
    if "c" in segs:
        fill(W - T, MID, W, H - 1)
    return "\n".join("".join(r) for r in g)


SEGS = {"0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg"}
DIGITS = {d: segment_digit(s) for d, s in SEGS.items()}


def parse(art):
    rows = art.strip("\n").split("\n")
    w = max(len(r) for r in rows)
    assert all(len(r) == w for r in rows), [len(r) for r in rows]
    return rows


def runs(rows):
    out = []
    for y, row in enumerate(rows):
        x = 0
        while x < len(row):
            if row[x] == "X":
                s = x
                while x < len(row) and row[x] == "X":
                    x += 1
                out.append([s, y, x - s])
            else:
                x += 1
    return out


def sprite(art):
    rows = parse(art)
    return {"w": len(rows[0]), "h": len(rows), "runs": runs(rows)}, rows


status = {"antenna": ANTENNA, "alarm": ALARM, **{f"battery{n}": battery(n) for n in range(4)}}
data_status, data_digits, previews = {}, {}, []
for name, art in status.items():
    data_status[name], rows = sprite(art)
    previews.append(rows)
for d, art in DIGITS.items():
    data_digits[d], rows = sprite(art)
    previews.append(rows)

# 미리보기: 한 줄로 늘어놓고 8배
pad = 2
sw = sum(len(r[0]) + pad for r in previews) + pad
sh = max(len(r) for r in previews) + pad * 2
im = Image.new("RGB", (sw, sh), LCD)
x = pad
for rows in previews:
    for yy, row in enumerate(rows):
        for xx, ch in enumerate(row):
            if ch == "X":
                im.putpixel((x + xx, pad + yy), INK)
    x += len(rows[0]) + pad
im.resize((sw * 8, sh * 8), Image.NEAREST).save(ROOT / "design/pixel/idle-sprites@8x.png")

ts = [
    "// 자동 생성 파일. 직접 고치지 말고 scripts/make-idle-sprites.py를 실행한다.",
    "import type { Sprite } from './sprites.generated';",
    "",
    "export const STATUS_ICON: Record<'antenna' | 'alarm' | 'battery0' | 'battery1' | 'battery2' | 'battery3', Sprite> = " + json.dumps(data_status) + ";",
    "",
    "/** 큰 시계 숫자 (9×15) */",
    "export const CLOCK_DIGIT: Record<string, Sprite> = " + json.dumps(data_digits) + ";",
    "",
]
(ROOT / "src/lcd/idleSprites.generated.ts").write_text("\n".join(ts), encoding="utf-8")
print({k: (v["w"], v["h"]) for k, v in data_status.items()}, "digits", (W, H))
