# 새 폰(v3) 그림으로 닫힌 폰과 폴더가 열리는 사이 그림 3장을 만든다. 모두 86×182 1x, v3에 있는 색만 쓴다.
# 덮개 바깥면 = v3 덮개에서 스피커·액정·나사를 지우고 위아래를 뒤집어 몸체 길이만큼 늘린 것. 그 위에 바깥 액정과 수신 램프.
# 결과: design/pixel/phone-closed-v3@1x.png, phone-fold-1/2/3@1x.png, src/phone/fold.generated.ts·scripts/fold.json (바깥 액정·램프 좌표)
# 실행: python3 scripts/make-phone-fold.py  (그 뒤 python3 scripts/make-phone-assets.py)
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = Image.open(ROOT / "design/pixel/phone-open-v3@1x.png").convert("RGB")
W, H = SRC.size
BG = (0xE3, 0xCB, 0xB3)
C = lambda h: tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))
OUT, SHELL, SHELL2, EDGE, EDGE2, BEZEL, SCREEN, HILITE = (
    C("#252330"), C("#eee6ec"), C("#e4dae4"), C("#a095ac"), C("#968da4"), C("#bec7c9"), C("#c8c55e"), C("#fcf6ef"),
)
LAMP_OFF, LAMP_RIM = C("#837e8c"), C("#706979")
SOFT_HILITE = C("#dad4dd")

LID_END = 76  # 덮개는 0~75줄, 76줄부터 경첩·몸체
HINGE_END = 89  # 경첩(원통)은 76~88줄. 닫힌 덮개는 89줄부터 덮는다
BODY_BOTTOM = 175  # 닫힌 덮개 끝줄 (그 아래로 몸체 바닥이 조금 보여 두께가 느껴진다)


def rows(im, y0, y1):
    return [[im.getpixel((x, y)) for x in range(W)] for y in range(y0, y1)]


def lid_shell():
    """v3 덮개(0~75줄)에서 스피커·액정 테두리·나사를 지운 덮개 껍데기 (줄 목록)"""
    lid = rows(SRC, 0, LID_END)
    for y, row in enumerate(lid):
        if 9 <= y <= 13:  # 스피커
            for x in range(33, 53):
                row[x] = SHELL
        if 16 <= y <= 67:  # 액정 테두리와 옆면 잔무늬를 지운다 (바깥 3칸 외곽선·그림자만 남김)
            # 16줄은 액정 틀 윗줄만 있다 (2026-12-09 액정을 키우며 한 줄 올림). 양옆 밝은 칸은 남긴다
            for x in range(6, W - 6) if y == 16 else range(3, W - 3):
                row[x] = SHELL
            if y >= 60:  # 아래쪽 어두운 띠: 4줄은 체크 무늬로 섞고 그 아래는 어두운 색 (폭 전체)
                for x in range(3, W - 3):
                    row[x] = SHELL2 if y >= 64 or (x + y) % 2 else SHELL
        if 68 <= y <= 73:  # 나사
            for x in list(range(6, 16)) + list(range(W - 16, W - 5)):
                if row[x] not in (OUT,) and x not in (0, 1, 2, W - 1, W - 2, W - 3):
                    row[x] = SHELL2
    return lid


def stretch(lines, n, at):
    """줄 at을 반복해 n줄로 늘린다"""
    return lines[:at] + [list(lines[at]) for _ in range(n - len(lines))] + lines[at:]


def squash_cols(lines, n):
    """세로로 n줄이 되게 누르되 열마다 따로: 열의 위·아래 끝(외곽선)은 꼭 남겨 둥근 끝 외곽선이 끊기지 않게"""
    m = len(lines)
    out = [[BG] * W for _ in range(n)]
    s = (n - 1) / (m - 1)
    for x in range(W):
        ys = [y for y in range(m) if lines[y][x] != BG]
        if not ys:
            continue
        top, bot = ys[0], ys[-1]
        nt, nb = round(top * s), round(bot * s)
        for yy in range(nt, nb + 1):
            src = top if yy == nt else bot if yy == nb else top + round((yy - nt) * (bot - top) / max(1, nb - nt))
            out[yy][x] = lines[src][x]
    return out


def squash(lines, n):
    """가장 가까운 줄을 골라 n줄로 줄인다 (첫 줄·끝 줄은 남긴다)"""
    m = len(lines)
    if n <= 1:
        return [lines[0]]
    return [lines[round(i * (m - 1) / (n - 1))] for i in range(n)]


def base_body():
    """v3에서 덮개를 지운 몸체 (76줄 위는 배경). 경첩 원통 위 외곽선을 막는다"""
    im = SRC.copy()
    for y in range(LID_END):
        for x in range(W):
            im.putpixel((x, y), BG)
    # 76~77줄 양 끝은 덮개 아래 모서리였다. 덮개를 지우면 어깨 위로 삐져나오니, 78줄 폭 밖은 지우고 76줄은 어깨 윗선으로
    row78 = [x for x in range(W) if im.getpixel((x, LID_END + 2)) != BG]
    lo, hi = row78[0], row78[-1]
    for x in range(W):
        if not lo <= x <= hi:
            im.putpixel((x, LID_END + 1), BG)
        if x < 17 or x > 68:
            im.putpixel((x, LID_END), OUT if lo + 1 <= x <= hi - 1 else BG)
    return im


def paste(im, lines, y0):
    for i, row in enumerate(lines):
        for x, c in enumerate(row):
            if c != BG:
                im.putpixel((x, y0 + i), c)


