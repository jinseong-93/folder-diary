# 앱 아이콘: 32×32 1x 격자에 폰 덮개 가까이 본 모습(스피커, 얇은 액정 틀, 파랑 액정 위 속이 찬 편지봉투)을 직접 찍는다.
# 색은 폰 그림(v4)과 액정 글자색만. 결과: design/pixel/app-icon@1x.png, @8x 미리보기, assets/icon.png(1024, 32배), assets/favicon.png(64)
# 실행: python3 scripts/make-app-icon.py
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
N = 32
C = lambda h: tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))
OUTLINE = C("#15213b")  # 액정 틀(남색)
LID = C("#cdebf5")
LID_HI = C("#f4fcff")
LID_SH = C("#a8d8ea")
LID_SH2 = C("#7cbad2")
BEZEL = C("#15213b")
BEZEL_HI = C("#2c3d60")
SOFT_HI = C("#2c3d60")
LCD = C("#8fd3f5")
LCD_SH = LCD  # v4 액정은 그늘 없이 한 색
LCD_SH2 = LCD
INK = C("#0b2a4f")  # 파랑 액정 글자색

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

# 스피커 구멍: 알약 모양 (가운데 위, 끝은 그늘색으로 둥글게, 아래는 밝은 테). 액정을 키우려고 한 줄 위로
rect(12, 2, 19, 4, LID_SH)
rect(11, 3, 20, 3, LID_SH)
rect(13, 3, 18, 3, OUTLINE)
rect(12, 4, 19, 4, LID_HI)

# 액정 틀: 앱의 폰 그림처럼 얇게 (틀 1칸 → 테두리 1칸 → 윤곽선 1칸). 2026-12-10 검토자 제안으로 테두리를 줄이고 액정을 키움
FRAME = LID_SH2
FX0, FY0, FX1, FY1 = 2, 6, 29, 29
rect(FX0, FY0, FX1, FY1, FRAME)
rect(FX0 + 1, FY0 + 1, FX1 - 1, FY1 - 1, BEZEL)
rect(FX0 + 1, FY0 + 1, FX1 - 1, FY0 + 1, SOFT_HI)
rect(FX0 + 1, FY0 + 1, FX0 + 1, FY1 - 1, BEZEL_HI)
for x, y in [(FX0, FY0), (FX1, FY0), (FX0, FY1), (FX1, FY1)]:
    px[x, y] = LID  # 둥근 모서리
# 액정: 안쪽 윤곽선 → 바탕 → 위·왼쪽 그늘(v4 액정은 한 색)
LX0, LY0, LX1, LY1 = FX0 + 2, FY0 + 2, FX1 - 2, FY1 - 2
rect(LX0, LY0, LX1, LY1, OUTLINE)
rect(LX0 + 1, LY0 + 1, LX1 - 1, LY1 - 1, LCD)
rect(LX0 + 1, LY0 + 1, LX1 - 1, LY0 + 1, LCD_SH)
rect(LX0 + 1, LY0 + 2, LX0 + 1, LY1 - 1, LCD_SH2)

# 편지봉투 (액정 글자색): 작은 크기에서도 보이게 속을 채운 봉투에 덮개 V를 액정색으로 판다. 18×12
# (표시줄·두 줄 V를 더한 회차는 새 검토자가 "글자처럼 읽히고 웃는 입 같다"고 해 되돌림, 2026-12-10)
ew, eh = 18, 12
ex = (LX0 + LX1 + 1 - ew) // 2 + 1
ey = (LY0 + LY1 + 1 - eh) // 2 + 1
rect(ex, ey, ex + ew - 1, ey + eh - 1, INK)
for x, y in [(ex, ey), (ex + ew - 1, ey), (ex, ey + eh - 1), (ex + ew - 1, ey + eh - 1)]:
    px[x, y] = LCD  # 모서리 한 칸 깎기
# 덮개 V: 위 모서리에서 가운데로 내려오는 선 (왼쪽 반, 오른쪽은 거울)
half = ew // 2
for i in range(half - 1):
    y = ey + 1 + round(i * 6 / (half - 2))
    px[ex + 1 + i, y] = LCD
    px[ex + ew - 2 - i, y] = LCD

# 색 검사: v4 그림의 색과 액정 글자색만
v4 = set(Image.open(ROOT / "design/pixel/phone-open-v4@1x.png").convert("RGB").getdata()) | {INK}
odd = set(im.getdata()) - v4
assert not odd, odd

im.save(ROOT / "design/pixel/app-icon@1x.png")
im.resize((N * 8, N * 8), Image.NEAREST).save(ROOT / "design/pixel/app-icon@8x.png")
im.resize((1024, 1024), Image.NEAREST).save(ROOT / "assets/icon.png", optimize=True)
im.resize((64, 64), Image.NEAREST).save(ROOT / "assets/favicon.png", optimize=True)
print("ok")
