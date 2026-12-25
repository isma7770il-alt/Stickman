"""Sound of the calm cut: the old recording in the order of calm.json. The first minute has a few soft effects only;
after it every piece keeps the effects of its scene, softer. Usage: python calm_sound.py OUT.wav [LIST.json]
With a list (the short), every piece keeps its effects from the start."""
import json, os, sys, wave
H = os.path.dirname(os.path.abspath(__file__)); exec(open(H + '/sound.py').read().split('fx = fx[:len(v)]')[0].replace('__file__', 'H + "/x"').replace('def warm(d, f=(196, 247, 294, 392)):', 'def warm(d, f=0): return np.zeros(int(d * R));').replace('def shine(d=1.8, base=660):', 'def shine(d=1.8, base=0): return np.zeros(int(d * R));'))  # no music: every chord and chime is silent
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
# No music. Only soft room air runs under everything, so a pause in the voice is never dead silence.
for p in P:  # nothing over the words that matter most
    if p['n'] == 98 and 4.9 < p['a'] < 7: i = int(p['out'] * R); fx[i:i + int((p['b'] - p['a']) * R)] *= .25
fx[:len(v)] += .035 * band(rng.standard_normal(len(v)), 70, 500)
fx = fx[:len(v)]; y = under(fx, v, R, .24); k = int(.6 * R); y[-k:] *= np.linspace(1, 0, k); y *= min(1, .97 / abs(y).max())
o = wave.open(sys.argv[1], 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes((y * 32767).astype(np.int16).tobytes()); print(round(len(y) / R, 2), 's')
