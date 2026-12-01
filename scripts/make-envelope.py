# 전송 연출용 편지봉투 픽셀 그림(1비트, 액정 글자색 하나)을 1x 격자에 직접 찍는다.
# 결과: src/lcd/sprites.generated.ts (가로 연속 픽셀 묶음), design/pixel/envelope-frames@8x.png (검토용 미리보기)
# 'X' = 글자색, '.' = 비움. 당시 흑백 액정 아이콘처럼 그림자 없이 선만 쓴다.
# 실행: python3 scripts/make-envelope.py
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
INK = (0x34, 0x42, 0x0E)
LCD = (0xDC, 0xE1, 0x88)

# 1) 덮개가 위로 열린 봉투 (편지를 넣는 순간)
OPEN = """
.......X.......
......X.X......
.....X...X.....
....X.....X....
...X.......X...
..X.........X..
.X...........X.
XXXXXXXXXXXXXXX
X.............X
X.............X
X.............X
X.............X
X.............X
X.............X
XXXXXXXXXXXXXXX
"""

# 2) 덮개를 닫은 봉투 (날아가는 동안에도 이 그림)
CLOSED = """
...............
...............
...............
...............
...............
...............
...............
XXXXXXXXXXXXXXX
XX...........XX
X.X.........X.X
X..X.......X..X
X...X.....X...X
X....X...X....X
X.....XXX.....X
XXXXXXXXXXXXXXX
"""

FRAMES = {"open": OPEN, "closed": CLOSED}


def parse(art):
    rows = [r for r in art.strip("\n").split("\n")]
    w = max(len(r) for r in rows)
    assert all(len(r) == w for r in rows), [len(r) for r in rows]
    return rows


def runs(rows):
    out = []
    for y, row in enumerate(rows):
        x = 0
        while x < len(row):
            if row[x] in "X:":
                start = x
                while x < len(row) and row[x] in "X:" and row[x] == row[start]:
                    x += 1
                out.append([start, y, x - start])
            else:
                x += 1
    return out


data = {}
preview = []
for name, art in FRAMES.items():
    rows = parse(art)
    data[name] = {"w": len(rows[0]), "h": len(rows), "runs": runs(rows)}
    im = Image.new("RGB", (len(rows[0]) + 2, len(rows) + 2), LCD)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in "X:":
                im.putpixel((x + 1, y + 1), INK)
    preview.append(im)

sheet = Image.new("RGB", (sum(p.width for p in preview) + 2 * len(preview), max(p.height for p in preview)), (0xE3, 0xCB, 0xB3))
x = 0
for p in preview:
    sheet.paste(p, (x, 0))
    x += p.width + 2
sheet.resize((sheet.width * 8, sheet.height * 8), Image.NEAREST).save(ROOT / "design/pixel/envelope-frames@8x.png")

ts = [
    "// 자동 생성 파일. 직접 고치지 말고 scripts/make-envelope.py를 실행한다.",
    "// 1비트 스프라이트: runs는 [x, y, 길이] 가로 연속 픽셀 묶음 (1x 칸 단위).",
    "",
    "export type Sprite = { w: number; h: number; runs: [number, number, number][] };",
    "",
    "export const ENVELOPE: Record<'open' | 'closed', Sprite> = " + json.dumps(data) + ";",
    "",
]
(ROOT / "src/lcd/sprites.generated.ts").write_text("\n".join(ts), encoding="utf-8")
print({k: (v["w"], v["h"], len(v["runs"])) for k, v in data.items()})
