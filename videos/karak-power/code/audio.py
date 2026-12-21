# Synthesizes the sound effects for the karak video (no music: the channel owner wants none) and
# mixes them with Stiko's voice on the video timeline from timeline.json.
# Every sound is generated here from noise and tones, so there is no third-party audio.
# Usage: python3 -I audio.py out.wav
import json, os, re, sys, wave
import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
WORDS = json.load(open(os.path.join(HERE, '../05-voiceover/words.json')))
D = TL['durations']
START = [sum(D[:i]) for i in range(len(D))]
TOTAL = sum(D)

# Word times, the same way timing.js finds them: local seconds into the scene.
def clean(w): return re.sub(r'[…؟?!.,،:«»"]', '', w)
def wt(scene, word, n=1):
    k = 0
    for w in WORDS[str(scene)]:
        if clean(w[0]) == word:
            k += 1
            if k == n: return TL['speech'][scene - 1][0] + w[1]
    raise KeyError(f'scene {scene}: no word {word} #{n}')
def speech_end(scene): return TL['speech'][scene - 1][1]

# ---------- building blocks ----------
def tt(dur): return np.arange(int(dur * SR)) / SR
def env(n, a=0.005, r=0.05):
    e = np.ones(n); ai, ri = max(1, min(n, int(a * SR))), max(1, min(n, int(r * SR)))
    e[:ai] = np.linspace(0, 1, ai); e[-ri:] *= np.linspace(1, 0, ri); return e
def lowpass(x, cut):
    # One-pole low-pass, done as an FFT convolution with its (truncated) impulse response.
    a = np.exp(-2 * np.pi * cut / SR); k = (1 - a) * a ** np.arange(int(np.log(1e-4) / np.log(a)) + 1)
    n = len(x) + len(k) - 1; m = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(k, m), m)[:len(x)]
def highpass(x, cut): return x - lowpass(x, cut)
def band(x, lo, hi): return lowpass(highpass(x, lo), hi)
def noise(dur): return rng.uniform(-1, 1, int(dur * SR))
def sweep(f0, f1, dur, shape=np.sin):
    f = np.linspace(f0, f1, int(dur * SR)); return shape(2 * np.pi * np.cumsum(f) / SR)
def saw(ph): return 2 * ((ph / (2 * np.pi)) % 1) - 1
def note(n): return 440 * 2 ** ((n - 69) / 12)
def place(out, snd, at):
    s = int(at * SR)
    if s < len(out): e = min(len(out), s + len(snd)); out[s:e] += snd[:e - s]
    return out

# ---------- sound effects ----------
def whoosh(dur=0.4):
    n = int(dur * SR); x = lowpass(noise(dur), 2500) - lowpass(noise(dur), 300); return x * np.sin(np.linspace(0, np.pi, n)) ** 2 * 1.4
def wind(dur, rise=0.0):
    t = tt(dur); x = lowpass(noise(dur), 650) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t))
    return x * (1 + rise * t / dur) * env(len(t), 0.5, 0.5) * 1.4
def rumble(dur):
    t = tt(dur); return lowpass(noise(dur), 90) * 6 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.4 * t)) * env(len(t), 0.4, 0.6)
def ding(f=1320):
    t = tt(1.2); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t * 3.5) * env(len(t), 0.002, 0.05) * 0.7
def ting():
    t = tt(0.9); return (np.sin(2 * np.pi * 2093 * t) + 0.6 * np.sin(2 * np.pi * 3136 * t)) * np.exp(-t * 5) * env(len(t), 0.002, 0.05) * 0.5
def clink():
    t = tt(0.5); return (np.sin(2 * np.pi * 2650 * t) + 0.7 * np.sin(2 * np.pi * 3970 * t)) * np.exp(-t * 11) * 0.6
def pop():
    x = sweep(900, 180, 0.12) * env(int(0.12 * SR), 0.001, 0.04); return np.concatenate([x, np.zeros(int(0.05 * SR))]) * 0.9
def boing():
    t = tt(0.6); f = 260 + 120 * np.sin(2 * np.pi * 11 * t) * np.exp(-t * 5); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5) * 0.6
def thump(f0=140):
    t = tt(0.3); return np.sin(2 * np.pi * np.cumsum(np.linspace(f0, 45, len(t))) / SR) * np.exp(-t * 13) * 1.2
def shutter():
    a = highpass(noise(0.025), 2000) * env(int(0.025 * SR), 0.001, 0.01); b = highpass(noise(0.04), 1500) * env(int(0.04 * SR), 0.001, 0.02)
    out = np.zeros(int(0.12 * SR)); out[:len(a)] += a; out[int(0.06 * SR):int(0.06 * SR) + len(b)] += b; return out * 0.6
