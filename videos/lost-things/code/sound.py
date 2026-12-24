"""Sound effects for the episode, made from scratch (no music, no samples), under the voice.
Reads timing.json and cuts.json, output/voice.wav; writes output/mix.wav. Usage: python sound.py [short]"""
import subprocess, json, os, sys, wave, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.dirname(H); sys.path.insert(0, V + '/../gravity-bill/code')
from sfx import *
NAME = 'short-' if sys.argv[1:] == ['short'] else ''
T = {s['n']: s for s in json.load(open(H + f'/{NAME}timing.json'))['scenes']}
w = wave.open(V + f'/output/{NAME}voice.wav'); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; fx = np.zeros(len(v) + R * 3)
import re
bare = lambda x: re.sub('[^\u0621-\u064a]', '', x)
def at(n, word=None, k=1, end=False):
    if word is None: return T[n]['start']
    m = [x for x in T[n]['words'] if bare(x[0]) == bare(word)]; return T[n]['start'] + m[k - 1][2 if end else 1]
def add(t, x, g=1.0):
    i = int(t * R); a = max(i, 0); x = np.asarray(x)[a - i:]; b = min(len(fx), a + len(x)); fx[a:b] += g * x[:b - a]
def echo(x, d=.13, k=.35, n=4):
    y = np.zeros(len(x) + int(d * n * R)); [y.__setitem__(slice(int(i * d * R), int(i * d * R) + len(x)), y[int(i * d * R):int(i * d * R) + len(x)] + x * k ** i) for i in range(n)]; return y
def knock(p=1.0, soft=0): t = tt(.32); return np.sin(2 * np.pi * (105 * p * t + 3 * (1 - np.exp(-t * 60)))) * np.exp(-t * 20) + (.18 if soft else .5) * band(rng.standard_normal(len(t)), 300, 1800 if soft else 3200) * np.exp(-t * 60)
def creak(d=.7): t = tt(d); f = 230 + 90 * np.sin(2 * np.pi * 1.1 * t) + 120 * t; p = 2 * np.pi * np.cumsum(f) / R; return fade(band((np.sin(p) + .6 * np.sin(2.7 * p)) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 31 * t + 4 * np.sin(5 * t)))), 200, 2600), .05, .2) * .6
def shine(d=2.2, base=660, up=1): t = tt(d); return sum(np.where(t > i * .09, np.sin(2 * np.pi * base * m * np.maximum(t - i * .09, 0)) * np.exp(-np.maximum(t - i * .09, 0) * 3.2) * np.minimum(1, np.maximum(t - i * .09, 0) * 200), 0) for i, m in enumerate([1, 1.25, 1.5, 2, 2.5][::up])) / 3
def warm(d, f=(196, 247, 294, 392)): t = tt(d); return fade(sum(np.sin(2 * np.pi * q * t + i) * (.7 + .3 * np.sin(2 * np.pi * (.17 + .05 * i) * t + i)) for i, q in enumerate(f)) / 4, min(1.4, d * .4), min(1.8, d * .4))
def meow(): t = tt(.75); f = np.interp(t, [0, .15, .4, .75], [430, 760, 700, 420]); p = 2 * np.pi * np.cumsum(f * (1 + .01 * np.sin(2 * np.pi * 7 * t))) / R; o = np.interp(t, [0, .2, .5, .75], [.2, 1, .7, .1]); return fade((np.sin(p) + o * .7 * np.sin(2 * p) + o * .45 * np.sin(3 * p) + .2 * np.sin(4 * p)) * .5, .06, .2)
def purr(d): t = tt(d); return fade(band(rng.standard_normal(len(t)), 40, 260) * (.5 + .5 * np.sin(2 * np.pi * 24 * t)) * (.7 + .3 * np.sin(2 * np.pi * .7 * t)), .4, .5)
# His own laugh, recorded by the narrator and lifted to a child's height.
LAUGH = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', V + '/05-voiceover/audio/laugh.mp3', '-ac', '1', '-af', f'silenceremove=start_periods=1:start_threshold=-45dB,asetrate={int(44100 * 1.32)},aresample={R}', '-f', 's16le', '-'], capture_output=True, check=True).stdout, np.int16) / 32768; LAUGH = LAUGH / abs(LAUGH).max() * .6
def birds(d): x = np.zeros(int(d * R)); r = np.random.default_rng(5); [x.__setitem__(slice(a, a + len(y)), x[a:a + len(y)] + y * g) for a, y, g in [(int(r.uniform(0, d - .4) * R), (lambda t, f: np.sin(2 * np.pi * (f * t + 260 * np.sin(2 * np.pi * 11 * t) / 22)) * np.sin(np.pi * t / .16) ** 2)(tt(.16), r.uniform(2600, 4200)), r.uniform(.3, 1)) for _ in range(int(d * 2.4))]]; return x
def crickets(d): t = tt(d); return fade(np.sin(2 * np.pi * 4300 * t) * np.clip(np.sin(2 * np.pi * 19 * t), 0, 1) * (np.sin(2 * np.pi * .8 * t) > .1), .3, .3)
def sizzle(d): t = tt(d); return fade(band(rng.standard_normal(len(t)), 2500, 9000) * (.6 + .4 * band(rng.standard_normal(len(t)), .5, 9)), .1, .3)
def clatter(d, n, lo=400, hi=5000):
    x = np.zeros(int((d + .3) * R)); r = np.random.default_rng(int(n))
    for _ in range(int(n)): t = tt(.12); y = (np.sin(2 * np.pi * r.uniform(lo, hi) * t) + .5 * band(r.standard_normal(len(t)), lo, hi)) * np.exp(-t * r.uniform(35, 90)); a = int(r.uniform(0, d) * R); x[a:a + len(y)] += y * r.uniform(.25, 1)
    return x / max(1, n ** .33)