def outer_lid(ratio=1.0):
    """덮개 바깥면: 껍데기를 뒤집고(경첩 쪽이 위) 몸체 길이로 늘린 뒤 바깥 액정·램프를 찍는다. ratio < 1이면 경첩 쪽으로 눌린 모습"""
    # 경첩 쪽 끝은 좁아지는 모서리(원래 73~75줄)를 버리고 몸체 폭 그대로 곧게 시작한다
    shell = lid_shell()[:73][::-1]
    top = [BG] + [OUT] * (W - 2) + [BG]
    n = BODY_BOTTOM - HINGE_END + 1
    lines = stretch([top] + shell, n, 40)
    if ratio < 1:
        lines = squash_cols(lines, round(n * ratio))
    # 바깥 액정: 가운데, 위에서 16줄 아래. 테두리(EDGE 1칸) → 베젤(2칸) → 외곽선(1칸) → 화면
    ow, oh = 38, max(9, round(25 * ratio))
    ox, oy = (W - ow) // 2, round(16 * ratio)
    for y in range(oh):
        for x in range(ow):
            d = min(x, y, ow - 1 - x, oh - 1 - y)
            c = EDGE if d == 0 else BEZEL if d <= 2 else OUT if d == 3 else SCREEN
            # 모서리는 한 칸 깎는다
            if (x in (0, ow - 1)) and (y in (0, oh - 1)):
                c = lines[oy + y][ox + x]
            lines[oy + y][ox + x] = c
    # 베젤 윗면 반사 한 줄 (열린 폰 액정 베젤처럼 은은하게)
    for x in range(ox + 2, ox + ow - 2):
        lines[oy + 1][x] = SOFT_HILITE
    screen = {"x": ox + 4, "y": HINGE_END + oy + 4, "w": ow - 8, "h": oh - 8}
    if ratio < 1:  # 기울어지면 램프는 안 보인다
        return lines, screen, None
    # 수신 램프: 바깥 액정 위 가운데, 4×2 (꺼진 색). 켜진 색은 앱이 덮어 칠한다
    lw, lh = 4, 2
    lx, ly = (W - lw) // 2, oy - 5
    for y in range(-1, lh + 1):
        for x in range(-1, lw + 1):
            edge = y in (-1, lh) or x in (-1, lw)
            if edge and (y in (-1, lh)) and (x in (-1, lw)):
                continue
            lines[ly + y][lx + x] = LAMP_RIM if edge else LAMP_OFF
    lamp = {"x": lx, "y": HINGE_END + ly, "w": lw, "h": lh}
    return lines, screen, lamp


def frame_closed():
    im = base_body()
    lines, screen, lamp = outer_lid()
    paste(im, lines, HINGE_END)
    return im, screen, lamp


def frame_outer(ratio):
    """덮개 바깥면이 경첩 쪽으로 눌려 보이는 그림 (열리기 시작)"""
    im = base_body()
    lines, _, _ = outer_lid(ratio)
    paste(im, lines, HINGE_END)
    return im


def frame_edge():
    """덮개를 옆에서 본 순간: 경첩 위에 얇은 띠"""
    im = base_body()
    band = [OUT, HILITE, SHELL2, EDGE, EDGE2, OUT]
    insets = [3, 1, 0, 0, 1, 3]  # 끝을 둥글게
    y0 = LID_END - len(band) + 1
    for i, (c, inset) in enumerate(zip(band, insets)):
        for x in range(inset, W - inset):
            end = x in (inset, W - 1 - inset)
            im.putpixel((x, y0 + i), OUT if end else c)
    return im


def frame_inner(ratio):
    """덮개 안쪽(액정 면)이 경첩 위로 눌려 보이는 그림 (거의 열림). 액정은 꺼진 색"""
    im = base_body()
    lid = rows(SRC, 0, LID_END)
    lines = squash_cols(lid, round(LID_END * ratio))
    # 덮개 아래 끝과 경첩 사이 외곽선 (열린 그림처럼)
    lines[-1] = [OUT if c != BG else BG for c in lines[-1]]
    paste(im, lines, LID_END - len(lines))
    return im


closed, screen, lamp = frame_closed()
frames = {"phone-closed-v3": closed, "phone-fold-1": frame_outer(0.5), "phone-fold-2": frame_edge(), "phone-fold-3": frame_inner(0.55)}
palette = set(SRC.get_flattened_data())
for name, im in frames.items():
    extra = set(im.get_flattened_data()) - palette
    assert not extra, f"{name}: v3에 없는 색 {extra}"
    im.save(ROOT / f"design/pixel/{name}@1x.png")
    im.resize((W * 8, H * 8), Image.NEAREST).save(ROOT / f"design/pixel/{name}@8x.png")

(ROOT / "src/phone/fold.generated.ts").write_text(
    "// 자동 생성 파일. 직접 고치지 말고 scripts/make-phone-fold.py를 실행한다.\n"
    "// 닫힌 폰의 바깥 액정 화면과 수신 램프 자리 (1x 칸 = 폰 그림 1도트).\n\n"
    f"export const OUTER_LCD = {json.dumps(screen)};\n"
    f"export const LAMP = {json.dumps(lamp)};\n",
    encoding="utf-8",
)
# 화면 검사(check-render.py)가 읽는 같은 좌표
(ROOT / "scripts/fold.json").write_text(json.dumps({"outerLcd": screen, "lamp": lamp}) + "\n", encoding="utf-8")
print(screen, lamp)
