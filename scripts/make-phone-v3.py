# 새 폰 그림(v3): Gemini로 뽑은 폰(design/source/gemini-phone-v3.webp)을 도트 격자로 정리해 앱에서 쓸 1x 그림과 좌표를 만든다.
# 1) 도트 격자(약 10px)의 가운데 색을 읽어 98×199 도트로 되돌린다 (압축 번짐 제거)
# 2) 비슷한 색을 묶고, 배경을 앱 배경색 하나로 맞춘다
# 3) 워터마크와 5번 키 옆 잡티를 지운다
# 4) 아이폰 미니에서 12배가 되도록 그림 없는 가로줄 4개를 빼고 몸체만 잘라 86×182 도트로 만든다
# 5) 액정·키 좌표를 찾아 src/phone/layout.generated.ts, scripts/layout.json으로 쓴다
# 결과: design/pixel/phone-open-v3@1x.png (1도트 = 1칸), @8x 미리보기
# 실행: python3 scripts/make-phone-v3.py
import json
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "design/source/gemini-phone-v3.webp"
APP_BG = (0xE3, 0xCB, 0xB3)

# ── 1) 도트 격자 되돌리기 ────────────────────────────────
# 격자 간격·시작점은 경계(색이 바뀌는 곳)가 가장 많이 겹치는 값을 찾아 정했다 (가로 10.02, 세로 10.0)
PX, PHX, PY, PHY = 10.02, 2.5, 10.0, 9.0
im = np.asarray(Image.open(SRC).convert("RGB")).astype(int)
H, W, _ = im.shape
nx, ny = int((W - PHX) // PX), int((H - PHY) // PY)
art = np.zeros((ny, nx, 3), int)
for j in range(ny):
    for i in range(nx):
        cx, cy = PHX + (i + 0.5) * PX, PHY + (j + 0.5) * PY
        block = im[int(cy) - 2 : int(cy) + 3, int(cx) - 2 : int(cx) + 3].reshape(-1, 3)
        art[j, i] = np.median(block, axis=0)

# ── 2) 비슷한 색 묶기 ────────────────────────────────────
flat = [tuple(c) for c in art.reshape(-1, 3)]
groups = []
for c, n in Counter(flat).most_common():
    for g in groups:
        if sum(abs(a - b) for a, b in zip(c, g[0])) < 18:
            g[1].append((c, n))
            break
    else:
        groups.append([c, [(c, n)]])
cmap = {}
for _, members in groups:
    tot = sum(n for _, n in members)
    mean = tuple(int(round(sum(c[k] * n for c, n in members) / tot)) for k in range(3))
    for c, _ in members:
        cmap[c] = mean
img = Image.new("RGB", (nx, ny))
px = img.load()
for j in range(ny):
    for i in range(nx):
        px[i, j] = cmap[tuple(art[j, i])]

BG = px[0, 0]
OUT = (0x25, 0x23, 0x30)
KEY_FACE = px[45, 136]  # 2번 키 바탕색


def flood_bg():
    """바깥 배경(가장자리와 이어진 배경색)을 앱 배경색으로"""
    seen = set()
    q = [(0, 0)]
    while q:
        x, y = q.pop()
        if (x, y) in seen or not (0 <= x < nx and 0 <= y < ny):
            continue
        c = px[x, y]
        if sum(abs(a - b) for a, b in zip(c, BG)) > 30:
            continue
        seen.add((x, y))
        px[x, y] = APP_BG
        q += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]


# ── 3) 손보기 ────────────────────────────────────────────
for y in range(186, ny):  # 오른쪽 아래 Gemini 워터마크(반짝이)
    for x in range(84, nx):
        px[x, y] = BG
for x0, x1 in ((39, 42), (53, 56)):  # 5번 키 숫자 양옆 잡티
    for y in range(145, 151):
        for x in range(x0, x1 + 1):
            if px[x, y] != OUT:
                px[x, y] = KEY_FACE
