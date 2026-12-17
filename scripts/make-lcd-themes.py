# 액정 색(백라이트) 테마. 폰 그림(v4)의 액정은 그늘 없이 한 가지 바탕색이라, 테마마다 바탕·글자·반전 글자 색만 정한다.
# 결과: src/lcd/lcdThemes.generated.ts (앱이 액정 자리를 덮어 칠할 칸과 색), scripts/lcd-themes.json (화면 검사용)
# 실행: python3 scripts/make-lcd-themes.py (make-phone-v4.py 다음)
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = Image.open(ROOT / "design/pixel/phone-open-v4@1x.png").convert("RGB")
LAYOUT = json.loads((ROOT / "scripts/layout.json").read_text(encoding="utf-8"))
L = LAYOUT["lcd"]
C = lambda h: tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))

# 테마: 바탕, 글자, 반전 글자. BASE는 폰 그림 그대로(덮어 칠하지 않음)
BASE = "blue"
THEMES = {
    "blue": {"name": "파랑", "screen": "#8fd3f5", "ink": "#0b2a4f", "inverse": "#e3f6ff"},
    "green": {"name": "연두", "screen": "#c8c55e", "ink": "#34420e", "inverse": "#e8ee8c"},
    "amber": {"name": "주황", "screen": "#e0a24a", "ink": "#472407", "inverse": "#fde7bd"},
    "mono": {"name": "흑백", "screen": "#c3c8bc", "ink": "#25272b", "inverse": "#eef1ea"},
}

# 그림의 액정 칸이 모두 BASE 바탕색인지 (그늘 칸이 생기면 아래 runs를 다시 만들어야 한다)
cells = {SRC.getpixel((x, y)) for y in range(L["y"], L["y"] + L["h"]) for x in range(L["x"], L["x"] + L["w"])}
assert cells == {C(THEMES[BASE]["screen"])}, f"액정 칸 색이 바탕색 하나가 아님: {cells}"
inner = dict(L)
runs = []
themes = {key: {**t, "shades": []} for key, t in THEMES.items()}

out = {"base": BASE, "inner": inner, "runs": runs, "themes": themes}
(ROOT / "scripts/lcd-themes.json").write_text(json.dumps(out, ensure_ascii=False) + "\n", encoding="utf-8")
(ROOT / "src/lcd/lcdThemes.generated.ts").write_text(
    "// 자동 생성 파일. 직접 고치지 말고 scripts/make-lcd-themes.py를 실행한다.\n"
    "// 액정 안쪽 칸(폰 그림 1도트 단위), 그늘 칸 [x, y, 길이, 그늘 번호], 테마별 색. LCD_BASE는 폰 그림 그대로인 테마.\n\n"
    f"export const LCD_BASE = {json.dumps(BASE)};\n"
    f"export const LCD_INNER = {json.dumps(inner)};\n"
    f"export const LCD_SHADE_RUNS: [number, number, number, number][] = {json.dumps(runs)};\n"
    "export type LcdTheme = { name: string; screen: string; ink: string; inverse: string; shades: string[] };\n"
    f"export const LCD_THEMES: Record<string, LcdTheme> = {json.dumps(themes, ensure_ascii=False)};\n",
    encoding="utf-8",
)
print(inner, list(themes))