def boing(f=170): t = tt(.35); return np.sin(2 * np.pi * (f * t + 130 * t * t)) * np.exp(-t * 11) * np.minimum(1, t * 200)
def tock(): t = tt(.07); return np.sin(2 * np.pi * 900 * t) * np.exp(-t * 70) + .4 * band(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 150)
def slam(): t = tt(.5); return np.sin(2 * np.pi * 68 * t) * np.exp(-t * 11) + .7 * band(rng.standard_normal(len(t)), 90, 1500) * np.exp(-t * 24)
def ring(): t = tt(.42); return fade((np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 480 * t)) * .5, .01, .02)
def steps(t0, t1, k=.3, g=.16):
    while t0 < t1: add(t0, knock(1.7, 1)[:int(.1 * R)], g); t0 += k
kn = lambda ts, g=.55, p=1.0: [add(t, echo(knock(p * (1 + .03 * (i % 2))), .05, .25, 3), g) for i, t in enumerate(ts)]
end = lambda n: T[n]['start'] + T[n]['dur']
if NAME:
    # the Short
    add(0, crickets(end(1)), .010); add(at(7, 'وفجأة'), crickets(end(9) - at(7, 'وفجأة')), .010); add(at(2), birds(T[2]['dur']), .012); add(at(10, 'إلا'), birds(end(11) - at(10, 'إلا')), .026)
    e = at(1, 'يدق', end=True); kn([.05, .32, e - .1, e + .16], .6); add(at(1), rumble(T[1]['dur']), .10); add(at(1, 'واللي') - .1, warm(2.8, (98, 116, 147)), .16)
    kn([at(2) + .2, at(2) + .45], .4); add(at(2, 'تفتح'), creak(.45), .12); add(at(2, 'فردة') - .1, shine(1.8, 740), .26)
    add(at(3) + .05, clatter(1.2, 24, 900, 4200), .16); add(at(3, 'وسماعة') - .06, pop(), .45); add(at(3, 'وخمسين') - .05, shine(1.6, 880), .26); add(at(3, 'تقول'), clatter(1.6, 30, 2600, 7200), .16); [add(at(3, 'تقول') + i * .33, boing(150 + 60 * (i % 2)), .2) for i in range(5)]
    kn([at(4) + x for x in (.1, .3, .5, .7)], .5)
    for u, c in (('تجيك', 1), ('الدرج', 0), ('الثلاجة', 0)): a = at(4, u) - (.1 if c else .2); add(a, slam(), .35); add(a, clatter(.8, 12, 500, 3200), .16); add(a, clatter(.6, 26, 3000, 9000) if c else whoosh(.5), .30 if c else .12)
    add(at(4, 'كل'), clatter(1.4, 22, 300, 1900), .16); add(at(4, 'رجع') - .05, beat(), .9); add(at(4, 'رجع') - .05, shine(1.4, 660), .2)
    add(at(5), creak(.35), .10); add(at(5, 'وحتى') - .1, creak(.4), .10); add(at(5, 'وحشتني') - .1, warm(1.9, (262, 330, 392)), .12)
    add(at(7), clatter(1.4, 30, 300, 2200), .14); add(at(7, 'وفجأة') - .05, echo(ding(294, 1.4), .3, .4, 3), .24); a = at(7, 'سكون') + .1
    while a < end(7) - .3: add(a, beat(), .7); add(a + .17, beat(), .42); a += .66
    add(at(7, 'ودقة') - .32, echo(knock(1.25, 1), .09, .35, 5), .55)
    add(at(8) + .1, creak(1.3), .12); add(at(8, 'جدتك') - .6, warm(3.6, (196, 247, 294, 392)), .24); add(at(8, 'جدتك') - .05, shine(2.4, 784), .22)
    add(at(9), warm(T[9]['dur'], (175, 220, 262)), .12); add(at(10), warm(T[10]['dur'], (196, 247, 294, 370)), .12)
    a = at(10, 'ومع'); [add(a + i * .16, shine(1.1, 880 + 90 * (i % 4)), .08) for i in range(9)]; add(at(10, 'فردة') - .1, shine(1.6, 740), .16); add(at(11, 'وش') - .1, pop(), .3); add(at(11, 'لك', end=True) + .15, shine(1.6, 880), .2)
    e = at(6, 'الباب', end=True); kn([e + .02, e + .26], .5); add(at(6, 'وما') - .15, creak(.4), .10); e = at(6, 'ضحكة', end=True); add(e - .05, LAUGH, 1.1); add(at(6, 'ضحكتك') - .15, shine(1.8, 784), .14); add(at(6, 'ضحكتك'), warm(2.4, (262, 330, 392)), .10); steps(at(6, 'ضحكتك') + .55, at(6, 'ضحكتك') + 1.75, .2, .14)
