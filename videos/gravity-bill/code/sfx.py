"""Sound effects made from scratch: no music, no samples. Used by film-sound.py."""
import numpy as np
R = 48000; rng = np.random.default_rng(3)
tt = lambda d: np.arange(int(d * R)) / R
def band(x, lo, hi): f = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / R); f *= (q > lo) * (q < hi); y = np.fft.irfft(f, len(x)); return y / (abs(y).max() + 1e-9)
fade = lambda x, a, b: x * np.minimum(1, np.arange(len(x)) / (a * R)) * np.minimum(1, np.arange(len(x))[::-1] / (b * R))
def wind(d, lo=180, hi=900): t = tt(d); return fade(band(rng.standard_normal(len(t)), lo, hi) * (.6 + .4 * np.sin(2 * np.pi * .35 * t + 1)), .25, .35)
def whoosh(d=.6): t = tt(d); return band(rng.standard_normal(len(t)), 300, 3500) * np.sin(np.pi * t / d) ** 2
def ding(f=1320, d=.9): t = tt(d); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.01 * t)) * np.exp(-t * 6) * np.minimum(1, t * 400)
def beat(): t = tt(.3); return np.sin(2 * np.pi * (48 * t + 4 * (1 - np.exp(-t * 25)))) * np.exp(-t * 13)
def quack(): # rubber squeak
    t = tt(.26); f = 820 + 520 * np.sin(np.pi * t / .26); p = 2 * np.pi * np.cumsum(f) / R; return fade((np.sin(p) + .5 * np.sin(2 * p) + .3 * np.sin(3 * p)) * .6, .012, .06)
def tick(): t = tt(.05); return np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 90)
def snap(): t = tt(.35); return band(rng.standard_normal(len(t)), 700, 9000) * np.exp(-t * 28) + .8 * np.sin(2 * np.pi * 130 * t) * np.exp(-t * 18)
def rumble(d): t = tt(d); return fade(band(rng.standard_normal(len(t)), 28, 95), .8, .3)
def pop(): t = tt(.12); return np.sin(2 * np.pi * (300 * t + 1800 * t * t)) * np.exp(-t * 22)

def under(fx, v, r=48000, gap=.2):
    """Voice over effects: wherever somebody is speaking, the effects stay about 14 dB below the voice.
    They go down just before he speaks and come back slowly, so nothing pumps, and soft air runs under everything, so nothing drops to dead silence."""
    h = r // 100; n = -(-len(v) // h); lev = lambda x: np.sqrt((np.pad(x, (0, n * h - len(x))).reshape(n, h) ** 2).mean(1)); wide = lambda x, a, b, f: np.array([f(x[max(0, i - a):i + b + 1]) for i in range(n)])
    a, b = wide(lev(v), 12, 12, np.max), wide(lev(fx), 6, 6, np.max); talk = wide(lev(v) > .006, 18, 8, np.any)
    g = wide(np.where(talk, np.minimum(1, a * gap / np.maximum(b, 1e-5)), 1), 2, 6, np.min)
    for i in range(1, n): g[i] = min(g[i], g[i - 1] + (1 - g[i - 1]) * .025)
    g = np.convolve(np.pad(g, 4, 'edge'), np.ones(9) / 9, 'valid'); m = len(v)
    q = np.random.default_rng(1).standard_normal(m); f = np.fft.rfft(q); w = np.fft.rfftfreq(m, 1 / r); f *= (w > 90) * (w < 1400) / np.sqrt(np.maximum(w, 90)); q = np.fft.irfft(f, m); q *= .0055 / q.std()
    return fx * np.interp(np.arange(m), np.arange(n) * h + h / 2, g) + v + q * (.85 + .15 * np.sin(np.arange(m) / r * .9))
