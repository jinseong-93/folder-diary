# 새 폰 그림(v4)을 1x 격자에 직접 찍는다. 128×272도트, 폰 도트 1칸 = 액정 도트 1칸(아이폰 미니 8px).
# 이미지 생성 AI 그림 없이 설계 값(아래 숫자)으로 그린다. 그림자 → 덩어리 → 음영 → 외곽선 순서.
# 결과: design/pixel/phone-open-v4·phone-closed-v4·phone-fold-1/2/3-v4 (@1x, @8x),
#       scripts/layout.json·src/phone/layout.generated.ts (액정·키 좌표),
#       scripts/fold.json·src/phone/fold.generated.ts (바깥 액정·램프 좌표), scripts/body-palette.json (본체 색 역할)
# 실행: python3 scripts/make-phone-v4.py → make-lcd-themes.py → make-phone-assets.py
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "node_modules/galmuri/dist"
W, H = 128, 272
hx = lambda s: tuple(int(s[i : i + 2], 16) for i in (1, 3, 5))

# 색 (역할 → 색). 본체 색 설정은 BODY 역할만 바꾼다 (scripts/body-palette.json)
C = {
    "bg": "#1b2a5c", "shadow": "#111b40",
    "hi": "#f4fcff", "body": "#cdebf5", "mid": "#a8d8ea", "lo": "#7cbad2", "line": "#24506b",
    "key": "#f6fcfe", "keyside": "#99cde0", "keytext": "#183650", "label": "#4f7f97",
    "bezel": "#15213b", "bezelhi": "#2c3d60",
    "screen": "#8fd3f5",
    "green": "#2fb37a", "red": "#ff5b78",
}
BODY_ROLES = ["hi", "body", "mid", "lo", "line", "keyside", "label"]
# 본체 색 설정: 역할별 색. sky가 그림 그대로
BODIES = {
    "sky": ("하늘", {}),
    "silver": ("은색", {"hi": "#fbfbfc", "body": "#e2e3e8", "mid": "#c7c9d1", "lo": "#9fa2ae", "line": "#3a3d4a", "keyside": "#b9bcc6", "label": "#6b6f7c"}),
    "pink": ("분홍", {"hi": "#fff6f8", "body": "#f8d3dc", "mid": "#efb3c2", "lo": "#d98aa0", "line": "#6b2e45", "keyside": "#e8a9b9", "label": "#a35a72"}),
    "mint": ("민트", {"hi": "#f3fdf8", "body": "#c9efdc", "mid": "#a2dfc3", "lo": "#72c4a0", "line": "#1f5a46", "keyside": "#93d6b8", "label": "#4d8a72"}),
    "cream": ("크림", {"hi": "#fffcef", "body": "#f6eac4", "mid": "#ecd79b", "lo": "#d7b86c", "line": "#5a3f1c", "keyside": "#e3cd8f", "label": "#8c6e3c"}),
}

# ── 설계 (도트) ──
# 2026-12-17 키패드를 줄이고 액정을 키움(사용자 "글씨가 도트라 잘 안 보인다"). 아이폰 미니에서 액정 글자 도트 8 → 9px
# 2026-12-21 액정 세로를 114 → 100으로 줄여 테두리와 키 높이(15 → 17)에 돌려줌. 글자 크기는 가로 폭이 정해서 9px 그대로
LID = (3, 3, 122, 138, 16, 8)        # x, y, w, h, 위 모서리, 아래 모서리 (3~140줄)
BASE = (3, 145, 122, 125, 10, 18)    # 145~269줄
HINGES = [(8, 137, 31, 15), (89, 137, 31, 15), (40, 139, 48, 12)]  # 양옆은 덮개, 가운데는 몸체 쪽
SPEAKER = (52, 7, 24, 3)
BEZEL = (5, 12, 118, 110)
LCD = (7, 17, 114, 100)
LOGO_Y = 133                          # 덮개 아래쪽 돋을새김 글자 기준선
SOFT = [(10, 153, 30, 10), (88, 153, 30, 10)]
CALL = [("call", 10, 167, 30, 11, "green"), ("end", 88, 167, 30, 11, "red")]
NAV = (64, 165, 18, 7)               # 중심 x, y, 바깥 반지름, OK 반지름
COLS, ROWS = (7, 46, 85), (187, 206, 225, 244)
KW, KH = 36, 17
DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"]
DIGIT_DX, LABEL_DX = 5, 12
DIGIT_BASE = 13                       # 키 위에서 숫자 기준선까지
CLOSED_LID = (3, 147, 122, 116, 8, 18)  # 닫힌 덮개 바깥면 (147~262줄, 아래로 몸체 끝이 조금 보인다)
OUTER = (41, 189, 46, 26)               # 바깥 액정 화면
LAMP = (61, 177, 6, 2)


