# 앱 효과음을 직접 만든다(외부 소리 없음). 네모파 기반 옛 폰 느낌.
# 실행: python3 scripts/make-sounds.py
import math
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RATE = 44100


def tone(freq, ms, vol=0.35, attack=200, release=400):
    n = int(RATE * ms / 1000)
    out = []
    for i in range(n):
        env = min(1, i / attack) * min(1, (n - i) / release)
        out.append(vol * env * (1 if math.sin(2 * math.pi * freq * i / RATE) >= 0 else -1))
    return out


def silence(ms):
    return [0.0] * int(RATE * ms / 1000)


def save(name, samples):
    path = ROOT / "assets/sounds" / name
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32767)) for s in samples))


# 기능 키(소프트키·방향키·통화·종료) 버튼음: 짧고 높게
save("key-beep.wav", tone(1400, 45))


def dtmf(lo, hi, ms, vol=0.22):
    # 숫자 키 버튼음: 당시 폰 키패드처럼 두 음을 겹친 DTMF 신호음(표준 신호, 직접 합성)
    n = int(RATE * ms / 1000)
    out = []
    for i in range(n):
        env = min(1, i / 150) * min(1, (n - i) / 600)
        out.append(vol * env * (math.sin(2 * math.pi * lo * i / RATE) + math.sin(2 * math.pi * hi * i / RATE)))
    return out


DTMF = {
    "1": (697, 1209), "2": (697, 1336), "3": (697, 1477),
    "4": (770, 1209), "5": (770, 1336), "6": (770, 1477),
    "7": (852, 1209), "8": (852, 1336), "9": (852, 1477),
    "star": (941, 1209), "0": (941, 1336), "hash": (941, 1477),
}
for name, (lo, hi) in DTMF.items():
    save(f"dtmf-{name}.wav", dtmf(lo, hi, 70))
# 80바이트 경고: 낮은 음 두 번
save("warn-beep.wav", tone(520, 70) + silence(50) + tone(520, 70))
# 전송 완료: 올라가는 두 음
save("send-done.wav", tone(880, 90) + silence(30) + tone(1320, 140))
# 일기 저장 완료: 전송보다 한 단계 가볍게, 한 음
save("save-done.wav", tone(1047, 110))
# 미래 문자 도착(가장 강한 연출): 직접 지은 짧은 네 음을 두 번. 당시 문자 수신음 느낌, 특정 벨소리를 본뜨지 않음
phrase = tone(1319, 80) + silence(30) + tone(1047, 80) + silence(30) + tone(1568, 80) + silence(30) + tone(2093, 160)
save("receive.wav", phrase + silence(160) + phrase)
# 수신음 2 "종소리": 내려가는 세 음을 길게 두 번
bell = tone(1760, 140, 0.3) + silence(40) + tone(1319, 140, 0.3) + silence(40) + tone(880, 260, 0.3)
save("receive-2.wav", bell + silence(200) + bell)
# 수신음 3 "삐삐": 높은 짧은 음 네 번씩 두 묶음 (호출기 느낌)
beeps = (tone(2349, 60) + silence(50)) * 4
save("receive-3.wav", beeps + silence(220) + beeps)


def click(ms=12, vol=0.5, seed=1):
    """딸깍: 짧은 잡음 터짐이 빠르게 사그라든다 (플라스틱 부딪히는 소리)"""
    n = int(RATE * ms / 1000)
    x, out = seed, []
    for i in range(n):
        x = (x * 1103515245 + 12345) & 0x7FFFFFFF  # 정해진 잡음 (매번 같은 파일)
        out.append(vol * (x / 0x3FFFFFFF - 1) * (1 - i / n) ** 3)
    return out


# 폴더 열림: 걸쇠가 풀리는 작은 딸깍 + 끝까지 열려 걸리는 큰 딸깍
save("flip-open.wav", click(8, 0.25, 3) + silence(55) + click(16, 0.6, 7))
# 폴더 닫힘: 낮고 둔한 탁 한 번
save("flip-close.wav", [a * 0.8 + b for a, b in zip(click(26, 0.55, 11), tone(180, 26, 0.18, 20, 300))])
print("ok")
