# 폰 1x 원본을 정수배(2~16배)로 키워 assets/phone/에 저장한다. 원본은 건드리지 않는다.
# 앱은 새 폰(v4, scripts/make-phone-v4.py가 1x 격자에 직접 찍은 그림)을 쓴다.
# 본체 색(설정): scripts/body-palette.json의 역할별 색(몸통·윤곽선·키 옆면 등)만 바꾼다. 액정·키 윗면·통화 키·배경은 그대로.
# 실행: python3 scripts/make-phone-assets.py
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PALETTE = json.loads((ROOT / "scripts/body-palette.json").read_text(encoding="utf-8"))
C = lambda h: tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))
BASE_BODY = PALETTE["base"]
# 본체 색: 이름, 그림 색 → 바꿀 색
BODIES = {}
for key, b in PALETTE["bodies"].items():
    m = {C(PALETTE["colors"][role]): C(b["colors"][role]) for role in PALETTE["roles"]}
    BODIES[key] = (b["name"], {a: c for a, c in m.items() if a != c})


def recolor(im, m):
    out = im.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            px[x, y] = m.get(px[x, y], px[x, y])
    return out


# 폴더 그림: 열림, 닫힘, 사이 그림 3장 (scripts/make-phone-v4.py가 그린 것)
FRAMES = [("phone-open", "phone-open-v4"), ("phone-closed", "phone-closed-v4"), ("phone-fold-1", "phone-fold-1-v4"), ("phone-fold-2", "phone-fold-2-v4"), ("phone-fold-3", "phone-fold-3-v4")]
SCALES = range(2, 17)
sources = {name: Image.open(ROOT / f"design/pixel/{source}@1x.png").convert("RGB") for name, source in FRAMES}
maps = {body: m for body, (_, m) in BODIES.items()}
suffix = lambda body: "" if body == BASE_BODY else f"-{body}"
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
lines.append(f"export const BODY_BASE = '{BASE_BODY}';")
lines.append("export const BODY_COLORS = [" + ", ".join(f"{{ key: '{b}', name: '{n}' }}" for b, (n, _) in BODIES.items()) + "] as const;")
# 앱이 그림 위에 그리는 키 글자·눌림 색도 본체 색을 따른다
ink = {b: {"label": v["colors"]["label"], "line": v["colors"]["line"]} for b, v in PALETTE["bodies"].items()}
lines.append(f"export const BODY_INK: Record<string, {{ label: string; line: string }}> = {json.dumps(ink)};")
lines.append(f"export const BG_COLOR = '{PALETTE['colors']['bg']}';")
lines.append(f"export const LAMP_COLOR = '{PALETTE['colors']['green']}';")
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