# 8번 키 아래에만 있는 어두운 띠(원본 그림의 그림자 얼룩)를 몸체 색으로
BODY = px[10, 153]  # 숫자 키 사이 몸체 색
for y in (164, 165):
    for x in range(37, 59):
        if 80 <= sum(px[x, y]) / 3 < 185:
            px[x, y] = BODY
flood_bg()

# ── 3-1) 숫자 다시 찍기 ─────────────────────────────────
# 뽑은 그림의 숫자는 8이 위가 트여 "ㅂ"처럼, *가 "+"처럼 보이고, 가운데 열은 숫자가 가운데라 키 글자 자리가 좁았다.
# 원래 숫자를 지우고, 같은 굵기(획 1도트, 4×5)의 숫자를 모든 키의 같은 자리(키 안쪽 왼쪽 끝 + 4도트)에 찍는다.
KEY_COLS = [(14, 34), (39, 59), (63, 83)]  # 숫자 키 안쪽(외곽선 안) 가로 범위
KEY_ROWS = [(132, 140), (144, 151), (155, 162), (166, 174)]  # 세로 범위
KEY_DIGITS = [["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], ["*", "0", "#"]]
GLYPHS = {
    "1": ["..#.", ".##.", "..#.", "..#.", ".###"],
    "2": ["###.", "...#", ".##.", "#...", "####"],
    "3": ["###.", "...#", ".##.", "...#", "###."],
    "4": ["#..#", "#..#", "####", "...#", "...#"],
    "5": ["####", "#...", "###.", "...#", "###."],
    "6": [".##.", "#...", "###.", "#..#", ".##."],
    "7": ["####", "...#", "..#.", ".#..", ".#.."],
    "8": [".##.", "#..#", ".##.", "#..#", ".##."],
    "9": [".##.", "#..#", ".###", "...#", ".##."],
    "0": [".##.", "#..#", "#..#", "#..#", ".##."],
    "*": ["#.#.#", ".###.", "#####", ".###.", "#.#.#"],
    "#": [".#.#.", "#####", ".#.#.", "#####", ".#.#."],
}
DIGIT_DX = 4
lum = lambda c: sum(c) / 3
for r, (y0, y1) in enumerate(KEY_ROWS):
    for c, (x0, x1) in enumerate(KEY_COLS):
        # 지우기: 키 바탕(양쪽 끝 2도트 테두리 빛·그림자는 남김)을 줄마다 한 색으로 다시 칠한다.
        # 밝은 색(가운데 열 키의 바탕)이 있으면 그 색으로 — 모든 키가 같은 밝은 바탕이 되어 숫자·글자가 잘 보인다.
        # 밝은 색이 없는 줄(아래 그림자 줄)은 그 줄에서 가장 흔한 색.
        for y in range(y0 + 1, y1):
            row = [px[x, y] for x in range(x0 + 2, x1 - 1)]
            bright = Counter(c for c in row if lum(c) >= 205).most_common(1)
            face = bright[0][0] if bright else Counter(row).most_common(1)[0][0]
            for x in range(x0 + 2, x1 - 1):
                px[x, y] = face
        # 찍기: 키 세로 가운데에 5줄
        g = GLYPHS[KEY_DIGITS[r][c]]
        top = y0 + (y1 - y0 + 1 - len(g)) // 2
        for yy, line in enumerate(g):
            for xx, v in enumerate(line):
                if v == "#":
                    px[x0 + DIGIT_DX + xx, top + yy] = OUT

# ── 4) 세로 줄이기와 자르기 ──────────────────────────────
# 위 줄과 완전히 같은 줄만 뺀다: 덮개 위쪽(22), 액정 안(45), 액정 테두리 아래(71), 방향키와 숫자 키 사이(130)
REMOVE = [22, 45, 71, 130]
for r in REMOVE:
    assert all(px[x, r] == px[x, r - 1] for x in range(nx)), f"{r}번째 줄이 위 줄과 달라 뺄 수 없다"
X0, X1, Y0, Y1 = 6, 91, 5, 190  # 몸체(외곽선 포함)
keep_rows = [y for y in range(Y0, Y1 + 1) if y not in REMOVE]
out = Image.new("RGB", (X1 - X0 + 1, len(keep_rows)))
op = out.load()
for ny_, y in enumerate(keep_rows):
    for x in range(X0, X1 + 1):
        op[x - X0, ny_] = px[x, y]
row_map = {y: i for i, y in enumerate(keep_rows)}


def ry(y):
    """원래 줄 번호 → 줄인 뒤 줄 번호 (빠진 줄이면 바로 아래 줄)"""
    while y not in row_map:
        y += 1
    return row_map[y]


# ── 4-0) 아랫부분 줄을 덮개(액정)로 옮기기 ───────────────────
# 문자 쓰는 사각형이 작다는 피드백(2026-12-09)으로, 몸체 쪽 비슷한 줄 7개를 빼고 그만큼 액정 가운데 줄을 늘린다.
# 폰 전체 높이(182)는 그대로라 아이폰 미니 12배도 그대로다.
# 빼는 줄(줄인 뒤 번호): 스피커와 액정 틀 사이(15), 나사(70), 경첩 밝은 줄·가운데 줄(80, 82),
# 몸체 윗부분(92), 방향키와 숫자 키 사이(121), 몸체 아래 둥근 끝(168)
MOVE_OUT = [15, 70, 80, 82, 92, 121, 168]
MOVE_IN_AT, MOVE_IN = 40, len(MOVE_OUT)  # 40줄(액정 가운데)을 7번 더 넣는다
src_rows = [[op[x, y] for x in range(out.width)] for y in range(out.height)]
order = []
for y in range(out.height):
    if y in MOVE_OUT:
        continue
    order.append(y)
    if y == MOVE_IN_AT:
        order += [y] * MOVE_IN
assert len(order) == out.height
for ny_, y in enumerate(order):
    for x in range(out.width):
        op[x, ny_] = src_rows[y][x]
moved = {}
for ny_, y in enumerate(order):
    moved.setdefault(y, ny_)


def ry(y, _first=ry):
    """원래 줄 번호 → 옮긴 뒤 줄 번호 (빠진 줄이면 바로 아래 줄)"""
    r = _first(y)
    while r not in moved:
        r += 1
    return moved[r]


# ── 4-1) 액정 테두리 얇게 ────────────────────────────────
# 뽑은 그림은 액정 둘레 회색 테두리가 3~4도트라 액정이 작아 보였다(2026-12-09 사용자 피드백).
# 테두리를 1도트로 줄이고 틀을 바깥으로 넓혀 액정 안쪽을 60×40 → 68×52도트로 키운다(4-0에서 늘린 7줄 포함).
# 가로 68은 아이폰 미니(12배)에서 액정 글자 한 칸이 8px가 되는 가장 작은 폭, 세로 52는 그 크기로 7줄(격자 100×76)이 들어가는 높이다.
C_BODY, C_FRAME_TOP, C_FRAME = (238, 230, 236), (167, 157, 178), (160, 149, 172)
C_BEZEL_TOP, C_BEZEL_L, C_BEZEL_R = (218, 212, 221), (216, 220, 223), (190, 199, 201)
C_LINE, C_SCREEN = (37, 35, 48), (200, 197, 94)
C_SHADE_TOP, C_SHADE_CORNER, C_SHADE_BOTTOM = (152, 151, 68), (159, 157, 74), (166, 164, 66)
FX0, FY0, FX1, FY1 = 6, 15, 79, 72  # 틀 (바깥 둘레, 네 모서리 한 칸은 비움)
# 예전 틀·테두리 자리를 먼저 몸체 색으로 덮는다. 아래쪽 밝은 칸(x 3~7, y 54~)은 그대로 둔다
for y in range(FY0, FY1 + 1):
    for x in range(FX0, FX1 + 1):
        op[x, y] = C_BODY
for y in range(FY0, FY1 + 1):
    for x in range(FX0, FX1 + 1):
        edge_x, edge_y = x in (FX0, FX1), y in (FY0, FY1)
        if edge_x and edge_y:
            continue  # 둥근 모서리
        if edge_y or edge_x:
            op[x, y] = C_FRAME_TOP if y == FY0 else C_FRAME
        elif y == FY0 + 1:
            op[x, y] = C_BEZEL_TOP
        elif y == FY1 - 1:
            op[x, y] = C_BEZEL_R
        elif x == FX0 + 1:
            op[x, y] = C_BEZEL_L
        elif x == FX1 - 1:
            op[x, y] = C_BEZEL_R
        elif x in (FX0 + 2, FX1 - 2) or y in (FY0 + 2, FY1 - 2):
            op[x, y] = C_LINE  # 액정 외곽선
        else:
            op[x, y] = C_SCREEN
# 액정 안쪽 그늘: 맨 윗줄, 둘째 줄 양 끝, 맨 아랫줄 양 끝 (원래 그림과 같은 모양)
IX0, IY0, IX1, IY1 = FX0 + 3, FY0 + 3, FX1 - 3, FY1 - 3
for x in range(IX0, IX1 + 1):
    op[x, IY0] = C_SHADE_TOP
op[IX0, IY0] = C_SHADE_CORNER
op[IX0, IY0 + 1] = op[IX1, IY0 + 1] = C_SHADE_TOP
op[IX0, IY1] = op[IX1, IY1] = C_SHADE_BOTTOM
assert (IX1 - IX0 + 1, IY1 - IY0 + 1) == (68, 52), (IX1 - IX0 + 1, IY1 - IY0 + 1)

out.save(ROOT / "design/pixel/phone-open-v3@1x.png")
out.resize((out.width * 8, out.height * 8), Image.NEAREST).save(ROOT / "design/pixel/phone-open-v3@8x.png")

# ── 5) 좌표 ──────────────────────────────────────────────
# 키 안쪽(외곽선 안) 사각형. 외곽선으로 둘러싸인 영역을 찾아 잰 값이고, 외곽선이 끊긴 키는 같은 줄·열 키에 맞췄다.
COLS, ROWS, LABELS = KEY_COLS, KEY_ROWS, KEY_DIGITS
FUNC = {
    "softLeft": (14, 105, 31, 112),
    "softRight": (66, 105, 83, 112),
    "call": (14, 117, 31, 126),
    "end": (66, 117, 83, 126),
}
DPAD = (36, 103, 61, 127)  # 방향키 둥근 판 안쪽
OK = (44, 111, 53, 119)
LCD_IN = None  # 아래에서 액정 색으로 찾는다


def rect(x0, y0, x1, y1, pad=(0, 0, 0, 0)):
    """원래 좌표(도트) → 잘라 줄인 1x 좌표 {x,y,w,h}. pad는 바깥으로 넓힐 도트 수 (왼, 위, 오른, 아래)"""
    l, t, r, b = pad
    top, bottom = ry(y0 - t), ry(y1 + b)
    return {"x": x0 - l - X0, "y": top, "w": x1 - x0 + 1 + l + r, "h": bottom - top + 1}


keys = []
# 기능 키: 그림에서는 외곽선까지(1도트), 터치는 주변 틈까지
for kid, (x0, y0, x1, y1) in FUNC.items():
    keys.append({"id": kid, "visual": rect(x0, y0, x1, y1, (1, 1, 1, 1)), "touch": rect(x0, y0, x1, y1, (3, 3, 3, 2))})
# 방향키: OK 먼저, 그 바깥을 네 방향으로 나눈다 (앞에 있는 것이 우선)
dx0, dy0, dx1, dy1 = DPAD
ox0, oy0, ox1, oy1 = OK
keys.append({"id": "ok", "visual": rect(*OK, (1, 1, 1, 1)), "touch": rect(*OK, (1, 1, 1, 1))})
keys.append({"id": "up", "visual": rect(ox0, dy0, ox1, oy0 - 2), "touch": rect(dx0 - 1, dy0 - 2, dx1 + 1, oy0 - 2)})
keys.append({"id": "down", "visual": rect(ox0, oy1 + 2, ox1, dy1), "touch": rect(dx0 - 1, oy1 + 2, dx1 + 1, dy1 + 3)})
keys.append({"id": "left", "visual": rect(dx0, oy0, ox0 - 2, oy1), "touch": rect(dx0 - 2, oy0 - 1, ox0 - 2, oy1 + 1)})
keys.append({"id": "right", "visual": rect(ox1 + 2, oy0, dx1, oy1), "touch": rect(ox1 + 2, oy0 - 1, dx1 + 2, oy1 + 1)})

digit_box, label_box = {}, {}
digit_dots = {}
for r, (y0, y1) in enumerate(ROWS):
    for c, (x0, x1) in enumerate(COLS):
        kid = LABELS[r][c]
        # 키 사이 틈(가로 4도트, 세로 2~3도트)의 가운데까지 터치
        keys.append({"id": kid, "visual": rect(x0, y0, x1, y1, (1, 1, 1, 1)), "touch": rect(x0, y0, x1, y1, (3 if c == 0 else 2, 2, 3 if c == 2 else 2, 2))})
        # 숫자 그림 자리: 3-1)에서 찍은 숫자 도트
        g = GLYPHS[kid]
        top = y0 + (y1 - y0 + 1 - len(g)) // 2
        dark = [(x0 + DIGIT_DX + xx, top + yy) for yy, line in enumerate(g) for xx, v in enumerate(line) if v == "#"]
        digit_dots[kid] = dark
        dxs, dys = [p[0] for p in dark], [p[1] for p in dark]
        digit_box[kid] = rect(min(dxs), min(dys), max(dxs), max(dys))
# 글자 자리: 같은 열의 키는 글자 시작을 맞춘다 (그 열에서 가장 오른쪽 숫자 끝 + 1도트 띄움 ~ 키 안쪽 끝 1도트 전)
for c, (x0, x1) in enumerate(COLS):
    start = max(max(p[0] for p in digit_dots[LABELS[r][c]]) for r in range(4)) + 2
    for r, (y0, y1) in enumerate(ROWS):
        label_box[LABELS[r][c]] = rect(start, y0 + 1, x1 - 1, y1 - 1)

# 액정: 노랑연두 바탕 영역
# 4-1)에서 다시 그렸으므로 줄인 뒤 그림(out)에서 찾는다
lit = [(x, y) for y in range(out.height) for x in range(out.width) if op[x, y][1] > 170 and op[x, y][2] < 130 and op[x, y][0] > 150]
lx, ly = [p[0] for p in lit], [p[1] for p in lit]
lcd = {"x": min(lx), "y": min(ly), "w": max(lx) - min(lx) + 1, "h": max(ly) - min(ly) + 1}

layout = {
    "phone": {"w": out.width, "h": out.height},
    "lcd": lcd,
    "keys": keys,
    "digitBox": digit_box,
    "labelBox": label_box,
}
(ROOT / "scripts/layout.json").write_text(json.dumps(layout, ensure_ascii=False, indent=1), encoding="utf-8")
(ROOT / "src/phone/layout.generated.ts").write_text(
    "// 자동 생성 파일. 직접 고치지 말고 scripts/make-phone-v3.py를 실행한다.\n"
    "// 새 폰 그림(v3)의 액정·키 좌표 (1x 칸 = 폰 그림 1도트).\n\n"
    "export const GENERATED_LAYOUT = " + json.dumps(layout, ensure_ascii=False) + " as const;\n",
    encoding="utf-8",
)
print("ok", out.size, "lcd", lcd, "colors", len(set(out.get_flattened_data())))
