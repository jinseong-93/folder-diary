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


# 폴더 그림: 열림, 닫힘, 사이 그림 3장 (scripts/make-phone-fold.py가 v3로 만든 것)
FRAMES = [("phone-open", "phone-open-v3"), ("phone-closed", "phone-closed-v3"), ("phone-fold-1", "phone-fold-1"), ("phone-fold-2", "phone-fold-2"), ("phone-fold-3", "phone-fold-3")]
SCALES = range(2, 17)
for name, source in FRAMES:
    src = normalize_bg(Image.open(ROOT / f"design/pixel/{source}@1x.png").convert("RGB"))
    for k in SCALES:
        out = src.resize((src.width * k, src.height * k), Image.NEAREST)
        out.save(ROOT / f"assets/phone/{name}-x{k}.png", optimize=True)

# 앱이 배율별로 불러올 표 (require는 글자 그대로 써야 해서 파일로 만든다)
lines = ["// 자동 생성 파일. 직접 고치지 말고 scripts/make-phone-assets.py를 실행한다.", "// 폴더 그림별, 배율별 미리 키운 폰 이미지.", "", "export const PHONE_FRAMES = {"]
for name, _ in FRAMES:
    key = name.removeprefix("phone-").replace("-", "")
    lines.append(f"  {key}: {{")
    lines += [f"    {k}: require('../../assets/phone/{name}-x{k}.png')," for k in SCALES]
    lines.append("  } as Record<number, number>,")
lines.append("};")
(ROOT / "src/phone/phoneImages.generated.ts").write_text("\n".join(lines) + "\n", encoding="utf-8")
print("ok")