def notif(up=0):
    f = 880 * 2 ** (up / 12); a = np.sin(2 * np.pi * f * tt(0.07)) * env(int(0.07 * SR), 0.003, 0.03)
    b = np.sin(2 * np.pi * f * 1.5 * tt(0.11)) * env(int(0.11 * SR), 0.003, 0.06); return np.concatenate([a, b]) * 0.5
def power_up(dur=1.2):
    t = tt(dur); x = lowpass(saw(2 * np.pi * np.cumsum(np.linspace(110, 660, len(t))) / SR), 2200) + 0.3 * sweep(880, 2600, dur)
    return x * env(len(t), 0.05, 0.25) * np.linspace(0.4, 1, len(t)) * 0.45
def power_down(dur=1.2):
    t = tt(dur); return lowpass(saw(2 * np.pi * np.cumsum(np.linspace(520, 70, len(t))) / SR), 1500) * env(len(t), 0.02, 0.3) * 0.45
def rewind(dur):
    # Tape whirring backwards: a rising, fluttering squeal.
    t = tt(dur); f = np.linspace(700, 2400, len(t)) * (1 + 0.05 * np.sin(2 * np.pi * 9 * t))
    x = saw(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 26 * t)))
    return lowpass(x, 3000) * env(len(t), 0.05, 0.1) * 0.35
def freeze():
    # A short scratch, then a hit, when the picture freezes.
    a = lowpass(saw(2 * np.pi * np.cumsum(np.linspace(900, 160, int(0.22 * SR))) / SR), 2500) * env(int(0.22 * SR), 0.005, 0.05) * 0.5
    out = np.zeros(int(1.4 * SR)); out[:len(a)] += a; place(out, thump(180), 0.2); place(out, ding(1760) * 0.7, 0.2); return out
def sting():
    # Two low notes for the mystery man (an original two-note motif).
    out = np.zeros(int(1.6 * SR))
    for n0, at in ((40, 0.0), (39, 0.42)):
        t = tt(1.1); x = lowpass(saw(2 * np.pi * note(n0) * t) + 0.6 * np.sin(2 * np.pi * note(n0 - 12) * t), 900) * np.exp(-t * 2.6) * env(len(t), 0.01, 0.1)
        place(out, x * 0.8, at)
    return out
def slurp(dur=0.5):
    t = tt(dur); x = band(noise(dur), 600, 2500) * (0.5 + 0.5 * np.sin(2 * np.pi * 14 * t) ** 2)
    return x * env(len(t), 0.05, 0.1) * 1.3
def gulp():
    out = np.zeros(int(0.35 * SR)); place(out, sweep(260, 520, 0.08) * env(int(0.08 * SR), 0.003, 0.03) * 0.8, 0.0)
    place(out, sweep(200, 420, 0.07) * env(int(0.07 * SR), 0.003, 0.03) * 0.6, 0.14); return out
def crack():
    out = np.zeros(int(0.5 * SR))
    for at in (0, 0.05, 0.08, 0.15, 0.2):
        c = highpass(noise(0.02), 2500) * np.exp(-tt(0.02) * 200) * 2; place(out, c, at)
    return out
def shatter():
    out = np.zeros(int(1.0 * SR))
    for _ in range(14):
        f = rng.uniform(2500, 6000); t = tt(0.25); place(out, np.sin(2 * np.pi * f * t) * np.exp(-t * 18) * 0.25, rng.uniform(0, 0.5))
    return out + np.concatenate([highpass(noise(0.15), 3000) * np.exp(-tt(0.15) * 30) * 0.8, np.zeros(len(out) - int(0.15 * SR))])
def metal(f=300, dur=0.8, k=1.0):
    t = tt(dur); x = sum(np.sin(2 * np.pi * f * r * t) / (i + 1) for i, r in enumerate((1, 1.58, 2.31, 3.17)))
    return x * np.exp(-t * 6) * 0.5 * k
def clunk():
    out = np.zeros(int(0.9 * SR)); place(out, thump(120) * 0.8, 0); place(out, metal(380, 0.8), 0); return out
def rip():
    t = tt(0.45); return band(noise(0.45), 300, 3000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 40 * t))) * env(len(t), 0.01, 0.1) * 0.9
def engine(dur):
    t = tt(dur); f = 42 + 8 * np.minimum(1, t / 1.5); return lowpass(saw(2 * np.pi * np.cumsum(f) / SR), 300) * env(len(t), 0.3, 0.4) * 0.8
def breeze(dur):
    t = tt(dur); return band(noise(dur), 800, 5000) * env(len(t), 0.3, 0.4) * 0.5
