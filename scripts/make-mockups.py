# 목업 합치기: make-mockups.js가 찍은 화면에 갈무리 문구와 도트 테두리를 씌워 design/mockup/에 저장한다. 사용: python3 scripts/make-mockups.py <찍은 화면 폴더>
# 색은 폰 그림(v4)에 있는 색만 쓴다. 문구는 갈무리11을 제 크기(12px)로 찍어 정수배로 키운다(도트가 흐려지지 않게).
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
RAW = Path(sys.argv[1])
OUT = ROOT / "design" / "mockup"
OUT.mkdir(parents=True, exist_ok=True)
FONTS = ROOT / "node_modules" / "galmuri" / "dist"
NATIVE = 12  # 갈무리11이 도트 격자에 딱 맞는 크기

# v4 폰 그림의 색
INK = (0x15, 0x21, 0x3B)    # 액정 틀(남색)
PALE = (0xF4, 0xFC, 0xFF)   # 몸체 밝은 면
LILAC = (0xCD, 0xEB, 0xF5)  # 몸체 (하늘색, 이름은 지난 v3의 연보라에서)
SHADE = (0x7C, 0xBA, 0xD2)  # 몸체 그늘
BEIGE = (0x1B, 0x2A, 0x5C)  # 앱 바탕 (남색, 이름은 지난 v3의 베이지에서)

W, H = 1320, 2868          # 6.9인치 앱스토어 스크린샷
SCREEN = (1020, 2214)      # make-mockups.js의 340×738×3
U = 6                      # 테두리 도트 한 칸
BEZEL = 6 * U


def text_image(text, bold, scale, color):
    """갈무리11을 12px로 1비트 렌더링한 뒤 scale배 최근접 확대"""
    font = ImageFont.truetype(str(FONTS / ("Galmuri11-Bold.ttf" if bold else "Galmuri11.ttf")), NATIVE)
    left, top, right, bottom = font.getbbox(text)
    im = Image.new("1", (right - left + 2, NATIVE + 4), 0)
    d = ImageDraw.Draw(im)
    d.fontmode = "1"
    d.text((1 - left, 1), text, font=font, fill=1)
    im = im.crop(im.getbbox())
    mask = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    out = Image.new("RGBA", mask.size, color + (0,))
    out.putalpha(mask.convert("L"))
    return out


def stepped_rect(size, radius, unit, color):
    """모서리를 unit 크기 계단으로 깎은 사각형 (도트 그림처럼)"""
    w, h = size
    im = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    n = radius // unit
    for i in range(n):
        # 원에 가깝게: i번째 줄에서 깎을 칸 수
        cut = n - int(round((n * n - (n - i - 0.5) ** 2) ** 0.5))
        y0, y1 = i * unit, (i + 1) * unit
        d.rectangle([cut * unit, y0, w - cut * unit - 1, y1 - 1], fill=color)
        d.rectangle([cut * unit, h - y1, w - cut * unit - 1, h - y0 - 1], fill=color)
    d.rectangle([0, n * unit, w - 1, h - n * unit - 1], fill=color)
    return im


def paste_center(canvas, im, cy):
    canvas.alpha_composite(im, ((canvas.width - im.width) // 2, cy))


def portrait(name, shot, title, sub, bg):
    canvas = Image.new("RGBA", (W, H), bg + (255,))
    t = text_image(title, True, 7, INK)
    s = text_image(sub, False, 4, INK)
    paste_center(canvas, t, 170)
    paste_center(canvas, s, 170 + t.height + 54)
    # 기기 테두리: 바깥 계단 사각형(외곽선색) 안에 화면
    sw, sh = SCREEN
    dw, dh = sw + 2 * BEZEL, sh + 2 * BEZEL
    dx, dy = (W - dw) // 2, H - dh - 60
    canvas.alpha_composite(stepped_rect((dw + 2 * U, dh + 2 * U), 22 * U, U, SHADE), (dx - U, dy - U))
    canvas.alpha_composite(stepped_rect((dw, dh), 20 * U, U, INK), (dx, dy))
    screen = Image.open(RAW / f"{shot}.png").convert("RGBA")
    assert screen.size == SCREEN, (shot, screen.size)
    mask = stepped_rect(SCREEN, 14 * U, U, (255, 255, 255)).getchannel("A")
    canvas.paste(screen, (dx + BEZEL, dy + BEZEL), mask)
    canvas.convert("RGB").save(OUT / f"{name}.png")
    print(OUT / f"{name}.png")


def phone_crop(path):
    """찍은 화면에서 폰만 잘라 낸다. 앱 바탕색은 투명하게 (폰 둘레의 둥근 모서리 밖이 비치도록)"""
    im = Image.open(path).convert("RGBA")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            if px[x, y][:3] == BEIGE:
                px[x, y] = (0, 0, 0, 0)
    return im.crop(im.getbbox())


def banner():
    BW, BH = 2560, 1440
    canvas = Image.new("RGBA", (BW, BH), LILAC + (255,))
    phones = [phone_crop(RAW / f"trio-{i}.png") for i in (1, 2, 3)]
    gap = 60
    total = sum(p.width for p in phones) + gap * (len(phones) - 1)
    x = BW - 140 - total
    for p in phones:
        canvas.alpha_composite(p, (x, (BH - p.height) // 2))
        x += p.width + gap
    left = BW - 140 - total
    t = text_image("80바이트 일기", True, 7, INK)
    lines = [text_image(s, False, 4, INK) for s in ("2000년대 폴더폰으로", "하루 한 통 문자 일기")]
    block = t.height + 70 + sum(l.height for l in lines) + 30 * (len(lines) - 1)
    y = (BH - block) // 2
    tx = max(140, (left - t.width) // 2)
    canvas.alpha_composite(t, (tx, y))
    y += t.height + 70
    for l in lines:
        canvas.alpha_composite(l, (tx, y))
        y += l.height + 30
    canvas.convert("RGB").save(OUT / "banner.png")
    print(OUT / "banner.png")


portrait("1-arrival", "arrival", "미래의 나에게 문자를", "정한 날 아침 9시에 도착해요", PALE)
portrait("2-compose", "compose", "하루를 80바이트로", "천지인 키패드로 꾹꾹 눌러 쓰는 한 통", LILAC)
portrait("3-ringing", "ringing", "닫힌 폰이 울리면", "수신 램프가 깜빡이는 그 느낌 그대로", PALE)
portrait("4-letter", "letter", "1년 전의 내가 보낸 문자", "도착하기 전에는 열어 볼 수 없어요", LILAC)
portrait("5-calendar", "calendar", "달력에 쌓이는 하루", "일기는 이 아이폰에만 저장돼요", PALE)
banner()
