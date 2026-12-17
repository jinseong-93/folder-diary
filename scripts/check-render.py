# 화면 검사: render_integer_scale, render_safe_area, render_palette_only, render_lcd_no_overflow
# 사용: python3 scripts/check-render.py <스크린샷.png> '<shot.js가 출력한 JSON>' [closed] [theme:<이름>] [body:<이름>]
#   closed: 닫힌 폰을 닫힌 폰 그림과 비교하고, 액정 대신 바깥 액정을 본다 (램프는 깜빡여서 뺀다)
#   theme:<이름>: 그 액정 색으로 바꾼 화면
#   body:<이름>: 그 본체 색으로 바꾼 화면. 원본 그림에 scripts/body-themes.json의 색 표를 적용해 비교한다
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BG = (0x1B, 0x2A, 0x5C)
# 좌표는 그림과 함께 생성된 scripts/layout.json에서 읽는다 (scripts/make-phone-v4.py)
LAYOUT = json.loads((ROOT / "scripts/layout.json").read_text(encoding="utf-8"))
PW, PH = LAYOUT["phone"]["w"], LAYOUT["phone"]["h"]
EXTRA = sys.argv[3:]
CLOSED = "closed" in EXTRA
# theme:<이름> 액정 색을 바꾼 화면. 액정 안쪽 전체를 앱이 칠하므로 안쪽 사각형을 액정으로 보고, 그 테마 색만 허용한다
FOLD = json.loads((ROOT / "scripts/fold.json").read_text(encoding="utf-8"))
THEMES = json.loads((ROOT / "scripts/lcd-themes.json").read_text(encoding="utf-8"))
BASE_BODY = json.loads((ROOT / "scripts/body-palette.json").read_text(encoding="utf-8"))["base"]
THEME = next((a.split(":", 1)[1] for a in EXTRA if a.startswith("theme:")), THEMES["base"])
BODY = next((a.split(":", 1)[1] for a in EXTRA if a.startswith("body:")), BASE_BODY)
T = THEMES["themes"][THEME]
if CLOSED:
    LCD = tuple(FOLD["outerLcd"][k] for k in "xywh")
elif THEME != THEMES["base"]:
    LCD = tuple(THEMES["inner"][k] for k in "xywh")
else:
    LCD = tuple(LAYOUT["lcd"][k] for k in "xywh")
SOURCE = "phone-closed-v4" if CLOSED else "phone-open-v4"
VIEW = (0, 0, PW, PH)  # 새 폰은 전체를 보여 준다
C = lambda h: tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))
TEXT = C(T["ink"])
TEXT_INV = C(T["inverse"])


def load_source():
    im = Image.open(ROOT / f"design/pixel/{SOURCE}@1x.png").convert("RGB")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b = px[x, y]
            if abs(r - BG[0]) <= 6 and abs(g - BG[1]) <= 6 and abs(b - BG[2]) <= 6:
                px[x, y] = BG
    body_map = {C(a): C(b) for a, b in json.loads((ROOT / "scripts/body-themes.json").read_text(encoding="utf-8"))[BODY]["map"].items()}
    for y in range(im.height):
        for x in range(im.width):
            px[x, y] = body_map.get(px[x, y], px[x, y])
    return im


# 숫자 키 옆 글자 자리: 앱이 글자를 그리는 곳이라 원본과 비교하지 않는다
# 닫힌 폰은 키 글자 대신 수신 램프(깜빡임) 자리
LABEL_ZONES = [tuple(FOLD["lamp"][k] for k in "xywh")] if CLOSED else [tuple(b[k] for k in "xywh") for b in LAYOUT["labelBox"].values()]


def in_lcd(sx, sy):
    # 액정과 키 옆 글자 자리: 앱이 그린 곳이라 원본 폰 그림과 비교하지 않는다
    for x, y, w, h in [LCD, *LABEL_ZONES]:
        if x <= sx < x + w and y <= sy < y + h:
            return True
    return False


def on_segment(c, a, b, tol=10):
    # c가 a와 b 사이를 섞은 색(글자 가장자리의 부드러운 처리)인지
    import math
    ab = [b[i] - a[i] for i in range(3)]
    ac = [c[i] - a[i] for i in range(3)]
    n = sum(v * v for v in ab)
    t = 0 if n == 0 else max(0, min(1, sum(ab[i] * ac[i] for i in range(3)) / n))
    p = [a[i] + ab[i] * t for i in range(3)]
    return math.dist(p, c) <= tol