# ── 도구 ──
def mask_rr(x, y, w, h, rt, rb):
    """위 모서리 rt, 아래 모서리 rb인 둥근 사각형 마스크"""
    top = Image.new("L", (W, H), 0)
    ImageDraw.Draw(top).rounded_rectangle((x, y, x + w - 1, y + h - 1), rt, fill=255)
    bot = Image.new("L", (W, H), 0)
    ImageDraw.Draw(bot).rounded_rectangle((x, y, x + w - 1, y + h - 1), rb, fill=255)
    half = Image.new("L", (W, H), 0)
    ImageDraw.Draw(half).rectangle((0, y + h // 2, W, H), fill=255)
    return ImageChops.add(ImageChops.multiply(top, ImageChops.invert(half)), ImageChops.multiply(bot, half))


def erode(m):
    return m.filter(ImageFilter.MinFilter(3))


def shift(m, dx, dy):
    out = Image.new("L", m.size, 0)
    out.paste(m, (dx, dy))
    return out


def fill(im, color, m):
    im.paste(hx(C[color]) + (255,), (0, 0), m)


def shell(im, box):
    """몸통: 외곽선 1칸 → 그늘 몸통 → 밝은 몸통(아래 2칸·오른쪽 1칸 그늘 남김) → 위·왼쪽 안쪽 1칸 하이라이트"""
    m = mask_rr(*box)
    inner = erode(m)
    fill(im, "line", m)
    fill(im, "mid", inner)
    lit = ImageChops.multiply(inner, ImageChops.multiply(shift(inner, -1, -2), shift(inner, 0, -1)))
    fill(im, "body", lit)
    rim = ImageChops.subtract(lit, ImageChops.multiply(shift(lit, 1, 1), lit))
    rim = ImageChops.multiply(rim, ImageChops.invert(ImageChops.multiply(shift(lit, 0, -1), shift(lit, -1, 0))))
    fill(im, "hi", rim)
    return m


def rr(d, box, r, color, outline="line"):
    x, y, w, h = box
    d.rounded_rectangle((x, y, x + w - 1, y + h - 1), r, fill=hx(C[color]), outline=hx(C[outline]) if outline else None, width=1)


def key(d, box, r):
    """키: 옆면(1칸 아래) → 윗면"""
    x, y, w, h = box
    rr(d, (x, y + 1, w, h), r, "keyside")
    rr(d, (x, y, w, h - 1), r, "key")


def font(name, size):
    return ImageFont.truetype(str(FONTS / f"{name}.ttf"), size)


F7, F9 = font("Galmuri7", 8), font("Galmuri9", 10)


def text(d, xy, s, color, f=F7):
    d.text(xy, s, font=f, fill=hx(C[color]), anchor="ls")


def layer():
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.fontmode = "1"
    return im, d


# ── 부품 ──
def hinges(im, d, which):
    for i, (x, y, w, h) in enumerate(HINGES):
        if (i == 2) != (which == "base"):
            continue
        rr(d, (x, y, w, h), 5, "lo")
        rr(d, (x + 1, y + 3, w - 2, 5), 2, "body", None)
        d.line((x + 3, y + 4, x + w - 4, y + 4), fill=hx(C["hi"]))
        d.line((x + 2, y + h - 3, x + w - 3, y + h - 3), fill=hx(C["mid"]))


def lid_inside():
    im, d = layer()
    hinges(im, d, "lid")
    shell(im, LID)
    rr(d, SPEAKER, 1, "bezel", None)
    rr(d, BEZEL, 6, "bezel")
    d.line((BEZEL[0] + 6, BEZEL[1] + 1, BEZEL[0] + BEZEL[2] - 7, BEZEL[1] + 1), fill=hx(C["bezelhi"]))
    x, y, w, h = LCD
    d.rectangle((x, y, x + w - 1, y + h - 1), fill=hx(C["screen"]))
    # 덮개 아래쪽 돋을새김: 앱 이름 (밝은 칸 아래 그늘 칸)
    tw = int(F7.getlength("80 BYTE"))
    text(d, ((W - tw) // 2, LOGO_Y + 1), "80 BYTE", "hi")
    text(d, ((W - tw) // 2, LOGO_Y), "80 BYTE", "mid")
    return im


def base():
    im, d = layer()
    hinges(im, d, "base")
    shell(im, BASE)
    for (x, y, w, h) in SOFT:
        key(d, (x, y, w, h), 5)
        d.line((x + 11, y + 5, x + w - 12, y + 5), fill=hx(C["keytext"]))
    for (_, x, y, w, h, col) in CALL:
        key(d, (x, y, w, h), 6)
        cx, cy = x + w // 2, y + 4
        d.rectangle((cx - 5, cy, cx + 4, cy + 1), fill=hx(C[col]))
        d.rectangle((cx - 7, cy + 1, cx - 5, cy + 3), fill=hx(C[col]))
        d.rectangle((cx + 4, cy + 1, cx + 6, cy + 3), fill=hx(C[col]))
    cx, cy, R, r = NAV
    d.ellipse((cx - R, cy - R + 1, cx + R, cy + R + 1), fill=hx(C["keyside"]), outline=hx(C["line"]))
    d.ellipse((cx - R, cy - R, cx + R, cy + R - 1), fill=hx(C["key"]), outline=hx(C["line"]))
    for dx, dy, pts in ((0, -R + 4, [(0, 0), (-2, 2), (2, 2)]), (0, R - 6, [(0, 2), (-2, 0), (2, 0)]), (-R + 4, -2, [(0, 2), (2, 0), (2, 4)]), (R - 6, -2, [(2, 2), (0, 0), (0, 4)])):
        d.polygon([(cx + dx + px, cy + dy + py) for px, py in pts], fill=hx(C["label"]))
    d.ellipse((cx - r, cy - r, cx + r, cy + r - 1), fill=hx(C["body"]), outline=hx(C["line"]))
    text(d, (cx - 5, cy + 3), "OK", "keytext")
    for i, dg in enumerate(DIGITS):
        x, y = COLS[i % 3], ROWS[i // 3]
        key(d, (x, y, KW, KH), 8)
        text(d, (x + DIGIT_DX, y + DIGIT_BASE), dg, "keytext", F9)
    return im


def lid_outside(box):
    """닫힌 덮개 바깥면: 몸통, 바깥 액정 틀과 화면, 수신 램프 (꺼짐)"""
    im, d = layer()
    hinges(im, d, "lid")
    shell(im, box)
    x, y, w, h = OUTER
    rr(d, (x - 4, y - 4, w + 8, h + 8), 4, "bezel")
    d.line((x - 1, y - 3, x + w, y - 3), fill=hx(C["bezelhi"]))
    d.rectangle((x, y, x + w - 1, y + h - 1), fill=hx(C["screen"]))
    lx, ly, lw, lh = LAMP
    rr(d, (lx - 1, ly - 1, lw + 2, lh + 2), 1, "lo")
    d.rectangle((lx, ly, lx + lw - 1, ly + lh - 1), fill=hx(C["mid"]))
    return im


def frame(*layers):
    """층을 겹치고, 폰 실루엣을 오른쪽 아래로 밀어 그림자를 깐다"""
    im = Image.new("RGB", (W, H), hx(C["bg"]))
    sil = Image.new("L", (W, H), 0)
    for ly in layers:
        sil = ImageChops.lighter(sil, ly.getchannel("A"))
    im.paste(hx(C["shadow"]), (0, 0), shift(sil, 2, 3))
    for ly in layers:
        im.paste(ly, (0, 0), ly)
    return im


def squash(ly, y0, y1, new_h, anchor):
    """층의 y0~y1 줄을 new_h 줄로 누른다 (최근접). anchor='bottom'이면 아래 끝을, 'top'이면 위 끝을 그대로 둔다"""
    part = ly.crop((0, y0, W, y1 + 1)).resize((W, new_h), Image.NEAREST)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    out.paste(part, (0, y1 + 1 - new_h if anchor == "bottom" else y0))
    return out


def edge_on():
    """옆에서 본 덮개 (폴더가 똑바로 섰을 때): 얇은 막대"""
    im, d = layer()
    y = HINGES[0][1] - 7
    rr(d, (2, y, 124, 7), 3, "mid")
    d.line((5, y + 1, 122, y + 1), fill=hx(C["hi"]))
    d.line((5, y + 3, 122, y + 3), fill=hx(C["body"]))
    return im


# ── 그리기 ──
lid_in, body = lid_inside(), base()
lid_out = lid_outside(CLOSED_LID)
lid_h = LID[1] + LID[3]  # 덮개 아래 끝 다음 줄
frames = {
    "open": frame(body, lid_in),
    "fold-3": frame(body, squash(lid_in, 0, lid_h - 1, 82, "bottom")),
    "fold-2": frame(body, edge_on()),
    "fold-1": frame(body, squash(lid_out, HINGES[0][1], CLOSED_LID[1] + CLOSED_LID[3] - 1, 70, "top")),
    "closed": frame(body, lid_out),
}
names = {"open": "phone-open-v4", "closed": "phone-closed-v4", "fold-1": "phone-fold-1-v4", "fold-2": "phone-fold-2-v4", "fold-3": "phone-fold-3-v4"}
for key_, im in frames.items():
    im.save(ROOT / f"design/pixel/{names[key_]}@1x.png")
    im.resize((W * 8, H * 8), Image.NEAREST).save(ROOT / f"design/pixel/{names[key_]}@8x.png")

# 그림에 쓴 색이 정해 둔 색뿐인지 (도트 그림은 섞인 색이 없어야 한다)
allowed = {hx(v) for v in C.values()}
for key_, im in frames.items():
    extra = set(im.get_flattened_data()) - allowed
    assert not extra, f"{key_}: 정해 두지 않은 색 {extra}"


# ── 좌표 ──
def rect(x, y, w, h, pad=(0, 0, 0, 0)):
    l, t, r, b = pad
    return {"x": x - l, "y": y - t, "w": w + l + r, "h": h + t + b}


keys = []
for (x, y, w, h), kid in zip(SOFT, ("softLeft", "softRight")):
    keys.append({"id": kid, "visual": rect(x, y, w, h), "touch": rect(x, y, w, h, (3, 3, 3, 2))})
for (kid, x, y, w, h, _) in CALL:
    keys.append({"id": kid, "visual": rect(x, y, w, h), "touch": rect(x, y, w, h, (3, 2, 3, 3))})
cx, cy, R, r = NAV
keys.append({"id": "ok", "visual": rect(cx - r, cy - r, 2 * r + 1, 2 * r), "touch": rect(cx - r, cy - r, 2 * r + 1, 2 * r, (1, 1, 1, 1))})
keys.append({"id": "up", "visual": rect(cx - r, cy - R, 2 * r + 1, R - r), "touch": rect(cx - R, cy - R - 2, 2 * R + 1, R - r + 2)})
keys.append({"id": "down", "visual": rect(cx - r, cy + r + 1, 2 * r + 1, R - r), "touch": rect(cx - R, cy + r + 1, 2 * R + 1, R - r + 3)})
keys.append({"id": "left", "visual": rect(cx - R, cy - r, R - r, 2 * r), "touch": rect(cx - R - 2, cy - r - 1, R - r + 1, 2 * r + 2)})
keys.append({"id": "right", "visual": rect(cx + r + 1, cy - r, R - r, 2 * r), "touch": rect(cx + r + 1, cy - r - 1, R - r + 2, 2 * r + 2)})
digit_box, label_box = {}, {}
for i, dg in enumerate(DIGITS):
    x, y = COLS[i % 3], ROWS[i // 3]
    c = i % 3
    # 키 사이 틈(가로 3도트, 세로 3도트)의 가운데까지 터치
    keys.append({"id": dg, "visual": rect(x, y, KW, KH), "touch": rect(x, y, KW, KH, (3 if c == 0 else 1, 1, 3 if c == 2 else 2, 2))})
    l, t, r_, b = F9.getbbox(dg, anchor="ls")
    digit_box[dg] = {"x": x + DIGIT_DX + l, "y": y + DIGIT_BASE + t, "w": r_ - l, "h": b - t}
    label_box[dg] = {"x": x + LABEL_DX, "y": y + 2, "w": KW - LABEL_DX - 2, "h": KH - 5}

layout = {"phone": {"w": W, "h": H}, "lcd": dict(zip("xywh", LCD)), "keys": keys, "digitBox": digit_box, "labelBox": label_box}
(ROOT / "scripts/layout.json").write_text(json.dumps(layout, ensure_ascii=False, indent=1), encoding="utf-8")
(ROOT / "src/phone/layout.generated.ts").write_text(
    "// 자동 생성 파일. 직접 고치지 말고 scripts/make-phone-v4.py를 실행한다.\n"
    "// 새 폰 그림(v4)의 액정·키 좌표 (1x 칸 = 폰 그림 1도트).\n\n"
    "export const GENERATED_LAYOUT = " + json.dumps(layout, ensure_ascii=False) + " as const;\n",
    encoding="utf-8",
)
outer, lamp = dict(zip("xywh", OUTER)), dict(zip("xywh", LAMP))
(ROOT / "scripts/fold.json").write_text(json.dumps({"outerLcd": outer, "lamp": lamp}) + "\n", encoding="utf-8")
(ROOT / "src/phone/fold.generated.ts").write_text(
    "// 자동 생성 파일. 직접 고치지 말고 scripts/make-phone-v4.py를 실행한다.\n"
    "// 닫힌 폰의 바깥 액정 화면과 수신 램프 자리 (1x 칸 = 폰 그림 1도트).\n\n"
    f"export const OUTER_LCD = {json.dumps(outer)};\n"
    f"export const LAMP = {json.dumps(lamp)};\n",
    encoding="utf-8",
)
palette = {
    "colors": C,
    "roles": BODY_ROLES,
    "base": "sky",
    "bodies": {k: {"name": n, "colors": {role: m.get(role, C[role]) for role in BODY_ROLES}} for k, (n, m) in BODIES.items()},
}
(ROOT / "scripts/body-palette.json").write_text(json.dumps(palette, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("ok", W, H, "lcd", LCD, "outer", OUTER)
