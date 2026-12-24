"""Sound effects for the episode, made from scratch (no music, no samples), under the voice.
Reads timing.json and cuts.json, output/voice.wav; writes output/mix.wav. Usage: python sound.py"""
import json, os, re, wave, numpy as np
from sfx import *
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.dirname(H)
T = {s['n']: s for s in json.load(open(H + '/timing.json'))['scenes']}; CUT = json.load(open(H + '/cuts.json'))
w = wave.open(V + '/output/voice.wav'); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; fx = np.zeros(len(v) + R * 3)
bare = lambda x: re.sub('[^\u0621-\u064a]', '', x)
def at(n, word=None, k=1, end=False):
    if word is None: return T[n]['start']
    m = [x for x in T[n]['words'] if bare(x[0]) == bare(word)]; assert len(m) >= k, (n, word)
    return T[n]['start'] + m[k - 1][2 if end else 1]
end = lambda n: T[n]['start'] + T[n]['dur']
def add(t, x, g=1.0):
    i = int(t * R); a = max(i, 0); x = np.asarray(x)[a - i:]; b = min(len(fx), a + len(x)); fx[a:b] += g * x[:b - a]
def echo(x, d=.13, k=.35, n=4):
    y = np.zeros(len(x) + int(d * n * R))
    for i in range(n): a = int(i * d * R); y[a:a + len(x)] += x * k ** i
    return y
def noise(d, lo, hi, a=.05, b=.1): return fade(band(rng.standard_normal(int(d * R)), lo, hi), a, b)
def warm(d, f=(196, 247, 294, 392)): t = tt(d); return fade(sum(np.sin(2 * np.pi * q * t + i) * (.7 + .3 * np.sin(2 * np.pi * (.17 + .05 * i) * t + i)) for i, q in enumerate(f)) / len(f), min(1.2, d * .35), min(1.6, d * .4))
def shine(d=1.8, base=660): t = tt(d); return sum(np.where(t > i * .08, np.sin(2 * np.pi * base * m * np.maximum(t - i * .08, 0)) * np.exp(-np.maximum(t - i * .08, 0) * 3.4) * np.minimum(1, np.maximum(t - i * .08, 0) * 200), 0) for i, m in enumerate([1, 1.26, 1.5, 2])) / 3
def boing(f=170): t = tt(.35); return np.sin(2 * np.pi * (f * t + 130 * t * t)) * np.exp(-t * 11) * np.minimum(1, t * 200)
def down(f=420, d=.7): t = tt(d); return np.sin(2 * np.pi * (f * t - f * .55 * t * t / d)) * fade(np.ones(len(t)), .02, .3)
def thud(p=1.0): t = tt(.45); return np.sin(2 * np.pi * (62 * p * t + 3 * (1 - np.exp(-t * 40)))) * np.exp(-t * 11) + .5 * band(rng.standard_normal(len(t)), 80, 1400) * np.exp(-t * 26)
def click(): t = tt(.09); return .8 * np.sin(2 * np.pi * 210 * t) * np.exp(-t * 60) + .6 * band(rng.standard_normal(len(t)), 1200, 5200) * np.exp(-t * 170)
def splat(): return noise(.5, 120, 1500, .004, .3) * np.exp(-tt(.5) * 9)
def clatter(d, n, lo=400, hi=5000):
    x = np.zeros(int((d + .3) * R)); r = np.random.default_rng(int(n))
    for _ in range(int(n)): t = tt(.12); y = (np.sin(2 * np.pi * r.uniform(lo, hi) * t) + .5 * band(r.standard_normal(len(t)), lo, hi)) * np.exp(-t * r.uniform(35, 90)); a = int(r.uniform(0, d) * R); x[a:a + len(y)] += y * r.uniform(.25, 1)
    return x / max(1, n ** .33)
