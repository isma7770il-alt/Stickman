# Synthesizes the sound effects and a light background tune, then mixes them on the
# video timeline (and the narration, when timeline.json lists voice clips).
# Everything is generated here, so there is no third-party audio and no copyright issue.
# Usage: python3 -I audio.py out.wav
import json, os, sys, wave
import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)
TL_PATH = os.path.join(HERE, 'timeline.json')
TL = json.load(open(TL_PATH)) if os.path.exists(TL_PATH) else {'durations': [6, 8, 7, 10, 9, 9, 10, 7, 13, 11]}
D = TL['durations']
START = [sum(D[:i]) for i in range(len(D))]
TOTAL = sum(D)

def tt(dur): return np.arange(int(dur * SR)) / SR
def env(n, a=0.005, r=0.05):
    e = np.ones(n); ai, ri = max(1, int(a * SR)), max(1, int(r * SR))
    e[:ai] = np.linspace(0, 1, ai); e[-ri:] *= np.linspace(1, 0, ri); return e
def lowpass(x, cut):
    a = np.exp(-2 * np.pi * cut / SR); y = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x): acc = (1 - a) * v + a * acc; y[i] = acc
    return y
def highpass(x, cut): return x - lowpass(x, cut)
def noise(dur): return rng.uniform(-1, 1, int(dur * SR))
def sweep(f0, f1, dur, shape=np.sin):
    t = tt(dur); f = np.linspace(f0, f1, len(t)); return shape(2 * np.pi * np.cumsum(f) / SR)
def saw(ph): return 2 * ((ph / (2 * np.pi)) % 1) - 1
def pluck(freq, dur=0.6, bright=0.5):
    n = int(dur * SR); p = max(2, int(SR / freq)); buf = rng.uniform(-1, 1, p) * bright; out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]; buf[i % p] = 0.996 * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    return out * env(n, 0.002, 0.05)
def note(n): return 440 * 2 ** ((n - 69) / 12)

# ---------- sound effects ----------
def cricket(dur):
    out = np.zeros(int(dur * SR))
    for g0 in np.arange(0, dur - 0.3, 0.55):
        for k in range(3):
            s = int((g0 + k * 0.07) * SR); c = np.sin(2 * np.pi * 4600 * tt(0.035)) * env(int(0.035 * SR), 0.004, 0.01)
            out[s:s + len(c)] += c[:len(out) - s]
    return out * 0.35
def ding():
    t = tt(1.4); return (np.sin(2 * np.pi * 1320 * t) + 0.35 * np.sin(2 * np.pi * 2640 * t)) * np.exp(-t * 3.2) * env(len(t), 0.002, 0.05) * 0.8
def horn(f=410):
    t = tt(0.38); x = saw(2 * np.pi * f * t) + saw(2 * np.pi * f * 1.26 * t); return lowpass(x, 1800) * env(len(t), 0.01, 0.06) * 0.45
def shutter():
    a = highpass(noise(0.025), 2000) * env(int(0.025 * SR), 0.001, 0.01); b = highpass(noise(0.04), 1500) * env(int(0.04 * SR), 0.001, 0.02)
    out = np.zeros(int(0.12 * SR)); out[:len(a)] += a; s = int(0.06 * SR); out[s:s + len(b)] += b; return out * 0.7
def notif(up=0):
    f = 880 * 2 ** (up / 12); a = np.sin(2 * np.pi * f * tt(0.07)) * env(int(0.07 * SR), 0.003, 0.03)
    b = np.sin(2 * np.pi * f * 1.5 * tt(0.11)) * env(int(0.11 * SR), 0.003, 0.06); return np.concatenate([a, b]) * 0.55
def whoosh(dur=0.4):
    n = int(dur * SR); x = lowpass(noise(dur), 2500) - lowpass(noise(dur), 300); return x * np.sin(np.linspace(0, np.pi, n)) ** 2 * 1.4
def knock():
    out = np.zeros(int(0.35 * SR))
    for s0 in (0, 0.16):
        k = lowpass(noise(0.06), 500) * np.exp(-tt(0.06) * 60) * 3; s = int(s0 * SR); out[s:s + len(k)] += k
    return out
def pop():
    x = sweep(900, 180, 0.12) * env(int(0.12 * SR), 0.001, 0.04); return np.concatenate([x, np.zeros(int(0.05 * SR))]) * 0.9
def chatter(dur=1.2):
    out = np.zeros(int(dur * SR))
    for s0 in np.arange(0, dur - 0.03, 1 / 17):
        c = highpass(noise(0.012), 1800) * np.exp(-tt(0.012) * 300); s = int(s0 * SR); out[s:s + len(c)] += c
    return out * 0.8
def wind(dur):
    t = tt(dur); x = lowpass(noise(dur), 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t)); return x * env(len(t), 0.4, 0.4) * 1.3
def chord(notes, gap=0.0, dur=1.2):
    out = np.zeros(int((dur + gap * len(notes)) * SR))
    for i, n in enumerate(notes):
        p = pluck(note(n), dur, 0.6); s = int(i * gap * SR); out[s:s + len(p)] += p
    return out * 0.5
def slide_whistle():
    t = tt(1.1); f = 600 + 800 * np.sin(np.pi * t / 1.1) + 14 * np.sin(2 * np.pi * 6 * t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.03, 0.15) * 0.4
def groan():
    t = tt(0.9); f = 95 + 25 * np.sin(2 * np.pi * 3 * t) - 20 * t; x = saw(2 * np.pi * np.cumsum(f) / SR)
    return lowpass(x, 700) * env(len(t), 0.05, 0.2) * 0.9
