# 새 폰 그림(v2): 액정과 키를 키운 열린 폴더폰을 1x 격자에 직접 찍는다. 기존 원본(phone-open@1x.png)은 건드리지 않는다.
# 기존 폰과 같은 굵기를 내려고 70×136 "도트 격자"에 그린 뒤 2배로 늘려 140×272칸을 만든다.
# 결과: design/pixel/phone-open-v2@1x.png, @8x 미리보기, src/phone/layout.generated.ts, scripts/layout.json
# 실행: python3 scripts/make-phone-v2.py
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent

# 디자인 스펙 색
BG = (0xE3, 0xCB, 0xB3)
OUT = (0x41, 0x3D, 0x4A)
KEY_OUT = (0x74, 0x6C, 0x7E)
BODY = (0xF0, 0xE4, 0xE2)
BODY_2 = (0xE7, 0xDA, 0xD9)
HI = (0xFD, 0xF6, 0xEF)
SH1 = (0xDF, 0xD1, 0xD3)
SH2 = (0xC7, 0xBF, 0xC3)
SH3 = (0xB9, 0xB4, 0xBA)
SH4 = (0xA1, 0x98, 0xA3)
SH5 = (0x91, 0x84, 0x80)
LCD_ROWS = [(0xEA, 0xED, 0x92), (0xE1, 0xE5, 0x8F), (0xDC, 0xE1, 0x88), (0xDA, 0xDF, 0x84)]
GREEN = (0x61, 0xA6, 0x73)
RED = (0xE5, 0x5D, 0x57)

W, H = 70, 136  # 도트 격자
img = Image.new("RGB", (W, H), BG)
px = img.load()


def put(x, y, c):
    if 0 <= x < W and 0 <= y < H:
        px[x, y] = c


def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            put(x, y, c)


def rounded_mask(x0, y0, x1, y1, r_top, r_bot):
    """둥근 모서리 사각형 안쪽 점들"""
    pts = set()
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            ok = True
            for cx, cy, r, top in ((x0 + r_top, y0 + r_top, r_top, True), (x1 - r_top, y0 + r_top, r_top, True),
                                   (x0 + r_bot, y1 - r_bot, r_bot, False), (x1 - r_bot, y1 - r_bot, r_bot, False)):
                if r == 0:
                    continue
                in_corner_x = (x < cx) if cx < (x0 + x1) / 2 else (x > cx)
                in_corner_y = (y < cy) if top else (y > cy)
                if in_corner_x and in_corner_y and (x - cx) ** 2 + (y - cy) ** 2 > (r + 0.3) ** 2:
                    ok = False
            if ok:
                pts.add((x, y))
    return pts


