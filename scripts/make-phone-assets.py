# 폰 1x 원본을 정수배(2~16배)로 키워 assets/phone/에 저장한다. 원본은 건드리지 않는다.
# 앱은 새 폰(v3, scripts/make-phone-v3.py로 정리한 그림)을 쓴다.
# 실행: python3 scripts/make-phone-assets.py
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BG = (0xE3, 0xCB, 0xB3)


def normalize_bg(im):
    # 배경 근처의 미세하게 다른 색(Gemini 재샘플링 흔적)을 배경색 하나로 맞춘다.
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b = px[x, y]
            if abs(r - BG[0]) <= 6 and abs(g - BG[1]) <= 6 and abs(b - BG[2]) <= 6:
                px[x, y] = BG
    return im


for name, source in [("phone-open", "phone-open-v3"), ("phone-closed", "phone-closed")]:
    src = normalize_bg(Image.open(ROOT / f"design/pixel/{source}@1x.png").convert("RGB"))
    for k in range(2, 17):
        out = src.resize((src.width * k, src.height * k), Image.NEAREST)
        out.save(ROOT / f"assets/phone/{name}-x{k}.png", optimize=True)
print("ok")