else:
    # the places
    for a, b in [(1, 3), (27, 32), (34, 36), (43, 43)]: d = end(b) - at(a); add(at(a), crickets(d), .010)
    add(at(4), birds(end(10) - at(4)), .012); add(at(40), birds(end(42) - at(40)), .028); add(at(37), birds(end(39) - at(37)), .010)
    # 1-3
    kn([at(1) + x for x in (.3, .72, 1.14)]); e = at(1, 'يدق', end=True); kn([e + .08, e + .34], .5); add(at(1), rumble(T[1]['dur']), .10); add(at(1, 'واللي') - .1, warm(2.6, (98, 116, 147)), .16)
    add(at(2), clatter(3.2, 24, 300, 2500), .10); add(at(2, 'وقدامك') - .2, whoosh(.9), .20); add(at(2, 'باب'), beat(), .5); add(at(2, 'باب') + .5, beat(), .4)
    [add(at(3) + .2 + i * .62, beat(), .45) for i in range(2)]; add(at(3, 'لحظة') - .03, snap(), .35); r0 = at(3, 'السالفة', end=True) + .05; r1 = at(3, 'بدت', 2) - .1
    x = np.concatenate([tick() for _ in range(40)]); x = band(rng.standard_normal(int((r1 - r0) * R)), 500, 6000); q = np.arange(len(x)) / R; add(r0, fade(x * (.5 + .5 * np.sin(2 * np.pi * (14 * q + 9 * q * q))), .03, .05), .22)
    add(at(3, 'بفردة') - .02, pop(), .4); add(at(3, 'بفردة') + .72, shine(), .28)
    # 4-10
    s = at(4); [add(s + .05 + i * .11, ding(1900 if i % 2 else 1600, .12), .16) for i in range(12)]; steps(s + .3, at(4, 'تحت'), .24); [add(at(4, 'لا', k) - .02, boing(120), .30) for k in (1, 2)]; add(at(4, 'ورا') - .05, rumble(2.2), .16); add(at(4, 'تصرخ'), clatter(1.8, 18), .16)
    e = at(5, 'يدق', end=True); kn([e + .06, e + .32, e + .58]); add(at(5, 'تفتح') + .02, creak(.45), .12); add(at(5, 'فردة') - .08, shine(1.8, 740), .26); [add(at(5, 'واقفة') + i * .63, boing(210), .16) for i in range(2)]
    add(at(6, 'تسكر') + .42, slam(), .42); e = at(6, 'يدق', end=True); kn([e + .05, e + .3]); add(at(6, 'تفتح') - .05, creak(.35), .12); add(at(6, 'ريموت') - .08, pop(), .4)
    for k in (1, 2, 3): e = at(7, 'يدق', k) + .16; kn([e, e + .24]); add(e + .5, creak(.35), .12)
    for u in ('سماعة', 'مفتاح'): add(at(7, u) - .08, pop(), .45)
    add(at(7, 'مفتاح') + .05, clatter(.4, 8, 2200, 6000), .16); add(at(7, 'مظلتك') - .08, whoosh(.4), .3); add(at(7, 'معصبة') - .1, rumble(1.0), .3)
    [add(at(8) + .15 + i * .28, pop(), .25) for i in range(4)]; a = at(8, 'تقرأها') - .05; l = (at(8, 'وتفهم') - .05 - a) / 4; [add(a + i * l, tick(), .3) for i in range(4)]; add(at(8, 'القاعدة'), ding(1320), .3)
    [add(at(9) + i * .2, boing(230 + 12 * (i % 5)), .07) for i in range(28)]; [add(at(9, u), pop(), .22) for u in ('الجديد', 'للقديم')]
    add(at(10), fade(band(rng.standard_normal(int(1.2 * R)), 200, 1400), .05, .1), .14); add(at(10, 'وتجلس'), knock(.8), .3)
    # 11-14
    kn([at(11) + .2, at(11) + .46], .75); add(at(11) + .85, creak(.3), .12); add(at(11) + 1.0, clatter(3.0, 90, 900, 5200), .24); add(at(11, 'كلها'), pop(), .3); add(at(11, 'وما') + .2, pop(), .25)
    [kn([at(n) + .1, at(n) + .33], .65) for n in (12, 13, 14)]; add(at(12) + .52, creak(.3), .12); add(at(12) + .82, clatter(1.2, 30, 500, 1900), .26); add(at(12, 'اللي') + .05, rumble(1.6), .28)
    add(at(13) + .52, creak(.3), .12); add(at(13) + .77, clatter(3.6, 60, 2600, 7200), .18); add(at(13, 'خمسة'), ding(1560, .5), .22); add(at(13, 'وعشرة'), ding(1860, .5), .22); add(at(13, 'وخمسين') - .05, shine(1.8, 880), .26); [add(at(13, 'ترقص') + i * .33, boing(150 + 60 * (i % 2)), .22) for i in range(9)]; add(at(13, 'غني'), clatter(1.4, 30, 2600, 7200), .16)
    add(at(14) + .52, creak(.3), .12); steps(at(14) + .87, at(14, 'اللي'), .17, .2); add(at(14, 'اللي') + .6, whoosh(.9), .16); add(at(14, 'رجع') - .05, shine(1.4, 990), .24); add(at(14, 'متأخر') + .1, boing(100), .3)
    # 15-20
    add(at(15, 'يدق'), knock(), .4); e0, e1, b = at(15, 'ينضرب'), at(15, 'ينضرب', end=True), at(15, 'والأشياء'); [add(e0 + i * .17, slam(), .42) for i in range(30) if e0 + i * .17 < e1 + .7 or e0 + i * .17 > b]; add(b, clatter(1.8, 24), .14)
    for u, c in (('الشباك', 1), ('الدرج', 0), ('الثلاجة', 0)): a = at(16, u) - .2; add(a, slam(), .5); add(a, clatter(1.0, 34, 500, 4200), .24); add(a, clatter(.7, 26, 3000, 9000) if c else whoosh(.5), .30 if c else .15)
    [add(at(17) + i * .5, whoosh(.45), .10) for i in range(4)]; a = at(17, 'تنزل') - .2; r = np.random.default_rng(2); [add(a + r.uniform(0, 2.2), boing(r.uniform(90, 170)), r.uniform(.14, .30)) for _ in range(28)]
    add(at(18), clatter(5.8, 70, 300, 2400), .20); [add(at(18, u) - .08, whoosh(.45), .22) for u in ('للركبة', 'للبطن', 'للرقبة')]; [add(at(18, 'صرت') + i * .45, whoosh(.4), .2) for i in range(4)]
    add(at(19, 'ترمي') + .38, whoosh(.5), .3); add(at(19, 'الشباك', end=True) + .1, clatter(.35, 8, 2500, 7000), .14); add(at(19, 'وتطير'), whoosh(1.0), .18); add(at(19, 'اللي') - .15, slam(), .5); add(at(19, 'اللي') - .1, warm(3, (82, 98, 123)), .2)
    [add(at(20, 'برا', k), whoosh(.45), .34) for k in (1, 2)]; add(at(20, 'المظلة'), boing(90), .16); add(at(20, 'وتمسك'), warm(5.2, (220, 277, 330)), .10)
    # 21-26
    [add(at(21) + .2 + i * .15, tock(), .22) for i in range(15)]; add(at(21, 'أغلى') - .1, shine(2, 590), .22)
    add(at(21, 'والأشياء') - .05, creak(.35), .10); add(at(22, 'حتى') - .1, creak(.35), .11)
    e = at(22, 'الباب', end=True); kn([e + .05, e + .3], .5); add(at(22, 'مواء', end=True) + .02, meow(), .24); add(at(22, 'طلع') - .05, wind(2.6), .10); add(at(22, 'ويقفز') + .1, whoosh(.6), .26); add(at(22, 'كأنه') - .1, purr(1.9), .20); add(at(22, 'كأنه') - .1, warm(1.9, (262, 330, 392)), .09)
    e = at(23, 'الباب', end=True); kn([e + .05, e + .28], .5); add(at(23, 'صاحبك') - .15, creak(.4), .11); [add(at(23, 'آخر') + i * .52, boing(130), .22) for i in range(3)]; add(at(23, 'تهاوشتوا'), rumble(1.5), .22)
    a, b = at(24, 'يعتذر') - .3, at(24, 'خمستعش') + .3; [add(a + (b - a) * i / 14, tock(), .26) for i in range(15)]; add(at(24), warm(4.6, (147, 175, 220)), .11)
    add(at(25, 'وتضحكون') + .1, shine(1.6, 784), .15); add(at(25, 'لين'), warm(2.6, (262, 330, 392)), .10)
    e = at(26, 'الباب', end=True); kn([e + .08, e + .3], .5); e = at(26, 'ضحكة', end=True); add(e - .05, LAUGH, 1.1); steps(at(26, 'تدخل'), at(26, 'وكل'), .2, .14); a = at(26, 'وكل') - .1; [add(a + d, x, g) for d in (.55, 1.55, 2.6) for x, g in ((ding(990, 1.2), .16), (tick(), .3))]; add(end(26) - 1.2, LAUGH[:int(1.2 * R)] * np.linspace(1, 0, int(1.2 * R)), .3)
    # 27-31: midnight. The ticking stops, and only the door is left
    [add(at(27) + i * .5, tock(), .34) for i in range(3)]; e = at(27, 'الليل', end=True); add(e, echo(ding(392, 1.6), .3, .4, 3), .40); add(at(27, 'كل') - .1, warm(3.2, (73, 110)), .16)
    add(at(28, 'تدخل') - .1, fade(band(rng.standard_normal(int(.7 * R)), 1500, 6000), .1, .3), .14); add(at(28, 'باقي') - .12, echo(ding(294, 1.4), .3, .4, 3), .26)
    for a, b in [(at(29, 'وقلبك') - .1, end(29))]:
        while a < b - .3: add(a, beat(), .75); add(a + .17, beat(), .45); a += .645
    add(at(30) + .35, echo(knock(1.25, 1), .09, .35, 5), .50); a = at(30, 'تمد'); [add(a + i * .55, beat(), .5) for i in range(3)]; a = at(30, 'وتفتح'); add(a + .15, creak(1.6), .12); add(a + .4, warm(5.6, (196, 247, 294, 392)), .24); add(a + 1.3, shine(2.6, 784), .20)
    # 32-36
    add(at(32), warm(4, (196, 247, 294)), .07); add(at(32, 'نحفت'), boing(190), .14)
    steps(at(33), at(33, 'وتدخل'), .48, .12); add(at(33, 'وتدخل') - .05, sizzle(2.0), .10); [add(at(33, 'وتدخل') + i * .36, ding(2300, .2), .05) for i in range(4)]; add(at(33, 'نفس') - .1, shine(1.8, 700), .22)
    add(at(35, 'رحت') - .2, warm(T[35]['dur'] - 1.2, (175, 220, 262)), .15); add(at(36), warm(T[36]['dur'], (196, 247, 294, 370)), .10); add(at(36, 'ومشمش') - .2, purr(3), .16)
    # 37-39
    for u in ('الأقلام', 'والكور'): a = at(37, u) + .2; [add(a + i * .16, shine(1.1, 880 + 90 * (i % 4)), .07) for i in range(8)]
    add(at(37, 'دق'), ring(), .10); add(end(37) - .9, shine(1.6, 784), .14); add(at(38), warm(T[38]['dur'], (196, 247, 311)), .10)
    a = at(38, 'قلبك') - .1; [(add(a + i * .63, beat(), .6), add(a + .17 + i * .63, beat(), .35)) for i in range(3)]; add(a, shine(2.2, 660), .20)
    add(at(39, 'مع') - .4, warm(5.6, (196, 247, 294, 392)), .20); a = at(39, 'ولدي', end=True) + .3; [add(a + i * .13, shine(1.8, 784 + 70 * (i % 5)), .08) for i in range(9)]; add(a, wind(2.0), .07)
    # 40-43
    add(at(40), warm(2.4, (262, 330, 392)), .12); add(at(41, 'فردة') - .1, shine(2, 740), .20); add(at(41, 'وداخلها') + .1, fade(band(rng.standard_normal(int(.45 * R)), 1500, 7000), .05, .15), .14); add(at(41, 'البسها') - .1, warm(3.6, (196, 247, 294, 392)), .13)
    [add(at(42, 'وتدق') + i * .13, ding([770, 852, 941, 697, 1209][i % 5], .14), .10) for i in range(7)]; e = at(42, 'سنة', end=True) + .02; add(e, ring(), .22); add(e + 1.0 - .98 + .98, ring()[:int(.12 * R)], .0); add(at(42, 'يرد') - .1, tick(), .4); add(at(42, 'جزاء', end=True) + .1, shine(1.6, 880), .20)
    a = at(43, 'لو'); kn([a + .25, a + .5], .30); add(at(43, 'مين'), pop(), .3); add(at(43, 'اكتبوا'), pop(), .3); e = at(43, 'التعليقات', end=True) + .5; kn([e + .15, e + .4], .62); add(e + .5, warm(1.9, (98, 147)), .16)
fx = fx[:len(v)]; k = int(.5 * R); fx[-k:] *= np.linspace(1, 0, k); fx += band(np.random.default_rng(9).standard_normal(len(v)), 90, 1400) * .0016; y = under(fx, v, R, .24)  # a soft room, so no pause is dead; y *= min(1, .97 / abs(y).max())
o = wave.open(V + f'/output/{NAME}mix.wav', 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes((y * 32767).astype(np.int16).tobytes()); print('mix', round(len(y) / R, 2), 's')
