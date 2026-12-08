# 액정 색(백라이트) 테마. 폰 그림의 액정 안쪽(바탕색과 그늘 몇 가지)을 재서, 테마마다 같은 비율로 어두운 그늘 색을 만든다.
# 결과: src/lcd/lcdThemes.generated.ts (앱이 액정 자리를 덮어 칠할 칸과 색), scripts/lcd-themes.json (화면 검사용)
# 실행: python3 scripts/make-lcd-themes.py
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = Image.open(ROOT / "design/pixel/phone-open-v3@1x.png").convert("RGB")
LAYOUT = json.loads((ROOT / "scripts/layout.json").read_text(encoding="utf-8"))
L = LAYOUT["lcd"]
OUT = (0x25, 0x23, 0x30)
hexc = lambda c: "#%02x%02x%02x" % c
C = lambda h: tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))

# 테마: 바탕, 글자, 반전 글자. green은 폰 그림 그대로(덮어 칠하지 않음)
THEMES = {
    "green": {"name": "연두", "screen": "#c8c55e", "ink": "#34420e", "inverse": "#e8ee8c"},
    "blue": {"name": "파랑", "screen": "#7fb4cc", "ink": "#0f2b42", "inverse": "#d9eff8"},
    "amber": {"name": "주황", "screen": "#e0a24a", "ink": "#472407", "inverse": "#fde7bd"},
    "mono": {"name": "흑백", "screen": "#c3c8bc", "ink": "#25272b", "inverse": "#eef1ea"},
}

# 액정 안쪽: 액정 사각형에서 외곽선(OUT)에 닿을 때까지 넓힌 칸들
seen, stack = set(), [(L["x"] + L["w"] // 2, L["y"] + L["h"] // 2)]
while stack:
    x, y = stack.pop()
    if (x, y) in seen or SRC.getpixel((x, y)) == OUT:
        continue
    seen.add((x, y))
    stack += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
xs, ys = [x for x, _ in seen], [y for _, y in seen]
inner = {"x": min(xs), "y": min(ys), "w": max(xs) - min(xs) + 1, "h": max(ys) - min(ys) + 1}
assert len(seen) == inner["w"] * inner["h"], "액정 안쪽이 사각형이 아님"

base = C(THEMES["green"]["screen"])
shades = sorted({SRC.getpixel(p) for p in seen} - {base})
# 그늘 색: 바탕색에 대한 밝기 비율 (채널 평균)
factor = {c: sum(c[i] / base[i] for i in range(3)) / 3 for c in shades}
runs = []  # [x, y, 길이, 그늘 번호]
for y in range(inner["y"], inner["y"] + inner["h"]):
    x = inner["x"]
    while x < inner["x"] + inner["w"]:
        c = SRC.getpixel((x, y))
        n = 1
        while x + n < inner["x"] + inner["w"] and SRC.getpixel((x + n, y)) == c:
            n += 1
        if c != base:
            runs.append([x, y, n, shades.index(c)])
        x += n

themes = {}
for key, t in THEMES.items():
    s = C(t["screen"])
    shade = [hexc(tuple(min(255, round(s[i] * factor[c])) for i in range(3))) for c in shades]
    if key == "green":
        shade = [hexc(c) for c in shades]
    themes[key] = {**t, "shades": shade}

out = {"inner": inner, "runs": runs, "themes": themes}
(ROOT / "scripts/lcd-themes.json").write_text(json.dumps(out, ensure_ascii=False) + "\n", encoding="utf-8")
(ROOT / "src/lcd/lcdThemes.generated.ts").write_text(
    "// 자동 생성 파일. 직접 고치지 말고 scripts/make-lcd-themes.py를 실행한다.\n"
    "// 액정 안쪽 칸(폰 그림 1도트 단위), 그늘 칸 [x, y, 길이, 그늘 번호], 테마별 색.\n\n"
    f"export const LCD_INNER = {json.dumps(inner)};\n"
    f"export const LCD_SHADE_RUNS: [number, number, number, number][] = {json.dumps(runs)};\n"
    "export type LcdTheme = { name: string; screen: string; ink: string; inverse: string; shades: string[] };\n"
    f"export const LCD_THEMES: Record<string, LcdTheme> = {json.dumps(themes, ensure_ascii=False)};\n",
    encoding="utf-8",
)
print(inner, len(runs), [hexc(c) for c in shades])
