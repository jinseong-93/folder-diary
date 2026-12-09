# 앱 아이콘: 32×32 1x 격자에 폰 덮개 가까이 본 모습(스피커, 액정 틀, 연두 액정 위 편지봉투)을 직접 찍는다.
# 색은 폰 그림(v3)과 액정 글자색만. 결과: design/pixel/app-icon@1x.png, @8x 미리보기, assets/icon.png(1024, 32배), assets/favicon.png(64)
# 실행: python3 scripts/make-app-icon.py
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
N = 32
C = lambda h: tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))
OUTLINE = C("#252330")
LID = C("#e4dae4")
LID_HI = C("#eee6ec")
LID_HI2 = C("#fcf6ef")
LID_SH = C("#c9becc")
LID_SH2 = C("#a095ac")
BEZEL = C("#bec7c9")
BEZEL_HI = C("#d8dcdf")
LCD = C("#c8c55e")
LCD_SH = C("#989744")
LCD_SH2 = C("#a6a442")
INK = C("#34420e")

im = Image.new("RGB", (N, N), LID)
px = im.load()


def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px[x, y] = c


# 그림자: 덮개 아래쪽이 어둡고, 양옆 끝 한 줄도 살짝 어둡다 (아이폰이 모서리를 둥글게 잘라 가장자리는 얇게)
rect(0, 0, 0, N - 1, LID_SH)
rect(N - 1, 0, N - 1, N - 1, LID_SH)
rect(0, 30, N - 1, N - 1, LID_SH)
rect(0, 31, N - 1, N - 1, LID_SH2)
# 덩어리 밝은 면: 위쪽 빛 (맨 윗줄은 아이폰 모서리에 잘려 한 줄만)
rect(1, 1, N - 2, 1, LID_HI)

# 스피커 구멍: 알약 모양 (가운데 위, 끝은 그늘색으로 둥글게, 아래는 밝은 테)
rect(12, 3, 19, 5, LID_SH)
rect(11, 4, 20, 4, LID_SH)
rect(13, 4, 18, 4, OUTLINE)
rect(12, 5, 19, 5, LID_HI)

# 액정 틀: 폰 그림처럼 검은 테 없이, 위·왼쪽은 밝은 테, 아래·오른쪽은 그늘 테
rect(3, 8, 28, 27, LID_SH)
rect(3, 8, 28, 8, LID_HI)
rect(3, 8, 3, 27, LID_HI)
rect(4, 9, 27, 26, BEZEL)
rect(4, 9, 27, 9, BEZEL_HI)
rect(4, 9, 4, 26, BEZEL_HI)
# 액정: 안쪽 윤곽선 → 바탕 → 위·왼쪽 그늘(v3 액정과 같은 방식)
rect(6, 11, 25, 24, OUTLINE)
rect(7, 12, 24, 23, LCD)
rect(7, 12, 24, 12, LCD_SH)
rect(7, 13, 7, 23, LCD_SH2)

# 편지봉투 (액정 글자색 1비트): 14×9 테두리, 덮개 V는 위쪽 절반에서 끝난다 (아래 3줄은 비워 봉투로 읽히게)
ex, ey, ew, eh = 9, 14, 14, 9
rect(ex, ey, ex + ew - 1, ey, INK)
rect(ex, ey + eh - 1, ex + ew - 1, ey + eh - 1, INK)
rect(ex, ey, ex, ey + eh - 1, INK)
rect(ex + ew - 1, ey, ex + ew - 1, ey + eh - 1, INK)
# 왼쪽 반의 V (가로 칸, 세로 줄). 오른쪽은 거울
for x, y in [(10, 15), (11, 16), (12, 16), (13, 17), (14, 18), (15, 18)]:
    px[x, y] = INK
    px[ex + ew - 1 - (x - ex), y] = INK

# 색 검사: v3 그림의 색과 액정 글자색만
v3 = set(Image.open(ROOT / "design/pixel/phone-open-v3@1x.png").convert("RGB").getdata()) | {INK}
odd = set(im.getdata()) - v3
assert not odd, odd

im.save(ROOT / "design/pixel/app-icon@1x.png")
im.resize((N * 8, N * 8), Image.NEAREST).save(ROOT / "design/pixel/app-icon@8x.png")
im.resize((1024, 1024), Image.NEAREST).save(ROOT / "assets/icon.png", optimize=True)
im.resize((64, 64), Image.NEAREST).save(ROOT / "assets/favicon.png", optimize=True)
print("ok")