def shape(x0, y0, x1, y1, r_top, r_bot, fill, outline, hi=None, sh=None):
    """채우기 → 음영(오른쪽·아래) → 밝은 면(왼쪽·위) → 외곽선 순서로 찍는다"""
    pts = rounded_mask(x0, y0, x1, y1, r_top, r_bot)
    edge = {p for p in pts if any((p[0] + dx, p[1] + dy) not in pts for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    inner = pts - edge
    inner_edge = {p for p in inner if any((p[0] + dx, p[1] + dy) not in inner for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    for p in pts:
        put(*p, fill)
    if sh:
        for x, y in inner_edge:
            if (x + 1, y) not in inner or (x, y + 1) not in inner:
                put(x, y, sh)
    if hi:
        for x, y in inner_edge:
            if (x - 1, y) not in inner or (x, y - 1) not in inner:
                put(x, y, hi)
    for p in edge:
        put(*p, outline)
    return pts


# ── 위 덮개 ─────────────────────────────────────────────
shape(1, 0, 68, 60, 6, 0, BODY, OUT, hi=HI, sh=SH2)
# 스피커
shape(28, 3, 41, 5, 1, 1, SH2, KEY_OUT)
for x in range(30, 40, 3):
    rect(x, 4, x + 1, 4, OUT)
# 액정 테두리(베젤)와 아래 턱
shape(4, 7, 65, 56, 2, 2, SH2, SH4, hi=SH1, sh=SH3)
rect(6, 54, 63, 55, SH3)
# 액정: 테두리 1도트 + 위가 밝은 4단 바탕
rect(6, 8, 63, 53, OUT)
for y in range(9, 53):
    c = LCD_ROWS[min(3, (y - 9) * 4 // 44)]
    rect(7, y, 62, y, c)
# 나사 자국
for x in (4, 64):
    put(x, 58, SH2)
    put(x + 1, 58, SH3)

# ── 경첩 ────────────────────────────────────────────────
for x0, x1 in ((2, 14), (15, 54), (55, 67)):
    shape(x0, 60, x1, 67, 1, 1, BODY_2, OUT)
    rect(x0 + 1, 61, x1 - 1, 62, HI)
    rect(x0 + 1, 64, x1 - 1, 64, SH2)
    rect(x0 + 1, 65, x1 - 1, 66, SH5)

# ── 아래 몸체 ───────────────────────────────────────────
shape(1, 67, 68, 135, 0, 7, BODY, OUT, hi=HI, sh=SH2)


def key(x0, y0, x1, y1):
    """키: 둥근 모서리, 위는 밝고 아래 두 줄은 그림자(눌리는 두께)"""
    shape(x0, y0, x1, y1, 1, 1, BODY, KEY_OUT)
    rect(x0 + 1, y0 + 1, x1 - 1, y0 + 1, HI)
    rect(x0 + 1, y1 - 2, x1 - 1, y1 - 2, SH2)
    rect(x0 + 1, y1 - 1, x1 - 1, y1 - 1, SH3)


# 소프트키 두 개, 통화·종료
SOFT_L, SOFT_R = (4, 70, 18, 77), (51, 70, 65, 77)
CALL, END = (4, 80, 18, 87), (51, 80, 65, 87)
for k in (SOFT_L, SOFT_R, CALL, END):
    key(*k)
for x0, _, x1, _ in (SOFT_L, SOFT_R):
    rect(x0 + 4, 73, x1 - 4, 73, KEY_OUT)  # 소프트키 가로줄
# 통화(초록 수화기), 종료(빨강 수화기)
GREEN_HANDSET = ["##....", "##....", ".#....", ".##...", "..####", "...###"]  # 귀·입 쪽이 굵은 기울어진 수화기
RED_HANDSET = [".######.", "##....##", "#......#"]  # 내려놓은 수화기
for yy, row in enumerate(GREEN_HANDSET):
    for xx, v in enumerate(row):
        if v == "#":
            put(8 + xx, 81 + yy, GREEN)
for yy, row in enumerate(RED_HANDSET):
    for xx, v in enumerate(row):
        if v == "#":
            put(54 + xx, 82 + yy, RED)

# 방향키: 둥근 판 + 가운데 OK
CX, CY = 34.5, 78.5
ring = set()
for y in range(68, 90):
    for x in range(22, 48):
        d = ((x - CX) ** 2 + (y - CY) ** 2) ** 0.5
        if d <= 10.2:
            ring.add((x, y))
for x, y in ring:
    d = ((x - CX) ** 2 + (y - CY) ** 2) ** 0.5
    put(x, y, KEY_OUT if d > 9.3 else (HI if y < CY - 4 else SH1 if y > CY + 4 else BODY))
for x, y in ring:
    d = ((x - CX) ** 2 + (y - CY) ** 2) ** 0.5
    if d <= 4.6:
        put(x, y, KEY_OUT if d > 3.7 else BODY_2)
# 화살표 (작은 삼각형)
for i in range(3):
    rect(int(CX) - i + 0, 70 + i, int(CX) + i + 1, 70 + i, OUT)  # 위
    rect(int(CX) - i + 0, 87 - i, int(CX) + i + 1, 87 - i, OUT)  # 아래
    rect(26 + i, int(CY) - i, 26 + i, int(CY) + i + 1, OUT)  # 왼쪽
    rect(43 - i, int(CY) - i, 43 - i, int(CY) + i + 1, OUT)  # 오른쪽

# 숫자 키 3×4: 도트 격자에서 폭 20, 높이 10 (화면 칸으로 40×20)
COLS = [(4, 23), (25, 44), (46, 65)]
ROWS = [(90, 99), (101, 110), (112, 121), (123, 132)]
LABELS = [["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], ["*", "0", "#"]]

# 숫자 도트 글꼴 4×6 (2배로 늘리면 8×12칸, 획 굵기 2칸 — 기존 폰 숫자와 같은 굵기)
DIGITS = {
    "1": [".#..", "##..", ".#..", ".#..", ".#..", "###."],
    "2": ["###.", "...#", ".##.", "#...", "#...", "####"],
    "3": ["###.", "...#", ".##.", "...#", "...#", "###."],
    "4": ["#..#", "#..#", "####", "...#", "...#", "...#"],
    "5": ["####", "#...", "###.", "...#", "...#", "###."],
    "6": [".##.", "#...", "###.", "#..#", "#..#", ".##."],
    "7": ["####", "...#", "..#.", ".#..", ".#..", ".#.."],
    "8": [".##.", "#..#", ".##.", "#..#", "#..#", ".##."],
    "9": [".##.", "#..#", "#..#", ".###", "...#", ".##."],
    "0": [".##.", "#..#", "#..#", "#..#", "#..#", ".##."],
    "*": ["....", "#.#.", ".#..", "###.", ".#..", "#.#."],
    "#": [".#.#", "####", ".#.#", ".#.#", "####", ".#.#"],
}

layout_keys = []
digit_box = {}
label_box = {}
for r, (y0, y1) in enumerate(ROWS):
    for c, (x0, x1) in enumerate(COLS):
        key(x0, y0, x1, y1)
        ch = LABELS[r][c]
        gx, gy = x0 + 3, y0 + 2  # 숫자는 왼쪽에, 오른쪽은 글자 자리
        for yy, row in enumerate(DIGITS[ch]):
            for xx, v in enumerate(row):
                if v == "#":
                    put(gx + xx, gy + yy, OUT)
        S = 2
        digit_box[ch] = {"x": gx * S, "y": gy * S, "w": 4 * S, "h": 6 * S}
        label_box[ch] = {"x": (gx + 5) * S, "y": (y0 + 1) * S, "w": (x1 - 2 - (gx + 5)) * S, "h": (y1 - y0 - 2) * S}

# ── 2배로 늘려 1x 격자(140×272칸) ────────────────────────
S = 2
big = img.resize((W * S, H * S), Image.NEAREST)
# 방향키 가운데 "OK": 도트 격자로는 들어가지 않아 1x 격자(1칸 획)로 찍는다
OK = ["###.#.#", "#.#.##.", "#.#.#..", "#.#.##.", "###.#.#"]
bp = big.load()
for yy, row in enumerate(OK):
    for xx, v in enumerate(row):
        if v == "#":
            bp[int(CX * S) - 3 + xx, int(CY * S) - 2 + yy] = KEY_OUT
big.save(ROOT / "design/pixel/phone-open-v2@1x.png")
big.resize((W * S * 8, H * S * 8), Image.NEAREST).save(ROOT / "design/pixel/phone-open-v2@8x.png")


def R(x0, y0, x1, y1, pad=(0, 0, 0, 0)):
    l, t, rr, b = pad
    return {"x": (x0 - l) * S, "y": (y0 - t) * S, "w": (x1 - x0 + 1 + l + rr) * S, "h": (y1 - y0 + 1 + t + b) * S}


areas = []
for r, (y0, y1) in enumerate(ROWS):
    for c, (x0, x1) in enumerate(COLS):
        # 터치는 키 사이 틈까지
        areas.append({"id": LABELS[r][c], "visual": R(x0, y0, x1, y1), "touch": R(x0, y0, x1, y1, (1 if c else 3, 1, 1 if c < 2 else 3, 1))})
areas += [
    {"id": "softLeft", "visual": R(*SOFT_L), "touch": R(*SOFT_L, (3, 2, 2, 1))},
    {"id": "softRight", "visual": R(*SOFT_R), "touch": R(*SOFT_R, (2, 2, 3, 1))},
    {"id": "call", "visual": R(*CALL), "touch": R(*CALL, (3, 1, 2, 2))},
    {"id": "end", "visual": R(*END), "touch": R(*END, (2, 1, 3, 2))},
    # 방향키: OK를 먼저(우선), 그 바깥을 네 방향으로
    {"id": "ok", "visual": R(31, 75, 38, 82), "touch": R(30, 74, 39, 83)},
    {"id": "up", "visual": R(29, 69, 40, 73), "touch": R(25, 67, 44, 73)},
    {"id": "down", "visual": R(29, 84, 40, 88), "touch": R(25, 84, 44, 90)},
    {"id": "left", "visual": R(25, 74, 29, 83), "touch": R(21, 74, 29, 83)},
    {"id": "right", "visual": R(40, 74, 44, 83), "touch": R(40, 74, 48, 83)},
]
layout = {
    "phone": {"w": W * S, "h": H * S},
    "lcd": {"x": 7 * S, "y": 9 * S, "w": 56 * S, "h": 44 * S},
    "keys": areas,
    "digitBox": digit_box,
    "labelBox": label_box,
}
(ROOT / "scripts/layout.json").write_text(json.dumps(layout, ensure_ascii=False, indent=1), encoding="utf-8")
(ROOT / "src/phone/layout.generated.ts").write_text(
    "// 자동 생성 파일. 직접 고치지 말고 scripts/make-phone-v2.py를 실행한다.\n"
    "// 새 폰 그림(v2)의 액정·키 좌표 (1x 칸 단위).\n\n"
    "export const GENERATED_LAYOUT = " + json.dumps(layout, ensure_ascii=False) + " as const;\n",
    encoding="utf-8",
)
print("ok", big.size)