def crowd(d): t = tt(d); return fade(band(rng.standard_normal(len(t)), 220, 1100) * (.5 + .5 * abs(band(rng.standard_normal(len(t)), 1.5, 7))), .3, .4)
def claps(d, n): return clatter(d, n, 900, 2600)
def rainy(d): t = tt(d); return fade(band(rng.standard_normal(len(t)), 900, 8000) * .8 + .5 * band(rng.standard_normal(len(t)), 200, 900), .4, .8)
def waves(d): t = tt(d); return fade(band(rng.standard_normal(len(t)), 200, 2600) * (.35 + .65 * np.sin(np.pi * t / 3.2) ** 2), .3, .4)
def hum(d, f=52): t = tt(d); return fade(.7 * np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2 * t + 1) + .35 * band(rng.standard_normal(len(t)), 60, 420), .25, .25)
def sizzle(d): t = tt(d); return fade(band(rng.standard_normal(len(t)), 2500, 9000) * (.6 + .4 * band(rng.standard_normal(len(t)), .5, 9)), .1, .3)
def door(d=1.0):
    x = noise(d, 90, 700, .15, .25) * .8; y = thud(1.4) * .5; a = len(x) - len(y); x[max(a, 0):] += y[max(-a, 0):]; return x
# The ring of his phone: four soft wooden notes. One tune in the whole film, so the last call is recognised.
def bar(f, d=.5): t = tt(d); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 30)) * np.exp(-t * 9) * np.minimum(1, t * 500)
def ring(n=1, f=1.0):
    x = np.zeros(int((1.5 * n + .6) * R))
    for k in range(n):
        for i, q in enumerate([784, 988, 1175, 988, 1319]): a = int((k * 1.5 + i * .15) * R); y = bar(q * f); x[a:a + len(y)] += y
    return x
def buzz(d=.4): t = tt(d); return fade(np.sign(np.sin(2 * np.pi * 155 * t)) * .3 + np.sin(2 * np.pi * 78 * t), .02, .04)
def hearts(a, b, g=.5, k=.8):
    while a < b - .3: add(a, beat(), g); add(a + .18, beat(), g * .6); a += k
def horn(f=390, d=.35): t = tt(d); return fade(np.sign(np.sin(2 * np.pi * f * t)) + np.sign(np.sin(2 * np.pi * f * 1.26 * t)), .02, .05) * .5
def alarm(d): t = tt(d); return fade(np.sin(2 * np.pi * (620 + 160 * (np.sin(2 * np.pi * 1.6 * t) > 0)) * t), .1, .3)
def static(d): return noise(d, 700, 5000, .1, .2)
def shots(n): return [c for m, c in CUT if m == n]

# ----- the lift and its places
def lifthum(a, b, g=.05): add(at(a), hum(end(b) - at(a)), g)
lifthum(5, 19); lifthum(23, 29); lifthum(32, 40); lifthum(53, 54); lifthum(60, 66, .04); lifthum(83, 84, .035); lifthum(96, 97, .04)
# A floor: press, bell, doors.
for n, u in ((20, 'واحد'), (21, 'اثنين'), (22, 'ثلاثة'), (30, 'أربعة'), (41, 'خمسة'), (42, 'ستة'), (44, 'تسعة'), (45, 'عشرة'), (46, 'اثنعش'), (48, 'خمستعش'), (49, 'ستعش'), (50, 'ثمنتعش'), (51, 'وعشرين')):
    a = at(n, u); add(a - .02, click(), .5); e = at(n, u, end=True); f = .7 if n == 51 else 1; add(e + .02, echo(ding(1047 * f, 1.1), .1, .3, 2), .22); add(e + .12, door(.9), .30)
