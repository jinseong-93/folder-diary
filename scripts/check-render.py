# 화면 검사: render_integer_scale, render_safe_area, render_palette_only, render_lcd_no_overflow
# 사용: python3 scripts/check-render.py <스크린샷.png> '<shot.js가 출력한 JSON>'
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BG = (0xE3, 0xCB, 0xB3)
LCD = (39, 53, 76, 76)  # src/phone/layout.ts 와 같은 값
VIEW = (20, 48, 114, 242)  # src/phone/layout.ts 의 VIEW (화면에 보여 줄 부분)
TEXT = (0x34, 0x42, 0x0E)
TEXT_INV = (0xE8, 0xEE, 0x8C)


def load_source():
    im = Image.open(ROOT / "design/pixel/phone-open@1x.png").convert("RGB")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b = px[x, y]
            if abs(r - BG[0]) <= 6 and abs(g - BG[1]) <= 6 and abs(b - BG[2]) <= 6:
                px[x, y] = BG
    return im


# 숫자 키 옆 글자 자리 (src/phone/layout.ts의 DIGIT_BOX 오른쪽 LABEL_ROOM칸). 글자를 그린 곳이라 원본과 비교하지 않는다.
DIGITS = [(45, 227, 6, 8), (73, 227, 8, 8), (103, 227, 8, 8), (43, 244, 8, 8), (73, 244, 8, 8), (103, 244, 8, 8),
          (43, 261, 8, 8), (73, 261, 8, 8), (103, 261, 8, 8), (73, 277, 8, 9)]
LABEL_ZONES = [(x + w, y - 2, 8, h + 4) for x, y, w, h in DIGITS]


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
    k = round(ph["width"] * dpr / 153)
    vx, vy, vw, vh = VIEW
    in_view = lambda sx, sy: vx <= sx < vx + vw and vy <= sy < vy + vh
    src = load_source()
    sp, tp = src.load(), shot.load()
    failures = []

    # render_integer_scale
    # (1) 칸마다 가운데 픽셀이 1x 원본과 같아야 한다. 배율이 정수가 아니면 153칸을 지나며 어긋남이 쌓여 걸린다.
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

    ratio, left, top = max((block_match(left + dx, top + dy), left + dx, top + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1))
    palette = set(sp[x, y] for x in range(153) for y in range(331))
    blended = total = 0
    for Y in range(top + vy * k, top + (vy + vh) * k):
        for X in range(left + vx * k, left + (vx + vw) * k):
            if in_lcd((X - left) // k, (Y - top) // k):
                continue
            total += 1
            blended += tp[X, Y] not in palette
    print(f"render_integer_scale: 배율 {k}, 칸 일치 {ratio:.4%}, 섞인 색 {blended / total:.4%}")
    if abs(ph["width"] * dpr - 153 * k) > 0.01 or ratio < 0.995 or blended / total > 0.001:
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
