# 숫자 키 옆 글자의 실제 잉크 크기(갈무리7 글꼴 픽셀)를 잰다. 글자 칸(8픽셀)이 아니라 실제로 칠해진 부분 기준.
# 결과: src/phone/keyLabels.generated.ts — [왼쪽 여백, 폭, 줄 위에서의 시작, 높이]
# 실행: python3 scripts/gen-key-labels.py
import json
import re
from pathlib import Path

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
f = TTFont(ROOT / "node_modules/galmuri/dist/Galmuri7.ttf")
cmap, glyf, hmtx = f.getBestCmap(), f["glyf"], f["hmtx"]
BASELINE = 8  # 줄 높이 9픽셀일 때 기준선은 줄 위에서 8픽셀 아래

STRINGS = list("ㅣㅡㄱㅋㄴㄹㄷㅌㅂㅍㅅㅎㅈㅊㅇㅁ") + ["ㄱㅋ", "ㄴㄹ", "ㄷㅌ", "ㅂㅍ", "ㅅㅎ", "ㅈㅊ", "ㅇㅁ"] + [".,?", "ABC", "DEF", "GHI", "JKL", "MNO", "PQRS", "TUV", "WXYZ", "@:/"]
STRINGS += ["abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz", "모드", "띄기"]
# 기호 모드: src/input/symbols.ts의 기호 표에서 글자를, 0 키에는 다음 쪽 표시
SYM = re.search(r"SYMBOL_PAGES[^=]*= \[(.*?)\n\];", (ROOT / "src/input/symbols.ts").read_text(encoding="utf-8"), re.S).group(1)
# 기호 표 안의 글자를 모두 꺼낸다 (기호에 [ ]가 있어 줄 단위로 따옴표 안만 본다)
STRINGS += [m[1] for m in re.findall(r"(['\"])(.*?)\1,?(?= |$|\n|\])", SYM)]
STRINGS += ["▶"]
STRINGS = list(dict.fromkeys(STRINGS))

out = {}
for s in STRINGS:
    x = 0
    lo = hi = top = bot = None
    for ch in s:
        g = glyf[cmap[ord(ch)]]
        if g.numberOfContours:
            l, r = x + g.xMin, x + g.xMax
            lo = l if lo is None else min(lo, l)
            hi = r if hi is None else max(hi, r)
            top = g.yMax if top is None else max(top, g.yMax)
            bot = g.yMin if bot is None else min(bot, g.yMin)
        x += hmtx[cmap[ord(ch)]][0]
    out[s] = [lo // 100, (hi - lo) // 100, BASELINE - top // 100, (top - bot) // 100]

(ROOT / "src/phone/keyLabels.generated.ts").write_text(
    "// 자동 생성 파일. 직접 고치지 말고 scripts/gen-key-labels.py를 실행한다.\n"
    "// 글자별 실제 잉크 상자 (갈무리7 글꼴 픽셀): [왼쪽 여백, 폭, 줄 위에서의 시작, 높이]\n\n"
    "export const LABEL_INK: Record<string, [number, number, number, number]> = "
    + json.dumps(out, ensure_ascii=False)
    + ";\n",
    encoding="utf-8",
)
print(out)