def boing():
    t = tt(0.6); f = 260 + 120 * np.sin(2 * np.pi * 11 * t) * np.exp(-t * 5); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5) * 0.6
def hum(dur):
    t = tt(dur); x = lowpass(noise(dur), 220) * 2.2 + 0.15 * np.sin(2 * np.pi * 60 * t); return x * env(len(t), 0.3, 0.3)
def thump():
    t = tt(0.25); return np.sin(2 * np.pi * np.cumsum(np.linspace(140, 50, len(t))) / SR) * np.exp(-t * 14)
def sizzle(dur):
    out = highpass(noise(dur), 4000) * 0.12 * env(int(dur * SR), 0.3, 0.3)
    for s0 in rng.uniform(0, dur - 0.1, int(dur * 3)):
        b = sweep(500, 1300, 0.05) * env(int(0.05 * SR), 0.002, 0.02) * 0.4; s = int(s0 * SR); out[s:s + len(b)] += b
    return out
def sad_trombone():
    parts = []
    for n, d in ((58, 0.42), (57, 0.42), (56, 0.42), (55, 1.3)):
        t = tt(d); f = note(n) * (1 + (0.012 * np.sin(2 * np.pi * 5.5 * t) if d > 1 else 0))
        x = lowpass(saw(2 * np.pi * np.cumsum(np.full(len(t), 1.0) * f) / SR), 1200); parts.append(x * env(len(t), 0.03, 0.08))
    return np.concatenate(parts) * 0.5

# Cues per scene: (scene, local seconds, sound, gain).
d = D
HIT = max(2.6, d[0] - 1.9)           # the snowflake lands (scene 1)
POP = max(4.6, 0.58 * d[3])           # Stiko puffs up (scene 4)
CUES = [
    (1, 0.0, cricket(HIT), 1), (1, HIT, ding(), 1),
    (2, 0.4, horn(), 1), (2, 1.0, shutter(), 1), (2, 1.7, horn(360), 0.8), (2, 2.6, shutter(), 1), (2, 4.2, shutter(), 1),
    (2, 5.6, shutter(), 1), (2, d[1] - 1.0, whoosh(0.9), 1),
    *[(3, 0.6 + 0.42 * i, notif(i % 3 * 2), 1) for i in range(9)], (3, d[2] - 0.4, whoosh(0.45), 1),
    (4, 0.3, knock(), 1), *[(4, 0.5 + 0.5 * i, whoosh(0.3), 0.45) for i in range(8)], (4, POP - 0.05, pop(), 1),
    (5, 0.0, wind(d[4]), 0.8), (5, 1.0, chatter(), 1), (5, 4.0, chatter(), 1), (5, 7.0, chatter(0.9), 1),
    (6, 0.4, chord([72, 76, 79, 84], 0.12), 1), (6, 4.5, chord([72, 76, 79, 84], 0.0, 1.6), 1),
    (7, 0.3, slide_whistle(), 1), (7, 2.8, slide_whistle(), 0.8), (7, 6.0, groan(), 1), (7, 6.4, boing(), 1),
    (8, 0.0, hum(d[7]), 0.5), (8, d[7] - 1.15, thump(), 1),
    (9, 0.09 * d[8], sizzle(0.37 * d[8]), 1), (9, 0.48 * d[8], sad_trombone(), 1),
    (10, d[9] - 2.6, chord([67, 72, 76, 79, 84], 0.1, 2.0), 1),
]

# ---------- background tune: plucked C-G-Am-F, quiet ----------
def tune(total):
    bpm = 112; beat = 60 / bpm; out = np.zeros(int((total + 2) * SR))
    prog = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
    pattern = [0, 1, 2, 1, 0, 2, 1, 2]
    t = 0.0; bar = 0
    while t < total:
        ch = prog[bar % 4]
        b = pluck(note(ch[0] - 12), 1.6, 0.8) * 0.9; s = int(t * SR); out[s:s + len(b)] += b[:len(out) - s]
        for k, idx in enumerate(pattern):
            p = pluck(note(ch[idx] + 12), 0.5, 0.45) * 0.55; s = int((t + k * beat / 2) * SR); out[s:s + len(p)] += p[:len(out) - s]
        t += 4 * beat; bar += 1
    return out[:int(total * SR)]

def music_gain(T):
    # Silent in scenes 8 and 9 (the joke and the sad moment), back for the ending.
    g = np.full(len(T), 1.0)
    a, b = START[7], START[9]
    g = np.where((T > a - 0.4) & (T < b), np.clip(np.maximum((a - T) / 0.4, (T - b + 0.6) / 0.6), 0, 1), g)
    return g

def mix(out_path):
    n = int(TOTAL * SR); master = np.zeros(n)
    for scene, t0, snd, gain in CUES:
        s = int((START[scene - 1] + t0) * SR); e = min(n, s + len(snd)); master[s:e] += snd[:e - s] * gain * 0.42
    T = np.arange(n) / SR
    master += tune(TOTAL) * music_gain(T) * 0.10
    for clip in TL.get('voice', []):
        v = read_wav(os.path.join(HERE, clip['file'])); s = int(clip['at'] * SR); e = min(n, s + len(v)); master[s:e] += v[:e - s] * 0.92
    master *= env(n, 0.01, 0.6)
    peak = np.max(np.abs(master)); master = master / max(peak, 1e-9) * 0.89 if peak > 0.89 else master
    pcm = (np.clip(master, -1, 1) * 32767).astype('<i2')
    with wave.open(out_path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.repeat(pcm, 2).tobytes())

def read_wav(p):
    with wave.open(p) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768
        if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(1)
    return x

if __name__ == '__main__':
    mix(sys.argv[1] if len(sys.argv) > 1 else 'mix.wav')
    print('ok', TOTAL)
