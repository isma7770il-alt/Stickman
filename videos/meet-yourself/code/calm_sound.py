"""Sound of the calm cut: the old recording in the order of calm.json. The first minute has a few soft effects only;
after it every piece keeps the effects of its scene, softer. Usage: python calm_sound.py OUT.wav [LIST.json]
With a list (the short), every piece keeps its effects from the start."""
import json, os, sys, wave
H = os.path.dirname(os.path.abspath(__file__)); exec(open(H + '/sound.py').read().split('fx = fx[:len(v)]')[0].replace('__file__', 'H + "/x"'))
def clear(v):  # the last word of a line often fades away: every quiet word is lifted towards the others (at most 9 dB)
    g = np.zeros(len(v) // 480 + 2)
    for s in T.values():
        for _, a, b in s['words']:
            i, j = int((s['start'] + a) * R), int((s['start'] + b) * R); db = 20 * np.log10(np.sqrt((v[i:j] ** 2).mean()) + 1e-9); g[i // 480:j // 480 + 6] = np.clip(-22.5 - db, 0, 9)
    g = np.convolve(g, np.hanning(9) / np.hanning(9).sum(), 'same'); y = v * 10 ** (np.interp(np.arange(len(v)), np.arange(len(g)) * 480, g) / 20); return np.where(abs(y) > .8, np.sign(y) * (.8 + .18 * np.tanh((abs(y) - .8) / .18)), y)
P = json.load(open(sys.argv[2] if len(sys.argv) > 2 else H + '/calm.json')); END = P[-1]['out'] + P[-1]['b'] - P[-1]['a']; old, FX = clear(v), fx; v = np.zeros(round(END * R)); fx = np.zeros(len(v) + R * 3); f, g = int(.015 * R), int(.3 * R); SHORT = len(sys.argv) > 2; early = 0 if SHORT else next(i for i, p in enumerate(P) if p['n'] == 12)
for j, p in enumerate(P):
    a, n, i = int(p['src'] * R), int((p['b'] - p['a']) * R), int(p['out'] * R); x = np.pad(old[a:a + n], (0, max(0, a + n - len(old)))); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); x = x[:len(v) - i]; v[i:i + len(x)] += x
    if j >= early:  # the end of an effect rings out a little into the next piece
        joined = j + 1 < len(P) and abs(P[j + 1]['src'] - p['src'] - p['b'] + p['a']) < .02; after = j > early and abs(P[j - 1]['src'] + P[j - 1]['b'] - P[j - 1]['a'] - p['src']) < .02
        z = FX[a:a + n + (0 if joined else g)]; z = np.pad(z, (0, max(0, n + (0 if joined else g) - len(z)))); z[:f] *= 1 if after else np.linspace(0, 1, f)
        if not joined: z[-g:] *= np.linspace(1, 0, g)
        fx[i:i + len(z)] += .8 * z
base = at
def at(n, word=None, k=1, end=False):  # the same word, at its new place
    t = base(n, word, k, end)
    if word is None: return next(p['out'] for p in P if p['n'] == n)
    return next(p['out'] + t - p['src'] for p in P if p['n'] == n and p['src'] - .01 <= t <= p['src'] + p['b'] - p['a'] + .01)
if not SHORT:
    add(0, ring(1), .16); add(at(3), ring(1), .16); add(at(66, 'والاسم') + .1, ring(2), .10); add(at(3, 'وترجعه'), click(), .25)
    add(at(1, 'وجنبك'), warm(5.0, (98, 117, 147)), .12); add(at(4) + .1, ding(1047, 1.1), .18); add(at(4) + .4, door(1.2), .26)
    add(at(7), warm(6, (110, 131, 165)), .09); add(at(8, 'سنة', end=True) + .02, thud(.8), .3)
    add(at(10, 'أنت'), warm(3.4, (196, 247, 294)), .05)
    hearts(at(1, 'وجنبك'), at(1, 'يوقف', end=True) + .5, .45, .62); add(at(1, 'أنت'), thud(.7), .5); add(at(1, 'يوقف', end=True) + .1, thud(.6), .55)
else: add(at(1, 'أنت'), thud(.7), .5)
# A quiet bed that never stops: without it, every pause in the voice sounded as if the video had frozen.
SAD, TENSE = set(range(54, 67)) | {43, 40, 660}, {1, 15} | set(range(67, 78)); CH = {'warm': [(131, 196, 247, 330), (110, 165, 220, 262), (87, 131, 220, 262), (98, 147, 196, 294)], 'sad': [(110, 165, 220, 262), (87, 131, 175, 220), (98, 147, 175, 233), (82, 123, 165, 196)], 'tense': [(73, 110, 147, 175), (69, 104, 139, 165)]}
HEART = {57, 58, 63, 65, 660, 78, 79, 80, 81, 82, 83, 84, 89, 90, 94, 95, 98}
def piano(f): t = tt(2.6); return sum(g * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (1.5 + .9 * h)) for h, g in ((1, 1), (2, .35), (3, .14), (4, .05))) * np.minimum(1, t * 180) * np.minimum(1, (2.6 - t) * 4)
bed = np.zeros(len(v) + 9 * R); t, i = 0, 0
while t < END:
    n = next(p['n'] for p in reversed(P) if p['out'] <= t + 1); mood = 'sad' if n in SAD else 'tense' if n in TENSE else 'warm'; c = CH[mood][i % len(CH[mood])]; k = int(t * R)
    x = warm(6.2, c); bed[k:k + len(x)] += x
    if mood != 'tense':
        for j, q in enumerate((c[1], c[3], c[2], c[3])): b = bar(q * 2, 1.6); m = k + int(j * 1.1 * R); bed[m:m + len(b)] += .35 * b * np.linspace(1, 0, len(b))
    if n in HEART:  # a slow piano line for the moments that matter
        for j, (q, d) in enumerate(((c[3] * 2, 0), (c[2] * 2, 1.1), (c[1] * 4, 2.2), (c[3] * 2, 3.3))): b = echo(piano(q), .31, .32, 3); m = k + int(d * R); bed[m:m + len(b)] += (1.5 if j in (0, 2) else 1) * b
    t += 4.4; i += 1
for p in P:  # nothing over the words that matter most
    if p['n'] == 98 and 4.9 < p['a'] < 7: i = int(p['out'] * R); fx[i:i + int((p['b'] - p['a']) * R)] *= .25
fx[:len(v)] += .10 * bed[:len(v)]; fx[:len(v)] += .018 * hum(len(v) / R + .1)[:len(v)]
fx = fx[:len(v)]; y = under(fx, v, R, .24); k = int(.6 * R); y[-k:] *= np.linspace(1, 0, k); y *= min(1, .97 / abs(y).max())
o = wave.open(sys.argv[1], 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes((y * 32767).astype(np.int16).tobytes()); print(round(len(y) / R, 2), 's')
