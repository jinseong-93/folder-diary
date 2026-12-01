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


# 키 버튼음: 짧고 높게
save("key-beep.wav", tone(1400, 45))
# 80바이트 경고: 낮은 음 두 번
save("warn-beep.wav", tone(520, 70) + silence(50) + tone(520, 70))
# 전송 완료: 올라가는 두 음
save("send-done.wav", tone(880, 90) + silence(30) + tone(1320, 140))
print("ok")