def groan():
    t = tt(0.9); f = 95 + 25 * np.sin(2 * np.pi * 3 * t) - 20 * t; return lowpass(saw(2 * np.pi * np.cumsum(f) / SR), 700) * env(len(t), 0.05, 0.2) * 0.8
def creak(dur=0.8):
    t = tt(dur); f = 70 + 40 * np.sin(2 * np.pi * 1.3 * t); x = saw(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 23 * t)))
    return band(x, 200, 1800) * env(len(t), 0.05, 0.15) * 0.7
def crash():
    out = np.zeros(int(1.0 * SR)); place(out, thump(110) * 1.2, 0); place(out, lowpass(noise(0.4), 1800) * np.exp(-tt(0.4) * 9) * 1.4, 0)
    for at in (0.12, 0.25): place(out, highpass(noise(0.03), 1000) * np.exp(-tt(0.03) * 120), at)
    return out
def splash():
    t = tt(0.7); x = band(noise(0.7), 400, 5000) * np.exp(-t * 6) * 1.5
    for at in (0.1, 0.2, 0.33): place(x, sweep(500, 900, 0.05) * env(int(0.05 * SR), 0.002, 0.02) * 0.5, at)
    return x
def plop(): return sweep(300, 900, 0.07) * env(int(0.07 * SR), 0.002, 0.03) * 0.8
def squeak():
    t = tt(0.35); return np.sin(2 * np.pi * np.cumsum(1500 + 300 * np.sin(2 * np.pi * 18 * t)) / SR) * env(len(t), 0.02, 0.1) * 0.3
def scream():
    t = tt(1.0); f = 620 - 140 * t + 22 * np.sin(2 * np.pi * 6 * t); return lowpass(saw(2 * np.pi * np.cumsum(f) / SR), 1600) * env(len(t), 0.03, 0.25) * 0.35
def slide_whistle(up=True):
    t = tt(0.9); f = (500 + 1100 * t / 0.9) if up else (1500 - 1000 * t / 0.9); return np.sin(2 * np.pi * np.cumsum(f + 14 * np.sin(2 * np.pi * 6 * t)) / SR) * env(len(t), 0.03, 0.15) * 0.35
def kick(): out = np.zeros(int(0.9 * SR)); place(out, thump(160), 0); place(out, whoosh(0.7) * 0.8, 0.05); return out
def flip():
    t = tt(0.12); return highpass(noise(0.12), 1500) * np.sin(np.linspace(0, np.pi, len(t))) ** 2 * 0.6
def static(dur):
    t = tt(dur); x = band(noise(dur), 1200, 4000) * 0.25
    for at in rng.uniform(0, dur - 0.05, int(dur * 6)): place(x, highpass(noise(0.01), 2000) * 0.5, at)
    return x * env(len(t), 0.05, 0.1)
def beep(f=1000, dur=0.12): return np.sin(2 * np.pi * f * tt(dur)) * env(int(dur * SR), 0.005, 0.02) * 0.4
def alarm(n=4):
    out = np.zeros(int(n * 0.25 * SR))
    for i in range(n): place(out, beep(1400 if i % 2 else 1050, 0.18), i * 0.25)
    return out
def steps(dur, rate=6, k=0.5):
    out = np.zeros(int(dur * SR))
    for i, at in enumerate(np.arange(0, dur - 0.1, 1 / rate)):
        place(out, lowpass(noise(0.05), 400) * np.exp(-tt(0.05) * 70) * (3 if i % 2 else 2.4), at)
    return out * k
# One footstep, and the footsteps of a walk along keyframes [(t, x), ...] (the same keys the
# scene uses): a step lands each time the legs are widest apart.
def step1(k=1.0):
    t = tt(0.07); x = lowpass(noise(0.07), 500) * np.exp(-t * 60) * 2.6
    x[:int(0.02 * SR)] += band(noise(0.02), 1500, 4000) * np.exp(-tt(0.02) * 120) * 0.5
    return x * k * rng.uniform(0.8, 1.1)
def walk_cues(scene, keys, stride, gain):
    out = []
    for (t0, x0), (t1, x1) in zip(keys, keys[1:]):
        dist = abs(x1 - x0); at = stride / 4
        while dist and at <= dist:
            out.append((scene, t0 + (t1 - t0) * at / dist, step1(), gain)); at += stride / 2
    return out
# A broom sweeping back and forth (two strokes per swing).
def brush(dur, rate=3.0):
    t = tt(dur); return band(noise(dur), 1800, 6000) * np.abs(np.sin(np.pi * rate * t)) ** 2 * 0.6 * env(len(t), 0.05, 0.1)
def crickets(dur):
    out = np.zeros(int(dur * SR))
    for g0 in np.arange(0, dur - 0.3, 0.6):
        for k in range(3): place(out, np.sin(2 * np.pi * 4600 * tt(0.035)) * env(int(0.035 * SR), 0.004, 0.01), g0 + k * 0.07)
    return out * 0.25
