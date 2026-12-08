# 폰 1x 원본을 정수배(2~16배)로 키워 assets/phone/에 저장한다. 원본은 건드리지 않는다.
# 앱은 새 폰(v3, scripts/make-phone-v3.py로 정리한 그림)을 쓴다.
# 본체 색(설정): 몸체·키의 보라빛 회색 계열만 색상을 바꾸고 밝기는 그대로 둔다. 액정·액정 틀·통화 키·윤곽선·배경은 그대로.
# 실행: python3 scripts/make-phone-assets.py
import colorsys
import json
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


# 본체 색: 이름, 색상(0~1), 채도 배수, 채도 더하기. silver는 원본 그대로
BODIES = {
    "silver": ("은색", None),
    "pink": ("분홍", (0.96, 1.6, 0.06)),
    "sky": ("하늘", (0.57, 1.6, 0.06)),
    "mint": ("민트", (0.44, 1.3, 0.05)),
}


def is_body(c):
    # 몸체·키 계열: 보라빛(색상 0.66~0.92), 너무 어둡지 않고(윤곽선·키 숫자는 제외) 채도가 낮은 색
    h, l, s = colorsys.rgb_to_hls(*(v / 255 for v in c))
    return 0.66 <= h <= 0.92 and l >= 0.3 and s < 0.35


def body_map(colors, spec):
    if spec is None:
        return {}
    hue, mul, add = spec
    m = {}
    for c in colors:
        if is_body(c):
            _, l, s = colorsys.rgb_to_hls(*(v / 255 for v in c))
            r, g, b = colorsys.hls_to_rgb(hue, l, min(1, s * mul + add))
            m[c] = (round(r * 255), round(g * 255), round(b * 255))
    return m


def recolor(im, m):
    out = im.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            px[x, y] = m.get(px[x, y], px[x, y])
    return out


# 폴더 그림: 열림, 닫힘, 사이 그림 3장 (scripts/make-phone-fold.py가 v3로 만든 것)
FRAMES = [("phone-open", "phone-open-v3"), ("phone-closed", "phone-closed-v3"), ("phone-fold-1", "phone-fold-1"), ("phone-fold-2", "phone-fold-2"), ("phone-fold-3", "phone-fold-3")]
SCALES = range(2, 17)
sources = {name: normalize_bg(Image.open(ROOT / f"design/pixel/{source}@1x.png").convert("RGB")) for name, source in FRAMES}
colors = set().union(*(set(im.getdata()) for im in sources.values()))
maps = {body: body_map(colors, spec) for body, (_, spec) in BODIES.items()}
suffix = lambda body: "" if body == "silver" else f"-{body}"
for body, m in maps.items():
    for name, src in sources.items():
        im = recolor(src, m)
        for k in SCALES:
            im.resize((im.width * k, im.height * k), Image.NEAREST).save(ROOT / f"assets/phone/{name}{suffix(body)}-x{k}.png", optimize=True)

# 화면 검사(check-render.py)가 본체 색별 원본 색을 알 수 있게 바뀐 색 표를 남긴다
hexc = lambda c: "#%02x%02x%02x" % c
(ROOT / "scripts/body-themes.json").write_text(
    json.dumps({b: {"name": BODIES[b][0], "map": {hexc(a): hexc(c) for a, c in sorted(m.items())}} for b, m in maps.items()}, ensure_ascii=False, indent=1) + "\n",
    encoding="utf-8",
)

# 앱이 배율별로 불러올 표 (require는 글자 그대로 써야 해서 파일로 만든다)
lines = ["// 자동 생성 파일. 직접 고치지 말고 scripts/make-phone-assets.py를 실행한다.", "// 본체 색별, 폴더 그림별, 배율별 미리 키운 폰 이미지.", ""]
lines.append("export const BODY_COLORS = [" + ", ".join(f"{{ key: '{b}', name: '{n}' }}" for b, (n, _) in BODIES.items()) + "] as const;")
lines += ["", "export const PHONE_BODIES = {"]
for body in BODIES:
    lines.append(f"  {body}: {{")
    for name, _ in FRAMES:
        key = name.removeprefix("phone-").replace("-", "")
        lines.append(f"    {key}: {{")
        lines += [f"      {k}: require('../../assets/phone/{name}{suffix(body)}-x{k}.png')," for k in SCALES]
        lines.append("    } as Record<number, number>,")
    lines.append("  },")
lines.append("};")
(ROOT / "src/phone/phoneImages.generated.ts").write_text("\n".join(lines) + "\n", encoding="utf-8")
print("ok")
