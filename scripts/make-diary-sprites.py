# 일기장용 1비트 그림을 1x 격자에 직접 찍는다: 저장 연출의 수첩, 달력의 작은 숫자(3×5).
# 결과: src/lcd/diarySprites.generated.ts, design/pixel/diary-sprites@8x.png (검토용 미리보기)
# 'X' = 액정 글자색. 흑백 액정이라 덩어리와 외곽선만 쓴다.
# 실행: python3 scripts/make-diary-sprites.py
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
INK = (0x34, 0x42, 0x0E)
LCD = (0xDC, 0xE1, 0x88)

# 스프링 수첩 (빈 쪽). 저장 연출에서 줄을 한 줄씩 그어 채운다 (줄은 코드에서 그림)
NOTEBOOK = """
.X..X..X..X..X.
XXXXXXXXXXXXXXX
X.............X
X.............X
X.............X
X.............X
X.............X
X.............X
X.............X
X.............X
X.............X
X.............X
X.............X
X.............X
XXXXXXXXXXXXXXX
"""

TINY = {
    "0": ["XXX", "X.X", "X.X", "X.X", "XXX"],
    "1": [".X.", "XX.", ".X.", ".X.", "XXX"],
    "2": ["XXX", "..X", "XXX", "X..", "XXX"],
    "3": ["XXX", "..X", ".XX", "..X", "XXX"],
    "4": ["X.X", "X.X", "XXX", "..X", "..X"],
    "5": ["XXX", "X..", "XXX", "..X", "XXX"],
    "6": ["XXX", "X..", "XXX", "X.X", "XXX"],
    "7": ["XXX", "..X", ".X.", ".X.", ".X."],
    "8": ["XXX", "X.X", "XXX", "X.X", "XXX"],
    "9": ["XXX", "X.X", "XXX", "..X", "XXX"],
}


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


def sprite(rows):
    assert all(len(r) == len(rows[0]) for r in rows)
    return {"w": len(rows[0]), "h": len(rows), "runs": runs(rows)}


notebook_rows = NOTEBOOK.strip("\n").split("\n")
data = {"notebook": sprite(notebook_rows)}
tiny = {d: sprite(r) for d, r in TINY.items()}

previews = [notebook_rows] + list(TINY.values())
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
im.resize((sw * 8, sh * 8), Image.NEAREST).save(ROOT / "design/pixel/diary-sprites@8x.png")

ts = [
    "// 자동 생성 파일. 직접 고치지 말고 scripts/make-diary-sprites.py를 실행한다.",
    "import type { Sprite } from './sprites.generated';",
    "",
    "export const NOTEBOOK: Sprite = " + json.dumps(data["notebook"]) + ";",
    "",
    "/** 달력의 작은 숫자 (3×5) */",
    "export const TINY_DIGIT: Record<string, Sprite> = " + json.dumps(tiny) + ";",
    "",
]
(ROOT / "src/lcd/diarySprites.generated.ts").write_text("\n".join(ts), encoding="utf-8")
print("notebook", data["notebook"]["w"], data["notebook"]["h"], "tiny", len(tiny))