def birds(dur):
    out = np.zeros(int(dur * SR))
    for at in np.arange(0.2, dur - 0.4, 0.9):
        for k in range(2):
            t = tt(0.09); f = 2600 + 900 * np.sin(np.pi * t / 0.09); place(out, np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.005, 0.03) * 0.25, at + k * 0.13)
    return out
def pour(dur):
    t = tt(dur); x = band(noise(dur), 300, 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t) ** 2); return x * env(len(t), 0.1, 0.2) * 0.8
def murmur(dur):
    # A crowd talking far away: many soft voice-like hums that come and go.
    t = tt(dur); out = np.zeros(len(t))
    for i in range(7):
        f = rng.uniform(140, 260); am = np.clip(np.sin(2 * np.pi * rng.uniform(0.6, 1.4) * t + rng.uniform(0, 6)), 0, 1)
        out += lowpass(saw(2 * np.pi * np.cumsum(f + 25 * np.sin(2 * np.pi * rng.uniform(2, 4) * t)) / SR), 800) * am * 0.12
    return out * env(len(t), 0.3, 0.3)
def cheer(dur):
    t = tt(dur); x = band(noise(dur), 500, 3000) * (0.7 + 0.3 * np.sin(2 * np.pi * 2.2 * t)) * 0.7
    return (x + murmur(dur) * 1.5) * env(len(t), 0.2, 0.4)
def wow():
    t = tt(1.4); out = np.zeros(len(t))
    for f in (160, 200, 240, 300):
        g = f * (1 + 0.35 * np.sin(np.pi * t / 1.4)); out += lowpass(saw(2 * np.pi * np.cumsum(g) / SR), 900) * 0.1
    return out * env(len(t), 0.1, 0.4)
def whistle_tune(k=1.0):
    # Abu Salim whistling a short original tune.
    out = np.zeros(int(2.4 * SR)); at = 0.0
    for n, d in ((81, 0.22), (84, 0.22), (83, 0.33), (79, 0.22), (81, 0.5), (76, 0.22), (79, 0.44)):
        t = tt(d); f = note(n) * (1 + 0.012 * np.sin(2 * np.pi * 6 * t)); place(out, np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.02, 0.05) * 0.3, at); at += d
    return out * k
def boil(dur):
    out = np.zeros(int(dur * SR))
    for at in rng.uniform(0, dur - 0.06, int(dur * 14)): place(out, sweep(rng.uniform(250, 500), rng.uniform(600, 900), 0.04) * env(int(0.04 * SR), 0.002, 0.02) * 0.25, at)
    return out
def inhale(dur):
    t = tt(dur); return band(noise(dur), 500, 3000) * np.sin(np.linspace(0, np.pi, len(t))) ** 2 * 0.7
def big_clap():
    # The clap: a sharp crack, a deep boom and a long rolling tail.
    out = np.zeros(int(3.5 * SR))
    for at in (0, 0.004): place(out, highpass(noise(0.006), 1200) * 3, at)
    t = tt(2.2); place(out, np.sin(2 * np.pi * np.cumsum(np.linspace(80, 30, len(t))) / SR) * np.exp(-t * 2.2) * 2.2, 0.005)
    t = tt(3.4); place(out, lowpass(noise(3.4), 400) * np.exp(-t * 1.3) * 3, 0.02)
    return out
def thunder():
    t = tt(2.6); x = lowpass(noise(2.6), 160) * 6 * np.exp(-t * 1.2)
    for at in (0.0, 0.12, 0.3): place(x, lowpass(noise(0.2), 2000) * np.exp(-tt(0.2) * 18) * 1.0, at)
    return x * env(len(t), 0.01, 0.4)
def rain(dur):
    t = tt(dur); x = band(noise(dur), 1500, 7000) * 0.35
    for at in rng.uniform(0, dur - 0.02, int(dur * 25)): place(x, highpass(noise(0.008), 3000) * 0.5, at)
    return x * env(len(t), 0.6, 0.6)
def skid():
    t = tt(0.9); return np.sin(2 * np.pi * np.cumsum(np.linspace(900, 700, len(t))) / SR) * 0.2 * env(len(t), 0.02, 0.3) + band(noise(0.9), 800, 3000) * env(len(t), 0.02, 0.3) * 0.5
def horn(f=410):
    t = tt(0.38); x = saw(2 * np.pi * f * t) + saw(2 * np.pi * f * 1.26 * t); return lowpass(x, 1800) * env(len(t), 0.01, 0.06) * 0.4