def main():
    shot = Image.open(sys.argv[1]).convert("RGB")
    info = json.loads(sys.argv[2])
    dpr = info["dpr"]
    ph = info["phone"]
    left, top = round(ph["x"] * dpr), round(ph["y"] * dpr)
    k = round(ph["width"] * dpr / PW)
    vx, vy, vw, vh = VIEW
    in_view = lambda sx, sy: vx <= sx < vx + vw and vy <= sy < vy + vh
    src = load_source()
    sp, tp = src.load(), shot.load()
    failures = []

    # render_integer_scale
    # (1) 칸마다 가운데 픽셀이 1x 원본과 같아야 한다. 배율이 정수가 아니면 폰 폭만큼 칸을 지나며 어긋남이 쌓여 걸린다.
    #     브라우저가 반 픽셀 위상으로 그리는 경우가 있어 시작점은 ±1 안에서 가장 잘 맞는 곳을 쓴다.
    # (2) 원본에 없는 섞인 색이 거의 없어야 한다. 보간(부드럽게 확대)되면 경계마다 섞인 색이 생긴다.
    def block_match(L, T):
        tot = ok = 0
        for sy in range(vy, vy + vh):
            for sx in range(vx, vx + vw):
                if in_lcd(sx, sy):
                    continue
                tot += 1
                ok += tp[L + sx * k + k // 2, T + sy * k + k // 2] == sp[sx, sy]
        return ok / tot

    # 같은 점수면 어긋남이 적은 쪽(0)을 고른다. 배율이 크면 ±1이 모두 100%가 되어, 큰 쪽을 고르면 액정 경계가 한 칸 밀려 섞인 색으로 잡혔다(2026-12-17)
    ratio, _, left, top = max((block_match(left + dx, top + dy), -abs(dx) - abs(dy), left + dx, top + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1))
    palette = set(sp[x, y] for x in range(PW) for y in range(PH))
    blended = total = 0
    for Y in range(top + vy * k, top + (vy + vh) * k):
        for X in range(left + vx * k, left + (vx + vw) * k):
            if in_lcd((X - left) // k, (Y - top) // k):
                continue
            total += 1
            blended += tp[X, Y] not in palette
    print(f"render_integer_scale: 배율 {k}, 칸 일치 {ratio:.4%}, 섞인 색 {blended / total:.4%}")
    if abs(ph["width"] * dpr - PW * k) > 0.01 or ratio < 0.995 or blended / total > 0.001:
        failures.append("render_integer_scale")

    def center(sx, sy):
        return tp[left + sx * k + k // 2, top + sy * k + k // 2]

    # render_safe_area: 보여 줄 부분 위쪽(노치 자리)에는 배경색만. 웹에는 노치가 없어 화면 위 끝부터 잰다.
    view_top = round(info["view"]["y"] * dpr)
    bad = sum(1 for Y in range(0, view_top, 3) for X in range(0, shot.width, 3) if tp[X, Y] != BG)
    print(f"render_safe_area: 위쪽 배경이 아닌 픽셀 {bad}")
    if bad:
        failures.append("render_safe_area")

    # render_palette_only: 액정 안 색은 액정 바탕색, 글자색, 반전색, 또는 그 사이 섞인 색만
    # (테두리 1픽셀은 반 픽셀 위상 때문에 액정 틀 색이 섞일 수 있어 뺀다)
    lcd_bg = {sp[x, y] for x in range(LCD[0], LCD[0] + LCD[2]) for y in range(LCD[1], LCD[1] + LCD[3])}
    if THEME != THEMES["base"]:
        lcd_bg = {C(T["screen"]), *(C(h) for h in T["shades"])}
    anchors = list(lcd_bg) + [TEXT, TEXT_INV]
    odd = 0
    x0, y0 = left + LCD[0] * k, top + LCD[1] * k
    seen = {}
    for Y in range(y0 + 1, y0 + LCD[3] * k - 1):
        for X in range(x0 + 1, x0 + LCD[2] * k - 1):
            c = tp[X, Y]
            if c not in seen:
                seen[c] = c in anchors or any(on_segment(c, a, b) for a in anchors for b in (TEXT, TEXT_INV))
            odd += not seen[c]
    print(f"render_palette_only: 팔레트 밖 픽셀 {odd}")
    if odd:
        failures.append("render_palette_only")

    # render_lcd_no_overflow: 액정 바로 바깥 한 줄(칸 가운데)이 원본 그대로여야 한다
    ring = [(sx, sy) for sx in range(LCD[0] - 1, LCD[0] + LCD[2] + 1) for sy in (LCD[1] - 1, LCD[1] + LCD[3])]
    ring += [(sx, sy) for sy in range(LCD[1], LCD[1] + LCD[3]) for sx in (LCD[0] - 1, LCD[0] + LCD[2])]
    leak = sum(1 for sx, sy in ring if center(sx, sy) != sp[sx, sy])
    print(f"render_lcd_no_overflow: 액정 밖으로 번진 칸 {leak}")
    if leak:
        failures.append("render_lcd_no_overflow")

    if failures:
        print("실패:", ", ".join(failures))
        sys.exit(1)
    print("통과")


main()
