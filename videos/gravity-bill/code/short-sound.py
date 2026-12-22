"""Sound effects for the Short, made from scratch (no music, no samples). Usage: python short-sound.py OUT.wav [VOICE.wav]"""
import sys, os, json, wave, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import under
R = 48000; T = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'short-timing.json')))['shots']; N = int((T[-1]['start'] + T[-1]['dur']) * R); mix = np.zeros(N + R); rng = np.random.default_rng(3)
tt = lambda d: np.arange(int(d * R)) / R
def add(x, t, g=1.0): i = int(t * R); n = min(len(x), len(mix) - i); mix[i:i + n] += x[:n] * g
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
s = [x['start'] for x in T]; d = [x['dur'] for x in T]; q = [x['cue'] for x in T]
add(rumble(d[0]), 0, .5); add(wind(d[0]), 0, .12); c = q[0][0]
for i in range(int(d[0] - c)): add(tick(), c + i, .5); add(beat(), c + i, .7); add(beat(), c + i + .28, .4)
add(quack(), d[0] - .7, .4)
add(ding(), s[1] + .5, .35); add(ding(1760), s[1] + .62, .3); a = s[1] + q[1][1]; add(whoosh(1.0), a, .4); add(whoosh(1.4), a + .9, .35); add(beat(), a + 2.2, .9)
for k in q[2][:2]: add(pop(), s[2] + k, .5)
c = s[2] + q[2][2]; add(quack(), c, .5); add(ding(1568), c + .1, .25); add(whoosh(.8), c + .2, .3)
add(wind(d[3], 250, 1600), s[3], .3); add(whoosh(.7), s[3] + q[3][0] - .3, .5)
add(wind(d[4]), s[4], .14); [add(snap(), s[4] + k + .03, .2) for k in (0, q[4][0])]; b = s[4] + q[4][1]; n = d[4] - q[4][1]
t = tt(n); add(fade(band(np.sign(np.sin(2 * np.pi * 62 * t)) + .4 * rng.standard_normal(len(t)), 40, 420), .1, .05), b, .22)
t = tt(.5); add(fade(np.sin(2 * np.pi * 370 * t) + np.sin(2 * np.pi * 440 * t), .02, .05), s[4] + q[4][2], .14)
add(wind(d[5], 120, 500), s[5], .1); add(ding(988, 1.4), s[5] + q[5][0], .16); add(quack(), s[5] + d[5] * .5, .22)
t = tt(q[6][0]); add(fade(band(rng.standard_normal(len(t)), 500, 1400) * (np.sin(2 * np.pi * 17 * t) > .3), .1, .01), s[6], .12); add(snap(), s[6] + q[6][0], .8)
h = s[7]
REL = s[7] + q[7][1] + .45
while h < REL - .2: add(beat(), h, .8); add(beat(), h + .26, .45); h += .95
add(whoosh(1.2), REL, .6); add(wind(s[8] + q[8][0] + .35 - REL, 250, 1800), REL, .3)
add(beat(), s[8] + q[8][0] + .35, 1.2); add(pop(), s[9] + .15, .4); add(quack(), s[9] + d[9] * .35, .55); add(ding(), s[9] + q[9][0], .25)
mix = np.tanh(mix[:N] * .9)
if len(sys.argv) > 2:
    w = wave.open(sys.argv[2]); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; assert w.getframerate() == R and w.getnchannels() == 1
    v = np.pad(v, (0, max(0, N - len(v))))[:N]; e = np.convolve(abs(v), np.ones(9600) / 9600, 'same'); mix = under(mix * .55 * (1 - .5 * np.minimum(1, e * 12)), v)
w = wave.open(sys.argv[1], 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(mix, -1, 1) * 30000).astype(np.int16).tobytes()); print('sound', round(N / R, 1), 's peak', round(abs(mix).max(), 2))