def sad_trombone():
    parts = []
    for n, d in ((58, 0.32), (57, 0.32), (56, 0.32), (55, 0.9)):
        t = tt(d); f = note(n) * (1 + (0.012 * np.sin(2 * np.pi * 5.5 * t) if d > 0.5 else 0))
        parts.append(lowpass(saw(2 * np.pi * np.cumsum(np.full(len(t), f)) / SR), 1200) * env(len(t), 0.03, 0.08))
    return np.concatenate(parts) * 0.45
def snore(dur):
    t = tt(dur); return lowpass(noise(dur), 300) * 2.5 * np.clip(np.sin(2 * np.pi * 0.45 * t), 0, 1) ** 2 * env(len(t), 0.2, 0.3)
def drip(): return sweep(1400, 600, 0.06) * env(int(0.06 * SR), 0.002, 0.03) * 0.6

# ---------- cues: (scene, local seconds, sound, gain) ----------
d = D
FREEZE1 = speech_end(1) + 0.1
CUES = [
    # 1 rooftop cold open
    (1, 0.0, wind(FREEZE1, 0.6), 0.9), (1, 3.4, steps(2.6, 7, 0.35), 1), (1, wt(1, 'وترفع'), power_up(1.2), 0.8), (1, FREEZE1, freeze(), 1),
    # 2 freeze, rewind, the mystery man
    (2, wt(2, 'أرجعك'), rewind(wt(2, 'لورا') + 0.5 - wt(2, 'أرجعك')), 0.8), (2, wt(2, 'وأقوى'), sting(), 1),
    # 3 the cafeteria
    (3, 3.05, whistle_tune(0.8), 1), (3, wt(3, 'تشرب') + 0.25, slurp(0.6), 1), (3, wt(3, 'وينكسر'), crack(), 1), (3, wt(3, 'وينكسر') + 0.05, shatter(), 0.9),
    *walk_cues(3, [(0, 1400), (0.95, 1131)], 156, 0.5), *walk_cues(3, [(3.0, 980), (wt(3, 'وفجأة') + 0.35, 1650)], 140, 0.3),
    # 4 the board
    *[(4, wt(4, w, n), pop(), 1) for w, n in (('كوب', 1), ('كوبين', 1), ('عشرة', 1))],
    *[(4, wt(4, w, n), ding(f), 0.9) for (w, n), f in ((('مرتين', 2), 1320), (('أربع', 1), 1568), (('ألف', 1), 2093))],
    (4, wt(4, 'يخليك'), power_up(1.0), 0.6), (4, wt(4, 'ألف'), power_up(1.4), 0.8),
    # 5 the car door
    (5, wt(5, 'تفتح'), clunk(), 0.8), (5, wt(5, 'والباب'), rip(), 1), (5, wt(5, 'والباب') + 0.1, metal(260, 0.9), 1), (5, wt(5, 'تحطه') + 0.4, thump(), 0.8),
    (5, wt(5, 'وتكمل'), engine(d[4] - wt(5, 'وتكمل')), 0.8), (5, wt(5, 'والمكيف'), breeze(d[4] - wt(5, 'والمكيف')), 1),
    # 6 the sofa
    (6, wt(6, 'شربت') + 0.25, slurp(0.5), 0.8), (6, 8.5, whoosh(0.6), 0.8), (6, 8.5, creak(0.6), 0.6), (6, 9.6, boing(), 0.6), (6, 6.35, thump(420), 0.4),
    *walk_cues(6, [(0, 1900), (1.45, 1470), (7.45, 1470), (8.15, 1250)], 175, 0.5), *walk_cues(6, [(8.9, 380), (9.6, 640)], 175, 0.3),
    (6, 0.0, brush(wt(6, 'وأمك')), 0.5), (6, 4.0, brush(3.6), 0.4),
    # 7 the jar
    (7, wt(7, 'تفتحه') + 0.4, pop(), 1), (7, wt(7, 'تفتحه') + 0.45, slide_whistle(True), 0.9), (7, wt(7, 'ومن'), ding(1568), 0.8),
    *[(7, wt(7, 'ومن') + 0.9 + 0.25 * i, pop(), 0.6) for i in range(5)],
    # 8 the handshake
    (8, wt(8, 'يسلّم'), squeak(), 1), (8, wt(8, 'ويصرخ'), scream(), 1), (8, wt(8, 'بالواتساب'), notif(0), 1), (8, wt(8, 'بالواتساب') + 0.5, notif(4), 0.8),
    # 9 the ball
    (9, 2.0, cheer(2.2), 0.35), (9, wt(9, 'تشوت'), kick(), 1), (9, wt(9, 'تشوت') + 0.3, slide_whistle(True), 0.7), (9, wt(9, 'وتختفي') + 0.4, ting(), 1),
    # 10 juice and hug
    (10, wt(10, 'تفتح'), pop(), 0.6), (10, wt(10, 'وتنفجر'), splash(), 1), (10, wt(10, 'فتضمه'), squeak(), 0.7), (10, wt(10, 'بشويش', 2), groan(), 0.7),
    # 11 the gym
    (11, wt(11, 'مية'), ding(1320), 0.6), (11, wt(11, 'بيد'), metal(180, 1.0, 1.2), 1), (11, wt(11, 'بيد'), whoosh(0.5), 0.8), (11, wt(11, 'ويطالع'), boing(), 0.4),
    # 12 the jump onto the neighbors' roof
    (12, wt(12, 'فتنط') + 0.4, slide_whistle(True), 0.8), (12, wt(12, 'وتلقى') + 0.3, thump(110), 1), (12, wt(12, 'وتلقى') + 0.3, crash(), 0.5), (12, wt(12, 'تفضّل'), clink(), 0.8),
    # 13 the stuck car
    (13, 0.4, engine(2.6), 0.5), (13, wt(13, 'تشيلها'), groan(), 0.6), (13, wt(13, 'تشيلها') + 0.1, whoosh(0.5), 0.8), (13, wt(13, 'وتحطها') + 0.9, thump(), 1),
    (13, wt(13, 'ويعطيك'), clink(), 0.6),
    # 14 ten cups, one finger
    *[(14, 0.3 + 0.08 * i, pop(), 0.5) for i in range(10)], (14, 0.6, power_up(2.0), 0.9), (14, wt(14, 'بإصبع') + 0.2, whoosh(0.6), 1), (14, wt(14, 'بإصبع') + 0.2, skid(), 0.8),
    (14, wt(14, 'والناس'), murmur(d[13] - wt(14, 'والناس')), 0.8), *[(14, wt(14, 'والناس') + 0.3 + 0.35 * i, shutter(), 0.8) for i in range(6)],
    # 15 fame
    *[(15, 0.4 + 0.3 * i, notif(i % 3 * 2), 0.8) for i in range(9)], (15, wt(15, 'والكل'), murmur(2.5), 0.9),
    *[(15, wt(15, 'والكل') + 0.25 * i, shutter(), 0.7) for i in range(8)], (15, wt(15, 'الكرك'), ting(), 1),
    # 16 the night queue
    (16, 0.0, crickets(d[15]), 0.7), (16, 0.3, murmur(wt(16, 'أو') - 0.3), 0.6), (16, wt(16, 'أبو'), pour(1.6), 0.8), (16, wt(16, 'وما'), groan(), 0.5),
    (16, wt(16, 'القوة'), power_up(0.8), 0.5), (16, wt(16, 'أو'), sting(), 0.9), (16, wt(16, 'أو') + 0.3, whistle_tune(0.8), 1),
    # 17 the lab
    *[(17, 1.0 + 0.7 * i, beep(900), 0.5) for i in range(4)], *[(17, wt(17, w), pop(), 0.8) for w in ('حليب', 'وشاي', 'وهيل')],
    (17, wt(17, 'وفحصوك'), power_up(1.0), 0.6), (17, wt(17, 'وفحصوك') + 1.0, alarm(5), 0.8), (17, wt(17, 'وقالوا', 2) + 0.6, boing(), 0.4),
    # 18 the price of power
    (18, 0.3, sad_trombone(), 0.5), (18, wt(18, 'تنكسر'), crack(), 1), (18, wt(18, 'تنكسر'), shatter(), 0.7),
    (18, wt(18, 'بالملعقة'), creak(0.5), 0.7), (18, wt(18, 'صار'), crash(), 1),
    # 19 grandma
    (19, wt(19, 'فتسلّم') + 0.3, ting(), 0.7),
    # 20 the power is gone
    (20, 0.0, snore(wt(20, 'وتصحى')), 0.7), (20, wt(20, 'وتصحى'), birds(2.0), 0.8), (20, wt(20, 'وتحاول') + 0.3, groan(), 0.8), (20, wt(20, 'القوة'), power_down(1.0), 0.8),
    *[(20, wt(20, 'لازم') + 0.3 + i * (wt(20, 'وأمك') - 0.5 - wt(20, 'لازم')) / 10, gulp(), 0.7) for i in range(10)],
    # 21 the radio
    *[(21, 0.4 + i * (wt(21, 'اليوم') - 0.4) / 7, flip(), 0.8) for i in range(7)], (21, wt(21, 'يقول'), static(wt(21, 'والسما') - wt(21, 'يقول')), 0.6),
    (21, wt(21, 'يقول'), beep(1200, 0.1), 0.6), (21, wt(21, 'والسما'), wind(d[20] - wt(21, 'والسما') + 0.4, 1.0), 0.6),
    # 22 chaos
    (22, 0.0, wind(d[21] + 0.3, 1.2), 1.0), (22, 0.0, rumble(d[21]), 0.8), (22, 0.5, steps(3.0, 9, 0.5), 1),
    (22, wt(22, 'والسيارات'), horn(), 1), (22, wt(22, 'والسيارات') + 0.6, horn(360), 0.8),
    # 23 the karak is finished
    (23, 0.0, wind(d[22], 0.0), 0.6), (23, 0.2, steps(1.4, 9, 0.6), 1), (23, wt(23, 'آسف') - 0.3, metal(500, 0.6, 0.6), 1),
    (23, wt(23, 'آسف') + 0.3, drip(), 1), (23, wt(23, 'الطابور'), sad_trombone(), 0.6),
    # 24 home-made karak, twenty cups
    (24, 0.0, wind(wt(24, 'وتدخل'), 0.0), 0.6), (24, 0.1, steps(wt(24, 'وتدخل') - 0.2, 9, 0.6), 1), (24, wt(24, 'وتدخل') - 0.1, thump(100), 1),
    *[(24, wt(24, w) + 0.5, plop(), 1) for w in ('حليب', 'شاي', 'هيل', 'سكر')], (24, wt(24, 'وتسوي') - 0.3, boil(d[23] - wt(24, 'وتسوي')), 0.8),
    (24, wt(24, 'كوب'), ding(1320), 0.8), (24, wt(24, 'وكوبين'), ding(1480), 0.8),
    *[(24, wt(24, 'وعشرين') + 0.05 * i, clink(), 0.35) for i in range(18)], (24, wt(24, 'وعشرين'), power_up(1.4), 0.9),
    # 25 back on the rooftop: the clap (slow motion after it)
    (25, 0.0, wind(d[24], 0.8), 1.0), (25, 0.0, rumble(wt(25, 'وتصفّق')), 0.9), (25, wt(25, 'عشرين'), ding(2093), 0.8),
    (25, wt(25, 'مليون') - 0.2, power_up(1.6), 1), (25, wt(25, 'تاخذ'), inhale(1.1), 1), (25, wt(25, 'وتصفّق'), big_clap(), 1.6),
    # 26 the haboob blown away, clouds, rain
    (26, 0.0, wind(wt(26, 'للصحرا') + 1.0, -0.8), 0.8), (26, wt(26, 'وتدف'), whoosh(1.2), 0.8), (26, wt(26, 'وتدف') + 0.8, thunder(), 1),
    (26, wt(26, 'ينزل') - 0.3, rain(d[25] - wt(26, 'ينزل') + 0.6), 1),
    # 27 celebration in the rain, the cafeteria lifted
    (27, 0.0, rain(d[26] + 0.4), 0.8), (27, 0.0, cheer(wt(27, 'تعال')), 0.6), (27, wt(27, 'يحط') + 0.4, creak(0.7), 0.6),
    (27, wt(27, 'ويرفعها'), whoosh(0.8), 1), (27, wt(27, 'ويرفعها') + 0.1, metal(140, 1.2, 1.2), 0.8), (27, wt(27, 'ويرفعها') + 0.4, wow(), 1),
    (27, wt(27, 'ويرفعها') + 1.0, whistle_tune(0.7), 1),
    # 28 the clues and the wink
    (28, 0.0, rewind(0.5), 0.6), *[(28, wt(28, w) - 0.2, shutter(), 0.9) for w in ('تذكر', 'أقوى')], (28, wt(28, 'مو') - 0.3, shutter(), 0.9),
    (28, wt(28, 'أنت') - 0.1, sting(), 0.8), (28, wt(28, 'يبتسم'), ting(), 1), (28, wt(28, 'ثلاثين') - 0.1, pop(), 0.8),
    # 29 the two strongest
    (29, 0.0, birds(d[28]), 0.8), (29, wt(29, 'أقوى'), clink(), 1), (29, wt(29, 'يشربون'), slurp(0.5), 0.8), (29, wt(29, 'يشربون') + 0.15, slurp(0.5), 0.6),
    # Footsteps on the natural-life walks of scenes 11 to 29 (soft, under the voice).
    *walk_cues(11, [(3.75, 420), (5.45, 1080)], 175, 0.4),
    *walk_cues(12, [(0, 1700), (2.15, 1080)], 175, 0.4),
    *walk_cues(13, [(1.45, 1400), (2.85, 845), (3.2, 845), (3.55, 700)], 164, 0.4),
    *walk_cues(13, [(wt(13, 'تشيلها') + 0.4, 700), (5.6, 1560)], 164, 0.5), *walk_cues(13, [(6.45 + 0.1, 1480), (7.0, 1330)], 164, 0.3),
    *walk_cues(13, [(5.0, 250), (6.6, 1000)], 168, 0.3),
    *walk_cues(14, [(wt(14, 'تشوف') - 0.15, 250), (wt(14, 'تشوف') + 0.75, 560), (wt(14, 'بإصبع') - 0.85, 560), (wt(14, 'بإصبع') - 0.15, 700)], 175, 0.4),
    *walk_cues(15, [(wt(15, 'والكل') - 0.1, 520), (wt(15, 'والكل') + 0.9, 860)], 175, 0.3),
    *walk_cues(15, [(wt(15, 'والكل') - 0.1, -250), (wt(15, 'والكل') + 0.8, 470)], 218, 0.35), *walk_cues(15, [(wt(15, 'والكل') - 0.1, 2200), (wt(15, 'والكل') + 0.9, 1230)], 218, 0.35),
    *walk_cues(16, [(wt(16, 'أو') - 0.1, 1290), (wt(16, 'أو') + 0.5, 900)], 179, 0.4),
    *walk_cues(17, [(0, -150), (1.5, 250)], 164, 0.3), *walk_cues(17, [(0, 2150), (1.9, 1150)], 164, 0.3),
    *walk_cues(18, [(0, 480), (1.05, 860)], 175, 0.4),
    *walk_cues(19, [(wt(19, 'تبي') - 0.4, 1560), (wt(19, 'تبي') + 0.85, 860)], 172, 0.4), *walk_cues(19, [(wt(19, 'بس') + 0.5, 860), (wt(19, 'فتسلّم') - 0.05, 1460)], 172, 0.3),
    *walk_cues(20, [(wt(20, 'وتحاول') - 0.1, 1780), (wt(20, 'وتحاول') + 0.6, 1250)], 175, 0.4), *walk_cues(20, [(wt(20, 'وأمك') - 0.7, -150), (wt(20, 'وأمك') + 0.35, 430)], 172, 0.4),
    *walk_cues(21, [(wt(21, 'والسما') - 0.15, 560), (wt(21, 'والسما') + 0.85, 1030)], 175, 0.4),
    *walk_cues(27, [(wt(27, 'وأبو') - 0.3, 1060), (wt(27, 'وأبو') + 0.6, 760)], 168, 0.3), *walk_cues(27, [(wt(27, 'تعال') + 0.3, 260), (wt(27, 'يحط') + 0.2, 440)], 172, 0.3),
    *walk_cues(29, [(0, 1250), (1.3, 900)], 175, 0.4),
    # 30: the outro has no effects.
]
# Scene changes are straight cuts: no whoosh between scenes.