# Every other cut has a very light brush of air.
[add(c - .10, whoosh(.24), .05) for n, c in CUT if n not in (56, 57, 58, 59, 63, 65, 78, 80, 81, 89, 95)]
# ----- 1-4
add(at(1), ring(2), .20); add(at(1), alarm(T[1]['dur']), .012); add(at(1), rumble(T[1]['dur']), .12); hearts(at(1, 'وجنبك'), end(1), .5, .62); add(at(1, 'رد'), ring(2), .16)
x = at(2); [add(x + .1 + i * .13, tick(), .3) for i in range(8)]; add(x + .05, down(300, .9)[::-1], .06); add(at(2, 'تطلع') - .1, door(.5), .25); [add(at(2, 'تطلع') + i * .22, thud(2.2)[:int(.1 * R)], .16) for i in range(12)]; add(at(2, 'ومتأخر'), boing(150), .2)
add(at(3), ring(1), .20); add(at(3) + .2, buzz(), .06); add(at(3, 'بعدين'), pop(), .3); add(at(3, 'وترجعه') + .2, whoosh(.35), .16)
add(at(4) + .05, ding(1047, 1.1), .22); add(at(4) + .2, door(1.2), .34); add(at(4, 'معطيك') - .1, warm(2.0, (98, 117, 147)), .16)
# 5-19
add(at(5, 'ويتسكر'), door(1.0), .36); add(at(5, 'غريب'), pop(), .2); add(at(5, 'كابه') - .05, whoosh(.3), .2); add(at(5, 'قديم'), warm(1.8, (110, 131, 165)), .14)
add(at(6, 'شريته') + .1, boing(110), .2); add(at(7) + .02, whoosh(.5), .2); [add(at(7, 'نفس', k) - .05, ding(880 + 220 * k, .4), .14) for k in (1, 2)]; add(at(7, 'لحيته'), warm(2.4, (110, 131, 165)), .14)
hearts(at(8, 'أنا', 1), at(8, 'سنة', end=True) + .8, .55, .7); add(at(8, 'سنة', end=True) + .02, thud(.8), .5); add(at(8, 'سنة', end=True) + .02, rumble(1.2), .3)
add(at(9, 'الطوارئ'), click(), .5); [add(at(9, u) + .02, click(), .55) for u in ('مرة', 'مرتين')]; [add(at(9, 'عشر') + i * .1, click(), .5) for i in range(9)]; add(at(9, 'وينخلع') + .05, snap(), .35); [add(at(9, 'وينخلع') + .2 + i * .22, boing(230 - 20 * i), .2) for i in range(4)]
add(at(10, 'أنت') - .1, warm(3.6, (196, 247, 294)), .06); add(at(10, 'مفتوحة'), pop(), .22); add(at(11) + .1, boing(90), .2); add(at(11, 'وتسكت', end=True), noise(.8, 2500, 7000, .1, .4), .05)
add(at(12, 'يوقف'), thud(.9), .5); add(at(12, 'يوقف') + .02, clatter(.5, 10, 300, 1600), .14); a = at(12, 'ويطلع'); [add(a + i * .09, ding(660 + 48 * i, .35), .10) for i in range(20)]; add(at(12, 'تلمع') - .05, shine(1.8, 880), .2)
add(at(13, 'تضغط'), click(), .45); add(at(13, 'ينفتح'), door(.8), .26); add(at(13, 'وتشوف'), shine(1.4, 740), .12); [add(at(14, u), pop(), .25) for u in ('شرطين', 'الأول')]; add(at(14, 'المصعد', end=True) + .1, buzz(.35), .12)
add(at(15, 'السابع') - .1, warm(2.6, (82, 98, 123)), .22); add(at(15, 'لا'), thud(.7), .45); add(at(15, 'الأرض') - .4, warm(2.2, (110, 131, 165)), .13)
a = at(16, 'مرتين'); [add(a + i * .06, ding(1900 + 90 * (i % 5), .2), .09) for i in range(12)]; add(at(16, 'وفقرت'), down(500, .8), .16); t0 = at(16, 'مرات', end=True) + .05; t = tt(.7); add(t0, fade(np.sin(2 * np.pi * 210 * t + 6 * np.sin(2 * np.pi * 5 * t)) * .6 + .4 * np.sign(np.sin(2 * np.pi * 205 * t)), .1, .2), .06)
add(at(17, 'بطنه'), quack(), .14); add(at(17, 'الموضوع', end=True) + .15, boing(100), .26); add(at(18, 'تطير'), whoosh(.8), .18); add(at(18, 'طارت') - .1, down(500, .8)[::-1], .13); [add(at(19, 'ساعته') + i * .5, tick(), .3) for i in range(4)]; add(at(19, 'كيفهم', end=True) + .1, warm(1.6, (110, 131, 165)), .13)
# 20-29
add(at(20, 'أنت'), hum(3, 90), .03); [add(at(20, 'ترفع') + i * .4, quack(), .06) for i in range(3)]; add(at(20, 'هذي') - .05, boing(140), .3); add(at(20, 'ملابس', end=True) + .05, ding(520, .6), .16)
add(at(21, 'أنت'), sizzle(at(21, 'ويطلبون') - at(21, 'أنت')), .06); add(at(21, 'ويحترق'), noise(1.3, 100, 1600, .05, .5), .18); [add(at(21, 'ويوصل') - .2 + i * .5, ding(740 if i % 2 else 587, .5), .13) for i in range(4)]; add(at(21, 'بيتزا'), pop(), .3)
add(at(22, 'أول'), shine(1.6, 784), .14); add(at(22, 'أول') + .5, horn(), .035); add(at(22, 'الباب') + .1, click(), .45); a = at(22, 'ويطيح'); add(a + .05, thud(), .6); add(a + .05, clatter(.9, 26, 300, 3200), .28); add(a + .9, clatter(.4, 6, 700, 2400), .12)
add(at(23, 'المفاتيح'), clatter(.5, 10, 2600, 6500), .12); add(at(23, 'تختفي'), shine(1.3, 1046)[::-1], .13); add(at(24, 'يتغير'), pop(), .2); add(at(25, 'يعني'), shine(1.6, 880), .15); [add(at(26) + .1 + i * .13, click(), .3) for i in range(7)]
add(at(26, 'ألغيه') + .05, buzz(.3), .13); add(at(26, 'كرش') - .3, boing(90), .34); add(at(27, 'ألغيه') + .05, buzz(.3), .13); add(at(27, 'كرتونة') - .05, pop(), .35); [add(at(28) + i * .3, boing(220), .1) for i in range(3)]; add(at(28, 'أنا', 1) - .1, thud(1.2), .3)
add(at(29, 'رجعت'), noise(.8, 400, 5000, .3, .1), .10); add(at(29, 'الكرش') - .2, down(320, .5), .16); add(at(29, 'المفاتيح'), clatter(.5, 12, 2600, 6500), .14)
# 30-40
add(at(30, 'عرس'), crowd(end(31) - at(30, 'عرس')), .035); add(at(30, 'بكل'), shine(1.5, 988), .13); a = at(31); add(a + .05, down(700, .5)[::-1], .16); a = at(31, 'الكيكة'); add(a, splat(), .5); add(a, thud(.8), .55); add(a + .1, clatter(.8, 16, 300, 1500), .14); add(a + .5, splat(), .22)
[add(at(31, 'صور') - .1 + i * .32, click(), .4) for i in range(4)]; [add(at(31, 'صور') - .08 + i * .32, noise(.12, 2000, 9000, .003, .08), .14) for i in range(4)]; add(at(32, 'فضيحة'), boing(120), .2)
add(at(33, 'لا'), thud(.7), .5); add(at(33, 'لا'), rumble(1.6), .3); add(at(33, 'يختفي') - .2, shine(1.8, 1175)[::-1], .13); add(at(33, 'وخاتم'), warm(3.2, (110, 131, 165)), .14)
add(at(34, 'فيه'), warm(at(34, 'زوجتي', end=True) + .7 - at(34, 'فيه'), (196, 247, 294, 370)), .10); add(at(34, 'زوجتي') - .1, shine(1.8, 784), .13); add(at(35, 'صورة'), whoosh(.3), .16); add(at(35, 'وهذي'), warm(2.4, (220, 277, 330)), .12); add(at(35, 'بنتك') - .05, shine(2, 880), .15)
add(at(36), warm(T[36]['dur'], (98, 117, 139)), .20); hearts(at(36, 'تبهت'), end(36), .5, .85); [add(at(37, 'لا', k), thud(1.3), .3) for k in (1, 2, 3)]; add(at(37, 'الكيكة') + .1, splat(), .3); add(at(37, 'مرتين'), pop(), .35)
add(at(38, 'الخاتم') - .1, shine(1.5, 988), .16); add(at(38, 'ألوان'), shine(1.8, 784), .16); add(at(38, 'ضحكتها'), warm(2.4, (220, 277, 330)), .12); a = at(38, 'وتتنفسون', end=True); add(a, noise(1.2, 300, 1400, .4, .6), .06)
add(at(39), ring(1), .20); add(at(39) + .2, buzz(), .05); add(at(39, 'وتسكره'), click(), .4); add(at(40, 'شاف') - .2, warm(end(40) - at(40, 'شاف'), (87, 104, 131)), .18); hearts(at(40, 'ويمد'), end(40), .45, .9)
# 41-54
add(at(41, 'وتتهاوشون') - .7, thud(1.5), .3); add(at(41, 'وتتهاوشون') - .7, boing(100), .2); a = at(42, 'وجود') - .1; add(a, warm(end(42) - a, (220, 277, 330, 440)), .10); add(at(42, 'صغيرة'), shine(1.8, 1046), .09); add(at(42, 'غبار') + .1, boing(200), .12)
add(at(43), warm(T[43]['dur'], (98, 117, 147)), .17); add(at(43, 'الأرض', end=True) + .1, warm(3.0, (82, 98)), .16)
a = at(44, 'أنت'); add(a, crowd(at(44, 'وأنت') - a), .10); b = at(44, 'وأنت'); add(b, (lambda t: fade(np.sin(2 * np.pi * 2100 * t), .4, .5))(tt(end(44) - b)), .010); add(b, crowd(end(44) - b) * .3, .04)
a = at(45, 'يلف'); [add(a + (4.4 * (i / 11) ** .8), whoosh(.4), .16) for i in range(10)]; add(at(45, 'تدوخ') - .1, thud(), .5); [add(at(45, 'تدوخ') + .1 + i * .2, ding(1500 + 130 * (i % 3), .4), .09) for i in range(6)]
add(at(46, 'شجرة') - .1, noise(.8, 1500, 7000, .1, .4), .08); add(at(46, 'شجرة'), shine(1.4, 784), .12); add(at(46, 'وأنت'), claps(end(46) - at(46, 'وأنت') - .4, 190), .5)
add(at(47, 'صورنا'), warm(end(47) - at(47, 'صورنا'), (98, 117, 147)), .15); a = at(48, 'وبابها') - .05; [add(a + (i + .95) * .952, thud(1.8), .34) for i in range(3)]; [add(a + (i + .45) * .952, click(), .22) for i in range(3)]; add(at(48, 'بيت'), shine(1.6, 784), .12)
add(at(49, 'تسافر'), waves(end(49) - at(49, 'تسافر')), .09); [add(at(49, 'تدفنك') + i * .3, noise(.25, 700, 4000, .02, .15), .09) for i in range(6)]; [add(at(49, 'وتنساك') + .3 + i * .16, tick(), .2) for i in range(7)]; add(at(50, 'جوالك') - .05, boing(110), .22)
a = at(51, 'وتفتح') - .4; add(a, wind(end(52) - a, 100, 500), .07); add(a, warm(3.6, (73, 87, 110)), .20); add(at(51, 'حفلة'), echo(thud(.8), .22, .35, 4), .20)
for u, k in (('وتسمع', 1), ('وتعيدها', 1), ('وتعيدها', 2)): a = at(52, u, k); add(a, click(), .28); add(a + .06, static(1.3), .025); add(a + .1, bar(392, .8), .06)
add(at(53, 'يقول'), warm(end(53) - at(53, 'يقول'), (98, 117, 147)), .16); [add(at(53, 'يشترونه') - .05 + i * .18, pop(), .2) for i in range(3)]
a = at(54, 'الوحيد') - .3; [add(a + i * .05, click(), .16) for i in range(19)]; add(a + 1.0, warm(end(54) - a - 1, (73, 82, 110)), .26); hearts(at(54, 'السابع'), at(54, 'وتضغطه') - .2, .5, .85); add(at(54, 'وتضغطه') + .3, click(), .6); add(at(54, 'وتضغطه') + .32, thud(.6), .5)
# 55-66: floor seven. Nearly nothing: air, the ringing in his ear, one low chord
add(at(55, 'لا'), thud(.7), .5); add(at(55, 'لا'), rumble(1.4), .3); a = at(55, 'الباب'); add(a, echo(ding(392, 2.0), .2, .4, 3), .16); add(a + .2, door(1.6), .32)
a = at(56); add(a, wind(end(59) - a, 90, 380), .045); [add(at(56, u), echo(thud(1.6)[:int(.14 * R)], .2, .35, 4), .12) for u in ('مكان', 'بيت')]; add(at(57, 'صحنين') - .1, echo(bar(523, 1.2), .2, .3, 3), .07); add(at(58), warm(T[58]['dur'], (65, 98)), .16); add(at(59, 'ثلاث') - .05, echo(bar(392, 1.2), .25, .4, 3), .14)
for c in shots(60)[1:4]: add(c, ring(1), .12); add(c + .9, click(), .3)
add(shots(60)[2] + .1, horn(), .05); add(shots(60)[2] + .7, horn(330), .04); add(shots(60)[3], crowd(1.2), .06); a = at(61, 'ودقيت')
[add(a + .2 + i * 1.5, fade(np.sin(2 * np.pi * 425 * tt(.8)), .02, .04), .05) for i in range(3)]; add(at(61, 'أحد', end=True) + .15, warm(1.5, (82, 98)), .18); add(at(62, 'ليش'), thud(.8), .35); add(at(62, 'بعدين'), warm(1.7, (98, 117, 147)), .16)
a = at(63, 'ما') - .35; add(at(63, 'من'), warm(a - at(63, 'من'), (98, 117)), .12); add(a, click(), .28); add(a, static(end(63) - a), .016); add(at(63, 'اشتقت') - .2, warm(end(63) - at(63, 'اشتقت'), (175, 220, 262)), .11)
add(at(64, 'الأعمار') - .1, warm(3.0, (147, 196, 247)), .13); add(at(65), warm(T[65]['dur'], (110, 131, 165)), .13); add(at(66, 'مكالمتين') - .1, pop(), .22); a = at(66, 'أبوي'); add(a - .1, thud(.6), .5); add(a - .1, warm(end(66) - a, (131, 165, 196, 262)), .24); hearts(a + .3, end(66), .4, .9)
# 67-78: the race. Hum, alarm, heart, and his ring
a = at(67); d = end(76) - a; add(a, rumble(at(76, 'المصعد', end=True) - a), .16); add(a, alarm(at(76, 'المصعد', end=True) - a), .014); hearts(at(67, 'يقول'), at(75, 'بنفسك', end=True), .42, .55)
[add(at(67) + .15 + i * .25, fade(np.sin(2 * np.pi * 480 * tt(.13)), .01, .02), .10) for i in range(5)]; a = at(68, 'عشرين') - .1; [add(a + i * .62, down(330 - 14 * i, .35), .15) for i in range(9)]; add(at(68, 'يختفي'), shine(1.6, 1046)[::-1], .11)
add(at(69, 'فيه') + .1, thud(.8), .4); add(at(69, 'وتتذكر') + .1, shine(1.4, 784), .16); add(at(69, 'انخلع'), pop(), .3); add(at(70, 'تركبه') + .15, snap(), .35); a = at(70, 'وتضغطه') + .3; add(a, click(), .6); add(a, thud(.7), .55); add(a, shine(1.6, 659), .16)
a = at(70, 'والمصعد'); b = at(72, 'يعلق'); add(a, noise(b - a + .1, 150, 1700, .4, .05), .26); add(a, down(620, 1.6), .13)
for u in ('ستة', 'خمسة', 'أربعة', 'ثلاثة'): add(at(71, u) - .08, whoosh(.45), .40); add(at(71, u) - .02, ding(1047, .5), .12)
add(at(71, 'يطيح') + .1, thud(), .5); add(at(71, 'يطيح') + .1, clatter(.7, 20, 300, 3200), .24); add(b, thud(.6), .8); add(b, clatter(1.0, 24, 200, 1600), .30); t = tt(1.4); add(b + .2, fade(band(np.sin(2 * np.pi * (160 + 40 * np.sin(2 * np.pi * 1.3 * t)) * t) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 27 * t))), 120, 2400), .1, .4), .10)
A, B, C2, E = at(73, 'تنقزون'), at(73, 'مرة'), at(73, 'مرتين'), at(73, 'ينزل') - .1; [(add(s + .52 if s is A else s + .67 if s is B else s + .57, thud(.9), .6), add(s + (.52 if s is A else .67 if s is B else .57), clatter(.5, 12, 200, 1500), .2)) for s in (A, B, C2)]; add(E, noise(.45, 200, 1500, .05, .05), .25); add(E + .38, thud(.6), .8); add(E + .38, clatter(.8, 20, 200, 1800), .28)
add(at(74, 'يده'), thud(1.4), .4); add(at(75), shine(2.0, 988)[::-1], .10); a = at(76, 'المصعد', end=True) - .1; add(a, thud(.7), .6); add(a + .05, down(200, 1.2), .16); add(at(76, 'شرطة') - .05, bar(880, .9), .20)
a = at(77); add(a, ring(int((at(78) - a) / 1.5) + 1)[:int((at(78, 'وترد') + .1 - a) * R)], .24); hearts(at(77, 'يبكي'), at(78, 'وترد'), .5, .7); a = at(78, 'وترد') + .1; add(a, click(), .5); add(a + .1, warm(3.2, (196, 247, 294, 392)), .22); add(a + .15, shine(2.2, 784), .16)
# 79-84: his voice
add(at(79), static(end(79) - at(79)), .006); add(at(82), static(end(82) - at(82)), .006); [add(at(79, u), bar(1568, .3), .05) for u in ('العشا',)]; add(at(80), warm(T[80]['dur'], (147, 196, 247)), .11); add(at(80, 'وهذي') - .1, shine(2.4, 659), .15); add(at(81, 'يبه') - .3, warm(end(81) - at(81, 'يبه'), (165, 196, 247)), .12)
add(at(82, 'يلا') - .1, clatter(.5, 5, 1800, 4200), .10); add(at(83, 'وتتغير') + .1, shine(2.6, 880), .20); add(at(83, 'جود', 2) - .1, warm(end(83) - at(83, 'جود', 2), (220, 277, 330, 440)), .15); add(at(84), warm(at(84, 'روح') - at(84), (196, 247, 294)), .09); a = at(84, 'ويختفي'); [add(a + i * .19, shine(1.5, 784 + 78 * (i % 6)), .08) for i in range(13)]; add(a, warm(3.6, (196, 247, 294, 392)), .16)
# 85-91: dinner
a = at(85, 'ينفتح'); add(a - .2, ding(1047, 1.1), .22); add(a - .1, door(.9), .32); [add(shots(85)[1] + .1 + i * .28, pop(), .34) for i in range(3)]; a = at(85, 'وتركض')
steps = lambda a, b, k=.16, g=.24: [add(x, thud(2.2)[:int(.1 * R)], g) for x in np.arange(a, b, k)]; steps(a, shots(86)[2] + 1.4); add(at(86), noise(end(86) - at(86), 80, 500, .2, .3), .05); add(at(86, 'السيارات'), horn(), .06); add(at(86, 'السيارات') + .6, horn(330), .05); a = shots(86)[1]; add(a - .1, rainy(at(87, 'رجلك') - a), .13); add(at(86, 'وبجزمة') + .15, whoosh(.7), .24); add(at(86, 'وبجزمة') + 1.0, splat(), .2)
add(at(87) + .1, door(.6), .22); add(at(87, 'رجلك') - .3, quack(), .10); add(at(87, 'رجلك') + .3, boing(150), .18); a = at(88); add(a, warm(T[88]['dur'], (196, 247, 294, 392)), .09); [add(a + .3 + i * .37, bar(2093 + 200 * (i % 3), .25), .035) for i in range(5)]; add(at(88, 'محروق'), boing(110), .22)
a = shots(89)[1]; t = tt(shots(89)[2] - a); add(a, fade(band(rng.standard_normal(len(t)), 500, 3000) * (.6 + .4 * np.sin(2 * np.pi * 9 * t)), .05, .1), .07); [add(a + .2 + i * .21, bar(2637, .15), .035) for i in range(10)]; add(shots(89)[2], warm(end(89) - shots(89)[2], (110, 131, 165)), .15)
a = shots(90)[1]; b = shots(90)[2]; add(a, warm(b - a, (220, 277, 330)), .11); [add(a + i * .14, tick(), .07) for i in range(int((b - a) / .14))]; add(a + .5, echo(ding(2100, .3), .16, .6, 2), .12); add(at(90, 'جوالك'), thud(2.0)[:int(.12 * R)], .2); add(at(90, 'مرة'), warm(end(90) - at(90, 'مرة'), (196, 247, 294, 392)), .11)
a = at(91); add(a, fade(np.sin(2 * np.pi * 4300 * tt(T[91]['dur'])) * np.clip(np.sin(2 * np.pi * 19 * tt(T[91]['dur'])), 0, 1), .4, .6), .010); add(at(91, 'وتطفيها') + .3, click(), .5); add(at(91, 'أول'), warm(end(91) - at(91, 'أول'), (147, 196, 247, 294)), .15)
# 92-98
[add(c, ring(1)[:int(.55 * R)], .14) for c in shots(92)[:3]]; steps(shots(92)[2], shots(92)[3], .17, .16); add(at(92, 'أكبر'), pop(), .3); add(at(92, 'الخط'), down(400, .4)[::-1], .14)
add(at(93), crowd(at(93, 'وتجيك') - at(93)), .035); add(at(93, 'وتطيح'), down(700, .5)[::-1], .16); a = at(93, 'الكيكة') + .1; add(a, splat(), .5); add(a, thud(.8), .5); add(at(93, 'وتجيك') - .1, warm(end(93) - at(93, 'وتجيك'), (220, 277, 330, 440)), .13); add(at(93, 'منديل') - .3, shine(1.8, 880), .16)
steps(at(94), at(94) + 1.0, .17, .10); add(at(94), warm(T[94]['dur'], (196, 247, 294, 392)), .11); add(at(94, 'خشمي') - .05, pop(), .25); add(at(95), warm(4.0, (131, 165, 196)), .14); add(at(95, 'بس') - .2, warm(end(95) - at(95, 'بس'), (196, 247, 294, 392)), .12); add(at(95, 'فاضيين'), echo(bar(523, 1.2), .2, .3, 3), .07)
steps(at(96) + .3, at(96) + 2.5, .5, .10); add(at(96, 'تدخل'), door(1.0), .22); steps(at(96, 'ويدخل'), at(96, 'ويدخل') + 1.1, .18, .16); a = at(96, 'وجواله'); add(a, ring(2, .84), .18); add(at(97) , ring(1, .84), .10); add(at(97, 'بعدين'), warm(2.4, (98, 117, 147)), .16); a = at(97, 'الحين'); add(a - .1, door(1.0), .28); add(a - .1, ding(1047, 1.1), .20); add(a, warm(end(97) - a, (196, 247, 294, 392)), .17)
add(at(98, 'بعدين'), warm(1.8, (110, 131, 165)), .12); add(at(98, 'وقف') + .3, click(), .4); add(at(98, 'ودق'), whoosh(.6), .24); a = at(98, 'الحين'); add(a - .1, shine(2.0, 784), .18); add(a + .75, ring(1), .20); add(a, warm(end(98) - a, (196, 247, 294, 392)), .18)

fx = fx[:len(v)]; k = int(.5 * R); fx[-k:] *= np.linspace(1, 0, k); y = under(fx, v, R, .24); y *= min(1, .97 / abs(y).max())
o = wave.open(V + '/output/mix.wav', 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes((y * 32767).astype(np.int16).tobytes())
lev = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); q = y[:len(y) // R * R].reshape(-1, R); e = np.array([lev(z) for z in q]); talk = np.array([abs(z).max() > .05 for z in v[:len(q) * R].reshape(-1, R)])
print('mix', round(len(y) / R, 2), 's, peak', round(float(abs(y).max()), 2), '| voice seconds', round(float(e[talk].mean()), 1), 'dB | gaps', round(float(e[~talk].mean()), 1), 'dB | loudest gap', round(float(e[~talk].max()), 1) if (~talk).any() else '', '| quietest', round(float(e.min()), 1), '| effects alone, loudest', round(float(abs(fx).max()), 2))
d = np.array([[lev(fx[int(s['start'] * R):int((s['start'] + s['dur']) * R)])] for s in T.values()]).ravel(); print('effects by scene:', ' '.join(f'{i + 1}:{x:.0f}' for i, x in enumerate(d)))
