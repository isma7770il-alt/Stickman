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
s = [x['start'] for x in T]; d = [x['dur'] for x in T]
def at(i, w, k=1): return s[i] + [z for z in T[i]['words'] if z[0].strip('.،؟!…:') == w][k - 1][1]
def cut(t, g=.22): add(whoosh(.35), t - .2, g)  # a soft sweep into a new shot
# 1: the moon is falling
add(rumble(s[1] + .6), 0, .6); add(wind(at(0, 'مين') + .6, 150, 800), 0, .14); c = at(0, 'وباقي') - .08
for i in range(3): add(tick(), c + i * .7, .6); add(beat(), c + i * .7, .9)
cut(at(0, 'مين')); add(beat(), at(0, 'مين') - .08, 1.2); add(beat(), at(0, 'أنت') - .06, 1.6); add(snap(), at(0, 'أنت') - .06, .3); add(whoosh(.4), at(0, 'وكله') - .1, .4); add(beat(), at(0, 'وكله') + .22, 1); add(quack(), at(0, 'بطة') + .5, .7)
# 2: twelve hours earlier
for k in range(9): add(tick(), s[1] + k * .13, .5)
b = at(1, 'يجيك'); add(ding(), b, .35); add(ding(1760), b + .12, .3); add(beat(), at(1, 'انتهى') - .08, 1.2); add(pop(), at(1, 'الجاذبية') - .1, .4); cut(at(1, 'تضحك')); a = at(1, 'لين'); add(whoosh(1.0), a - .05, .5); add(whoosh(1.2), a + .5, .3); add(ding(1568), at(1, 'بثلاثة') - .08, .2)
# 3: gravity or a duck
for k in range(10): add(tick(), s[2] + .15 + k * .1, .35)
add(ding(880, .6), at(2, 'خمس') + .05, .25); add(pop(), at(2, 'يا') - .06, .5); add(pop(), at(2, 'يا', 2) - .06, .5); add(quack(), at(2, 'بطة') + .25, .35); add(whoosh(.5), at(2, 'تنقلب') - .3, .3); add(beat(), at(2, 'وطبعًا') - .06, 1.2); f = at(2, 'اخترت') - .06
for k, z in enumerate((784, 988, 1318)): add(ding(z), f + k * .09, .25)
add(quack(), f + 1.0, .6)
# 4 and 5: the window, the sky, the poles, the bus
add(wind(d[3] + d[4] + .8, 200, 1300), s[3] - .3, .24); add(whoosh(.8), at(3, 'وفوقك') - .4, .55); add(beat(), at(3, 'وبس') - .05, 1); [add(snap(), s[4] + k, .22) for k in (.03,)]; add(snap(), at(4, 'تمسك', 2) - .04, .22); b = at(4, 'تمسك', 3) - .06; n = s[5] - b
t = tt(n); add(fade(band(np.sign(np.sin(2 * np.pi * 62 * t)) + .4 * rng.standard_normal(len(t)), 40, 420), .1, .1), b, .22)
t = tt(.5); add(fade(np.sin(2 * np.pi * 370 * t) + np.sin(2 * np.pi * 440 * t), .02, .05), at(4, 'النفق') - .1, .16)
# 6: the ropes and Noura
add(wind(d[5] + d[6] + .5, 120, 600), s[5] - .2, .15); add(whoosh(.8), s[5] + .1, .3); add(ding(1175, 1.2), at(5, 'نورة') - .1, .2); cut(at(5, 'بنت')); add(ding(988, 1.4), at(5, 'فتوعدها'), .16); add(ding(1318, 1.4), at(5, 'بتمشي'), .16)
# 7: the rope
k = at(6, 'ينقطع'); t = tt(k - s[6]); add(fade(band(rng.standard_normal(len(t)), 500, 1400) * (np.sin(2 * np.pi * 17 * t) > .3), .1, .01), s[6], .14); add(snap(), k, .9); add(whoosh(.8), k + .02, .4)
# 8: let go or hold on
REL = at(7, 'العمود', 2) + .12; add(wind(s[9] - s[7] + .3, 150, 900), s[7] - .3, .14); h = s[7]
while h < REL - .2: add(beat(), h, .9); add(beat(), h + .24, .5); h += .85 - .25 * (h - s[7]) / d[7]
for w in ((7, 'ما'), (7, 'ولو'), (7, 'ما', 3)): cut(at(*w) - .06, .18)
add(whoosh(1.2), REL - .05, .65)
# 9: the fingers
STOP = at(8, 'أصابعها') + .3; add(whoosh(STOP - s[8]), s[8], .3); add(beat(), STOP, 1.7); add(ding(1760, 1.6), STOP, .14)
# 10: the questions
add(beat(), s[9] + .04, 1.4); add(rumble(1.6), at(9, 'وليش') - .2, .8); add(beat(), at(9, 'وليش') - .06, 1.4); add(beat(), at(9, 'النهاية') - .06, 1.2); add(beat(), at(9, 'صدمة') - .06, 1.7); add(snap(), at(9, 'صدمة') - .06, .3); add(pop(), at(9, 'الحلقة') - .06, .5); add(ding(), at(9, 'الحلقة'), .25); add(quack(), at(9, 'القناة') + .62, .7)
mix = np.tanh(mix[:N] * .9)
if len(sys.argv) > 2:
    w = wave.open(sys.argv[2]); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; assert w.getframerate() == R and w.getnchannels() == 1
    v = np.pad(v, (0, max(0, N - len(v))))[:N]; e = np.convolve(abs(v), np.ones(9600) / 9600, 'same'); mix = under(mix * .55 * (1 - .5 * np.minimum(1, e * 12)), v)
w = wave.open(sys.argv[1], 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(mix, -1, 1) * 30000).astype(np.int16).tobytes()); print('sound', round(N / R, 1), 's peak', round(abs(mix).max(), 2))