def duck(voice, depth=0.65):
    # The effects drop to about a third while Stiko talks, so his words stay clear.
    hop = SR // 100; frames = len(voice) // hop + 1
    pad = np.zeros(frames * hop); pad[:len(voice)] = voice
    talk = (np.sqrt((pad.reshape(frames, hop) ** 2).mean(1)) > 0.01).astype(float)
    k = 15; talk = np.convolve(talk, np.ones(k) / k, 'same')            # about 0.15 s fades
    return np.repeat(1 - depth * np.clip(talk * 2, 0, 1), hop)[:len(voice)]

def level(v, db=-18.0):
    # Every voice clip gets the same loudness, so no scene sounds quieter than the rest.
    rms = np.sqrt(np.mean(v ** 2))
    return v * (10 ** (db / 20) / rms) if rms > 0 else v

def read_wav(p):
    with wave.open(p) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768
        if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(1)
        if w.getframerate() != SR: raise ValueError(f'{p}: expected {SR} Hz')
    return x

def mix(out_path):
    n = int(TOTAL * SR); master = np.zeros(n)
    for scene, t0, snd, gain in CUES:
        place(master, snd * gain * 0.42, START[scene - 1] + t0)
    # Soft limit the effects, so one loud hit (the clap) cannot force the whole mix down.
    master = 0.45 * np.tanh(master / 0.45)
    voice = np.zeros(n)
    for clip in TL['voice']:
        place(voice, level(read_wav(os.path.join(HERE, clip['file']))) * 0.92, clip['at'])
    master *= duck(voice)
    master += voice
    master *= env(n, 0.01, 0.6)
    peak = np.max(np.abs(master)); master = master / max(peak, 1e-9) * 0.89 if peak > 0.89 else master
    pcm = (np.clip(master, -1, 1) * 32767).astype('<i2')
    with wave.open(out_path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.repeat(pcm, 2).tobytes())

if __name__ == '__main__':
    mix(sys.argv[1] if len(sys.argv) > 1 else 'mix.wav')
    print('ok', round(TOTAL, 2), 'cues', len(CUES))
